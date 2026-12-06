-- ============================================================
-- V4 migration test dataset
-- Target schema: V3
-- Database: genetic_planner_test
-- ============================================================

\set ON_ERROR_STOP on

BEGIN;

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

    IF EXISTS (
        SELECT 1
        FROM planning_problem
        WHERE id IN (
            'migration-v4-planning-a',
            'migration-v4-planning-b'
        )
    ) THEN
        RAISE EXCEPTION
            'Migration test dataset already exists';
END IF;
END $$;

-- ============================================================
-- Planning problems
-- ============================================================

INSERT INTO planning_problem (
    id,
    name,
    template_type,
    planning_horizon_start,
    planning_horizon_end
)
VALUES
    (
        'migration-v4-planning-a',
        'Migration V4 - Academic Planning A',
        'ACADEMIC',
        '2026-12-07 08:00:00',
        '2026-12-11 18:00:00'
    ),
    (
        'migration-v4-planning-b',
        'Migration V4 - Academic Planning B',
        'ACADEMIC',
        '2026-12-07 08:00:00',
        '2026-12-11 18:00:00'
    );

-- ============================================================
-- Resource types
-- ============================================================

INSERT INTO resource_type (
    id,
    planning_problem_id,
    name
)
VALUES
    (
        'migration-v4-a-teacher',
        'migration-v4-planning-a',
        'Teacher'
    ),
    (
        'migration-v4-a-student-group',
        'migration-v4-planning-a',
        'Student Group'
    ),
    (
        'migration-v4-b-teacher',
        'migration-v4-planning-b',
        'Teacher'
    );

-- ============================================================
-- Resources
-- ============================================================

INSERT INTO resource (
    id,
    planning_problem_id,
    type_id,
    name,
    attributes
)
VALUES
    (
        'migration-v4-a-teacher-2',
        'migration-v4-planning-a',
        'migration-v4-a-teacher',
        'Teacher A2',
        '{"department":"Physics","active":true}'
    ),
    (
        'migration-v4-a-teacher-1',
        'migration-v4-planning-a',
        'migration-v4-a-teacher',
        'Teacher A1',
        '{"department":"Mathematics","active":true}'
    ),
    (
        'migration-v4-a-group-1',
        'migration-v4-planning-a',
        'migration-v4-a-student-group',
        'Student Group A1',
        '{"size":25}'
    ),
    (
        'migration-v4-b-teacher-2',
        'migration-v4-planning-b',
        'migration-v4-b-teacher',
        'Teacher B2',
        '{}'
    ),
    (
        'migration-v4-b-teacher-1',
        'migration-v4-planning-b',
        'migration-v4-b-teacher',
        'Teacher B1',
        '{"department":"Computer Science"}'
    );

-- ============================================================
-- Time slots
-- ============================================================

INSERT INTO time_slot (
    id,
    planning_problem_id,
    start_time,
    end_time,
    label
)
VALUES
    (
        'migration-v4-a-slot-3',
        'migration-v4-planning-a',
        '2026-12-07 11:00:00',
        '2026-12-07 12:00:00',
        'Monday 11:00'
    ),
    (
        'migration-v4-a-slot-1',
        'migration-v4-planning-a',
        '2026-12-07 09:00:00',
        '2026-12-07 10:00:00',
        'Monday 09:00'
    ),
    (
        'migration-v4-a-slot-2',
        'migration-v4-planning-a',
        '2026-12-07 10:00:00',
        '2026-12-07 11:00:00',
        'Monday 10:00'
    ),
    (
        'migration-v4-b-slot-2',
        'migration-v4-planning-b',
        '2026-12-08 10:00:00',
        '2026-12-08 11:00:00',
        NULL
    ),
    (
        'migration-v4-b-slot-1',
        'migration-v4-planning-b',
        '2026-12-08 09:00:00',
        '2026-12-08 10:00:00',
        'Tuesday 09:00'
    );

-- ============================================================
-- Locations
-- ============================================================

INSERT INTO location (
    id,
    planning_problem_id,
    name,
    type,
    capacity,
    attributes
)
VALUES
    (
        'migration-v4-a-room-2',
        'migration-v4-planning-a',
        'Laboratory A2',
        'LABORATORY',
        20,
        '{"building":"B","equipment":["computers","projector"]}'
    ),
    (
        'migration-v4-a-room-1',
        'migration-v4-planning-a',
        'Classroom A1',
        'CLASSROOM',
        30,
        '{"building":"A","floor":1}'
    ),
    (
        'migration-v4-b-room-1',
        'migration-v4-planning-b',
        'Classroom B1',
        'CLASSROOM',
        40,
        '{}'
    );

-- ============================================================
-- Activities
-- ============================================================

INSERT INTO activity (
    id,
    planning_problem_id,
    name,
    type,
    time_slots_restricted,
    locations_restricted,
    required_location_capacity,
    attributes
)
VALUES
    (
        'migration-v4-a-activity-3',
        'migration-v4-planning-a',
        'Physics Laboratory',
        'LAB',
        TRUE,
        TRUE,
        15,
        '{"subject":"Physics","practical":true}'
    ),
    (
        'migration-v4-a-activity-1',
        'migration-v4-planning-a',
        'Mathematics',
        'CLASS',
        TRUE,
        TRUE,
        25,
        '{"subject":"Mathematics","level":1}'
    ),
    (
        'migration-v4-a-activity-2',
        'migration-v4-planning-a',
        'Physics',
        'CLASS',
        FALSE,
        FALSE,
        NULL,
        '{}'
    ),
    (
        'migration-v4-b-activity-2',
        'migration-v4-planning-b',
        'Software Engineering',
        'CLASS',
        FALSE,
        FALSE,
        NULL,
        '{}'
    ),
    (
        'migration-v4-b-activity-1',
        'migration-v4-planning-b',
        'Programming',
        'CLASS',
        TRUE,
        TRUE,
        30,
        '{"subject":"Programming"}'
    );

-- ============================================================
-- Activity allowed time slots
-- ============================================================

INSERT INTO activity_allowed_time_slot (
    activity_id,
    time_slot_id
)
VALUES
    (
        'migration-v4-a-activity-1',
        'migration-v4-a-slot-2'
    ),
    (
        'migration-v4-a-activity-1',
        'migration-v4-a-slot-1'
    ),
    (
        'migration-v4-b-activity-1',
        'migration-v4-b-slot-1'
    );

-- ============================================================
-- Activity allowed locations
-- ============================================================

INSERT INTO activity_allowed_location (
    activity_id,
    location_id
)
VALUES
    (
        'migration-v4-a-activity-1',
        'migration-v4-a-room-1'
    ),
    (
        'migration-v4-b-activity-1',
        'migration-v4-b-room-1'
    );

-- ============================================================
-- Resource requirements
-- ============================================================

INSERT INTO resource_requirement (
    id,
    activity_id,
    resource_type_id,
    quantity,
    candidate_resources_restricted
)
VALUES
    (
        'migration-v4-a-req-teacher-1',
        'migration-v4-a-activity-1',
        'migration-v4-a-teacher',
        1,
        TRUE
    ),
    (
        'migration-v4-a-req-group-1',
        'migration-v4-a-activity-1',
        'migration-v4-a-student-group',
        1,
        TRUE
    ),
    (
        'migration-v4-a-req-teacher-2',
        'migration-v4-a-activity-2',
        'migration-v4-a-teacher',
        1,
        FALSE
    ),
    (
        'migration-v4-a-req-teacher-3',
        'migration-v4-a-activity-3',
        'migration-v4-a-teacher',
        1,
        TRUE
    ),
    (
        'migration-v4-b-req-teacher-1',
        'migration-v4-b-activity-1',
        'migration-v4-b-teacher',
        1,
        TRUE
    ),
    (
        'migration-v4-b-req-teacher-2',
        'migration-v4-b-activity-2',
        'migration-v4-b-teacher',
        1,
        FALSE
    );

-- ============================================================
-- Requirement candidate resources
-- ============================================================

INSERT INTO requirement_candidate_resource (
    requirement_id,
    resource_id
)
VALUES
    (
        'migration-v4-a-req-teacher-1',
        'migration-v4-a-teacher-2'
    ),
    (
        'migration-v4-a-req-teacher-1',
        'migration-v4-a-teacher-1'
    ),
    (
        'migration-v4-a-req-group-1',
        'migration-v4-a-group-1'
    ),
    (
        'migration-v4-b-req-teacher-1',
        'migration-v4-b-teacher-1'
    );

-- ============================================================
-- Planning constraints
-- ============================================================

INSERT INTO planning_constraint (
    id,
    planning_problem_id,
    constraint_key,
    constraint_type,
    name,
    weight,
    configuration
)
VALUES
    (
        'migration-v4-a-no-overlap',
        'migration-v4-planning-a',
        'NO_OVERLAP',
        'HARD',
        'No overlap',
        1000.0,
        '{}'
    ),
    (
        'migration-v4-a-required-resource',
        'migration-v4-planning-a',
        'REQUIRED_RESOURCE',
        'HARD',
        'Required resources',
        1000.0,
        '{}'
    ),
    (
        'migration-v4-a-location-capacity',
        'migration-v4-planning-a',
        'LOCATION_CAPACITY',
        'HARD',
        'Location capacity',
        1000.0,
        '{}'
    ),
    (
        'migration-v4-a-availability',
        'migration-v4-planning-a',
        'AVAILABILITY',
        'HARD',
        'Resource availability',
        1500.0,
        '{
            "availableTimeSlotIdsByResourceId": {
                "migration-v4-a-teacher-1": [
                    "migration-v4-a-slot-1",
                    "migration-v4-a-slot-2"
                ],
                "migration-v4-a-teacher-2": []
            }
        }'
    ),
    (
        'migration-v4-a-preferred-time-slot',
        'migration-v4-planning-a',
        'PREFERRED_TIME_SLOT',
        'SOFT',
        'Preferred time slots',
        15.0,
        '{
            "preferredTimeSlotIdsByActivityId": {
                "migration-v4-a-activity-1": [
                    "migration-v4-a-slot-1"
                ],
                "migration-v4-a-activity-2": [
                    "migration-v4-a-slot-3"
                ]
            }
        }'
    ),
    (
        'migration-v4-a-max-consecutive',
        'migration-v4-planning-a',
        'MAX_CONSECUTIVE',
        'SOFT',
        'Maximum consecutive assignments',
        10.0,
        '{"maxConsecutive":3}'
    ),
    (
        'migration-v4-a-balanced-workload',
        'migration-v4-planning-a',
        'BALANCED_WORKLOAD',
        'SOFT',
        'Balanced workload',
        20.0,
        '{
            "resourceIds": [
                "migration-v4-a-teacher-1",
                "migration-v4-a-teacher-2"
            ],
            "allowedDifference": 1
        }'
    ),
    (
        'migration-v4-b-no-overlap',
        'migration-v4-planning-b',
        'NO_OVERLAP',
        'HARD',
        'No overlap',
        1000.0,
        '{}'
    ),
    (
        'migration-v4-b-required-resource',
        'migration-v4-planning-b',
        'REQUIRED_RESOURCE',
        'HARD',
        'Required resources',
        1000.0,
        '{}'
    ),
    (
        'migration-v4-b-location-capacity',
        'migration-v4-planning-b',
        'LOCATION_CAPACITY',
        'HARD',
        'Location capacity',
        1000.0,
        '{}'
    );

-- ============================================================
-- Optimization configurations
-- ============================================================

INSERT INTO optimization_configuration (
    planning_problem_id,
    population_size,
    generation_limit,
    mutation_probability,
    crossover_probability,
    elite_count,
    random_seed
)
VALUES
    (
        'migration-v4-planning-a',
        100,
        500,
        0.05,
        0.80,
        5,
        42
    ),
    (
        'migration-v4-planning-b',
        50,
        200,
        0.10,
        0.70,
        2,
        NULL
    );

-- ============================================================
-- Synthetic stored optimization result
-- ============================================================

INSERT INTO optimization_result (
    planning_problem_id,
    fitness,
    feasible,
    hard_penalty,
    soft_penalty,
    generations_executed,
    execution_time_millis,
    random_seed,
    assignments,
    constraint_results
)
VALUES
    (
        'migration-v4-planning-a',
        1000.0,
        FALSE,
        1000.0,
        0.0,
        150,
        850,
        42,
        '[
            {
                "activityId": "migration-v4-a-activity-1",
                "timeSlotId": "migration-v4-a-slot-1",
                "resourceAssignments": {
                    "migration-v4-a-req-teacher-1": [
                        "migration-v4-a-teacher-1"
                    ],
                    "migration-v4-a-req-group-1": [
                        "migration-v4-a-group-1"
                    ]
                },
                "locationId": "migration-v4-a-room-1"
            }
        ]',
        '[
            {
                "constraintId": "migration-v4-a-required-resource",
                "type": "HARD",
                "violations": 1,
                "rawPenalty": 1.0,
                "weight": 1000.0,
                "weightedPenalty": 1000.0,
                "violationDetails": [
                    {
                        "message": "Required resource is missing",
                        "penalty": 1.0,
                        "relatedEntityIds": [
                            "migration-v4-a-activity-3",
                            "migration-v4-a-req-teacher-3"
                        ]
                    }
                ]
            }
        ]'
    );

-- ============================================================
-- Complete dataset creation
-- ============================================================

COMMIT;

SELECT
    'V3 migration test dataset created successfully'
        AS result;

