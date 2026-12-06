-- ============================================================
-- Capture V3 state before migration
-- Database: genetic_planner_test
-- ============================================================

\set ON_ERROR_STOP on

BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;

DO $$
BEGIN
    IF current_database() <> 'genetic_planner_test' THEN
        RAISE EXCEPTION
            'This script must run against genetic_planner_test';
END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM flyway_schema_history
        WHERE version = '3'
          AND success = TRUE
    ) OR EXISTS (
        SELECT 1
        FROM flyway_schema_history
        WHERE version NOT IN ('1', '2', '3')
           OR success = FALSE
    ) THEN
        RAISE EXCEPTION
            'This script requires Flyway schema version V3';
END IF;

    IF (
SELECT COUNT(*)
FROM planning_problem
WHERE id IN (
             'migration-v4-planning-a',
             'migration-v4-planning-b'
    )
    ) <> 2 THEN
        RAISE EXCEPTION
            'Migration test dataset is missing or incomplete';
END IF;
END $$;

-- ============================================================
-- Capture complete original table contents
-- ============================================================

\pset format unaligned
\pset tuples_only on

\o /tmp/genetic-planner-v3-snapshot.json

SELECT jsonb_pretty(
               jsonb_build_object(

                       'planning_problem', (
                   SELECT COALESCE(
                                  jsonb_agg(to_jsonb(p) ORDER BY p.id COLLATE "C"),
                                  '[]'::jsonb
                          )
                   FROM planning_problem p
               ),

                       'resource_type', (
                           SELECT COALESCE(
                                          jsonb_agg(to_jsonb(rt) ORDER BY rt.id COLLATE "C"),
                                          '[]'::jsonb
                                  )
                           FROM resource_type rt
                       ),

                       'resource', (
                           SELECT COALESCE(
                                          jsonb_agg(to_jsonb(r) ORDER BY r.id COLLATE "C"),
                                          '[]'::jsonb
                                  )
                           FROM resource r
                       ),

                       'activity', (
                           SELECT COALESCE(
                                          jsonb_agg(to_jsonb(a) ORDER BY a.id COLLATE "C"),
                                          '[]'::jsonb
                                  )
                           FROM activity a
                       ),

                       'time_slot', (
                           SELECT COALESCE(
                                          jsonb_agg(to_jsonb(ts) ORDER BY ts.id COLLATE "C"),
                                          '[]'::jsonb
                                  )
                           FROM time_slot ts
                       ),

                       'location', (
                           SELECT COALESCE(
                                          jsonb_agg(to_jsonb(l) ORDER BY l.id COLLATE "C"),
                                          '[]'::jsonb
                                  )
                           FROM location l
                       ),

                       'resource_requirement', (
                           SELECT COALESCE(
                                          jsonb_agg(to_jsonb(rr) ORDER BY rr.id COLLATE "C"),
                                          '[]'::jsonb
                                  )
                           FROM resource_requirement rr
                       ),

                       'planning_constraint', (
                           SELECT COALESCE(
                                          jsonb_agg(to_jsonb(pc) ORDER BY pc.id COLLATE "C"),
                                          '[]'::jsonb
                                  )
                           FROM planning_constraint pc
                       ),

                       'activity_allowed_time_slot', (
                           SELECT COALESCE(
                                          jsonb_agg(
                                                  to_jsonb(ats)
                                                      ORDER BY
                        ats.activity_id COLLATE "C",
                                                  ats.time_slot_id COLLATE "C"
                                          ),
                                          '[]'::jsonb
                                  )
                           FROM activity_allowed_time_slot ats
                       ),

                       'activity_allowed_location', (
                           SELECT COALESCE(
                                          jsonb_agg(
                                                  to_jsonb(al)
                                                      ORDER BY
                        al.activity_id COLLATE "C",
                                                  al.location_id COLLATE "C"
                                          ),
                                          '[]'::jsonb
                                  )
                           FROM activity_allowed_location al
                       ),

                       'requirement_candidate_resource', (
                           SELECT COALESCE(
                                          jsonb_agg(
                                                  to_jsonb(rcr)
                                                      ORDER BY
                        rcr.requirement_id COLLATE "C",
                                                  rcr.resource_id COLLATE "C"
                                          ),
                                          '[]'::jsonb
                                  )
                           FROM requirement_candidate_resource rcr
                       ),

                       'optimization_configuration', (
                           SELECT COALESCE(
                                          jsonb_agg(
                                                  to_jsonb(oc)
                                                      ORDER BY oc.planning_problem_id COLLATE "C"
                                          ),
                                          '[]'::jsonb
                                  )
                           FROM optimization_configuration oc
                       ),

                       'optimization_result', (
                           SELECT COALESCE(
                                          jsonb_agg(
                                                  to_jsonb(ores)
                                                      ORDER BY ores.planning_problem_id COLLATE "C"
                                          ),
                                          '[]'::jsonb
                                  )
                           FROM optimization_result ores
                       )
               )
       );

\o

-- ============================================================
-- Complete snapshot capture
-- ============================================================

COMMIT;

\pset format aligned
\pset tuples_only off

SELECT 'V3 snapshot captured successfully' AS result;