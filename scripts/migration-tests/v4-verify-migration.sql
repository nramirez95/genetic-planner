\set ON_ERROR_STOP on
\set snapshot `cat /tmp/genetic-planner-v3-snapshot.json`

BEGIN;

-- Safety checks

DO $$
BEGIN
    IF current_database() <> 'genetic_planner_test' THEN
        RAISE EXCEPTION 'Invalid test database';
END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM flyway_schema_history
        WHERE version = '4' AND success
    ) THEN
        RAISE EXCEPTION 'Migration V4 is required';
END IF;
END $$;

CREATE TEMP TABLE migration_snapshot (
    data JSONB NOT NULL
);

INSERT INTO migration_snapshot VALUES (:'snapshot'::jsonb);

-- Reconstruct the original V3 representation

CREATE TEMP VIEW v3_normalized AS

SELECT 'planning_problem' AS table_name,
       to_jsonb(p) AS data
FROM planning_problem p

UNION ALL

SELECT 'resource_type',
       to_jsonb(rt) - 'persistence_id' - 'position'
FROM resource_type rt

UNION ALL

SELECT 'resource',
       (to_jsonb(r) - 'persistence_id' - 'position'
           - 'type_persistence_id')
           || jsonb_build_object('type_id', rt.id)
FROM resource r
         JOIN resource_type rt
              ON rt.persistence_id = r.type_persistence_id
                  AND rt.planning_problem_id = r.planning_problem_id

UNION ALL

SELECT 'activity',
       to_jsonb(a) - 'persistence_id' - 'position'
FROM activity a

UNION ALL

SELECT 'time_slot',
       to_jsonb(ts) - 'persistence_id' - 'position'
FROM time_slot ts

UNION ALL

SELECT 'location',
       to_jsonb(l) - 'persistence_id' - 'position'
FROM location l

UNION ALL

SELECT 'resource_requirement',
       (to_jsonb(rr) - 'persistence_id' - 'position'
           - 'planning_problem_id'
           - 'activity_persistence_id'
           - 'resource_type_persistence_id')
           || jsonb_build_object(
               'activity_id', a.id,
               'resource_type_id', rt.id
              )
FROM resource_requirement rr
         JOIN activity a
              ON a.persistence_id = rr.activity_persistence_id
                  AND a.planning_problem_id = rr.planning_problem_id
         JOIN resource_type rt
              ON rt.persistence_id = rr.resource_type_persistence_id
                  AND rt.planning_problem_id = rr.planning_problem_id

UNION ALL

SELECT 'planning_constraint',
       to_jsonb(pc) - 'persistence_id' - 'position'
FROM planning_constraint pc

UNION ALL

SELECT 'activity_allowed_time_slot',
       jsonb_build_object(
               'activity_id', a.id,
               'time_slot_id', ts.id
       )
FROM activity_allowed_time_slot ats
         JOIN activity a
              ON a.persistence_id = ats.activity_persistence_id
                  AND a.planning_problem_id = ats.planning_problem_id
         JOIN time_slot ts
              ON ts.persistence_id = ats.time_slot_persistence_id
                  AND ts.planning_problem_id = ats.planning_problem_id

UNION ALL

SELECT 'activity_allowed_location',
       jsonb_build_object(
               'activity_id', a.id,
               'location_id', l.id
       )
FROM activity_allowed_location al
         JOIN activity a
              ON a.persistence_id = al.activity_persistence_id
                  AND a.planning_problem_id = al.planning_problem_id
         JOIN location l
              ON l.persistence_id = al.location_persistence_id
                  AND l.planning_problem_id = al.planning_problem_id

UNION ALL

SELECT 'requirement_candidate_resource',
       jsonb_build_object(
               'requirement_id', rr.id,
               'resource_id', r.id
       )
FROM requirement_candidate_resource rcr
         JOIN resource_requirement rr
              ON rr.persistence_id = rcr.requirement_persistence_id
                  AND rr.planning_problem_id = rcr.planning_problem_id
         JOIN resource r
              ON r.persistence_id = rcr.resource_persistence_id
                  AND r.planning_problem_id = rcr.planning_problem_id

UNION ALL

SELECT 'optimization_configuration', to_jsonb(oc)
FROM optimization_configuration oc

UNION ALL

SELECT 'optimization_result', to_jsonb(ores)
FROM optimization_result ores;


-- Compare original and migrated records

CREATE TEMP VIEW migration_comparison AS

WITH expected AS (
    SELECT
        entry.key AS table_name,
        COALESCE(
            (
                SELECT jsonb_agg(item ORDER BY item)
                FROM jsonb_array_elements(entry.value) AS item
            ),
            '[]'::jsonb
        ) AS data
    FROM migration_snapshot s
    CROSS JOIN LATERAL jsonb_each(s.data) entry
),
actual AS (
    SELECT
        table_name,
        jsonb_agg(data ORDER BY data) AS data
    FROM v3_normalized
    GROUP BY table_name
)
SELECT
    COALESCE(e.table_name, a.table_name) AS table_name,
    jsonb_array_length(e.data) AS expected_records,
    jsonb_array_length(a.data) AS actual_records,
    COALESCE(e.data = a.data, FALSE) AS matches
FROM expected e
         FULL JOIN actual a USING (table_name);

SELECT
    table_name,
    expected_records,
    actual_records,
    CASE WHEN matches THEN 'PASS' ELSE 'FAIL' END AS status
FROM migration_comparison
ORDER BY table_name;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM migration_comparison
        WHERE NOT matches
    ) THEN
        RAISE EXCEPTION 'Migrated data differs from V3 snapshot';
END IF;

    IF (SELECT COUNT(*) FROM migration_comparison) <> 13 THEN
        RAISE EXCEPTION 'Incomplete table comparison';
END IF;

    RAISE NOTICE 'PASS: All original data preserved';
END $$;


-- Validate technical identifiers and collection positions

DO $$
DECLARE
entity_table TEXT;
    context_column TEXT;
    invalid_records BIGINT;
BEGIN
    FOREACH entity_table IN ARRAY ARRAY[
        'resource_type',
        'resource',
        'activity',
        'time_slot',
        'location',
        'planning_constraint',
        'resource_requirement'
    ]
    LOOP
        context_column := CASE
            WHEN entity_table = 'resource_requirement'
                THEN 'activity_persistence_id'
            ELSE 'planning_problem_id'
END;

EXECUTE format(
        'SELECT COUNT(*) FROM (
            SELECT
                persistence_id,
                position,
                ROW_NUMBER() OVER (
                    PARTITION BY %I
                    ORDER BY id COLLATE "C"
                ) - 1 AS expected_position
            FROM %I
        ) records
        WHERE persistence_id IS NULL
           OR position IS DISTINCT FROM expected_position',
        context_column,
        entity_table
        )
    INTO invalid_records;

IF invalid_records > 0 THEN
            RAISE EXCEPTION
                'Invalid identity or position in %',
                entity_table;
END IF;

        RAISE NOTICE
            'PASS: Identity and positions in %',
            entity_table;
END LOOP;
END $$;

ROLLBACK;

SELECT 'Migration verification completed successfully' AS result;