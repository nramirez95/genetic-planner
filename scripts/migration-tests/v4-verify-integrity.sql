\set ON_ERROR_STOP on

BEGIN;

DO $$
DECLARE
violated_constraint TEXT;
BEGIN
    IF current_database() <> 'genetic_planner_test' THEN
        RAISE EXCEPTION 'Invalid test database';
END IF;

    -- 1. Shared domain IDs across planning problems

UPDATE resource_type
SET id = 'migration-v4-a-teacher'
WHERE id = 'migration-v4-b-teacher'
  AND planning_problem_id = 'migration-v4-planning-b';

IF NOT FOUND THEN
        RAISE EXCEPTION 'Test dataset is missing';
END IF;

    RAISE NOTICE 'PASS: Shared resource type IDs';

    -- 2. Shared requirement IDs across activities

UPDATE resource_requirement
SET id = 'migration-v4-a-req-teacher-1'
WHERE id = 'migration-v4-a-req-teacher-2'
  AND planning_problem_id = 'migration-v4-planning-a';

IF NOT FOUND THEN
        RAISE EXCEPTION 'Test requirement is missing';
END IF;

    RAISE NOTICE 'PASS: Shared requirement IDs';

    -- 3. Duplicate IDs within the same planning

BEGIN
UPDATE resource
SET id = 'migration-v4-a-teacher-1'
WHERE id = 'migration-v4-a-teacher-2'
  AND planning_problem_id = 'migration-v4-planning-a';

RAISE EXCEPTION 'Duplicate domain ID was accepted';

EXCEPTION WHEN unique_violation THEN
        GET STACKED DIAGNOSTICS
            violated_constraint = CONSTRAINT_NAME;

        IF violated_constraint <> 'uk_resource_planning_id' THEN
            RAISE;
END IF;

        RAISE NOTICE 'PASS: Duplicate domain ID rejected';
END;

    -- 4. Duplicate requirements within the same activity

BEGIN
UPDATE resource_requirement
SET id = 'migration-v4-a-req-teacher-1'
WHERE id = 'migration-v4-a-req-group-1'
  AND planning_problem_id = 'migration-v4-planning-a';

RAISE EXCEPTION 'Duplicate requirement ID was accepted';

EXCEPTION WHEN unique_violation THEN
        GET STACKED DIAGNOSTICS
            violated_constraint = CONSTRAINT_NAME;

        IF violated_constraint <> 'uk_requirement_activity_id' THEN
            RAISE;
END IF;

        RAISE NOTICE 'PASS: Duplicate requirement ID rejected';
END;

    -- 5. Cross-planning resource type reference

BEGIN
UPDATE resource
SET type_persistence_id = (
    SELECT persistence_id
    FROM resource_type
    WHERE planning_problem_id = 'migration-v4-planning-b'
)
WHERE id = 'migration-v4-a-teacher-1'
  AND planning_problem_id = 'migration-v4-planning-a';

RAISE EXCEPTION 'Cross-planning resource type accepted';

EXCEPTION WHEN foreign_key_violation THEN
        GET STACKED DIAGNOSTICS
            violated_constraint = CONSTRAINT_NAME;

        IF violated_constraint <> 'fk_resource_type' THEN
            RAISE;
END IF;

        RAISE NOTICE 'PASS: Cross-planning resource type rejected';
END;

    -- 6. Cross-planning time slot reference

BEGIN
INSERT INTO activity_allowed_time_slot (
    planning_problem_id,
    activity_persistence_id,
    time_slot_persistence_id
)
VALUES (
           'migration-v4-planning-a',
           (
               SELECT persistence_id
               FROM activity
               WHERE id = 'migration-v4-a-activity-1'
                 AND planning_problem_id = 'migration-v4-planning-a'
           ),
           (
               SELECT persistence_id
               FROM time_slot
               WHERE id = 'migration-v4-b-slot-1'
                 AND planning_problem_id = 'migration-v4-planning-b'
           )
       );

RAISE EXCEPTION 'Cross-planning time slot accepted';

EXCEPTION WHEN foreign_key_violation THEN
        GET STACKED DIAGNOSTICS
            violated_constraint = CONSTRAINT_NAME;

        IF violated_constraint <> 'fk_allowed_time_slot_time_slot' THEN
            RAISE;
END IF;

        RAISE NOTICE 'PASS: Cross-planning time slot rejected';
END;

    -- 7. Duplicate collection positions

BEGIN
UPDATE resource
SET position = 1
WHERE id = 'migration-v4-a-teacher-2'
  AND planning_problem_id = 'migration-v4-planning-a';

RAISE EXCEPTION 'Duplicate position was accepted';

EXCEPTION WHEN unique_violation THEN
        GET STACKED DIAGNOSTICS
            violated_constraint = CONSTRAINT_NAME;

        IF violated_constraint <> 'uk_resource_planning_position' THEN
            RAISE;
END IF;

        RAISE NOTICE 'PASS: Duplicate position rejected';
END;

    -- 8. Negative collection positions

BEGIN
UPDATE resource
SET position = -1
WHERE id = 'migration-v4-a-teacher-1'
  AND planning_problem_id = 'migration-v4-planning-a';

RAISE EXCEPTION 'Negative position was accepted';

EXCEPTION WHEN check_violation THEN
        GET STACKED DIAGNOSTICS
            violated_constraint = CONSTRAINT_NAME;

        IF violated_constraint <> 'chk_resource_position' THEN
            RAISE;
END IF;

        RAISE NOTICE 'PASS: Negative position rejected';
END;

END $$;

ROLLBACK;

SELECT 'Integrity verification completed successfully' AS result;