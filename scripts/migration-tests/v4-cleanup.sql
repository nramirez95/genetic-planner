\set ON_ERROR_STOP on

BEGIN;

DO $$
BEGIN
    IF current_database() <> 'genetic_planner_test' THEN
        RAISE EXCEPTION 'Invalid test database';
END IF;
END $$;

-- 1. Remove resource requirements and candidate associations

DELETE FROM resource_requirement
WHERE planning_problem_id IN (
                              'migration-v4-planning-a',
                              'migration-v4-planning-b'
    );

-- 2. Remove activities and their associations

DELETE FROM activity
WHERE planning_problem_id IN (
                              'migration-v4-planning-a',
                              'migration-v4-planning-b'
    );

-- 3. Remove resources

DELETE FROM resource
WHERE planning_problem_id IN (
                              'migration-v4-planning-a',
                              'migration-v4-planning-b'
    );

-- 4. Remove planning problems and remaining dependent entities

DELETE FROM planning_problem
WHERE id IN (
             'migration-v4-planning-a',
             'migration-v4-planning-b'
    );

COMMIT;

SELECT 'Migration test dataset removed successfully' AS result;