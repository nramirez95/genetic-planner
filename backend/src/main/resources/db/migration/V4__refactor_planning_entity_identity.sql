-- ============================================================
-- 1. Validate existing aggregate boundaries
-- ============================================================

DO $$
BEGIN
    -- Resource -> ResourceType
    IF EXISTS (
        SELECT 1
        FROM resource r
        JOIN resource_type rt ON rt.id = r.type_id
        WHERE r.planning_problem_id <> rt.planning_problem_id
    ) THEN
        RAISE EXCEPTION
            'Migration V4: resource references a type from another planning';
END IF;

    -- ResourceRequirement -> ResourceType
    IF EXISTS (
        SELECT 1
        FROM resource_requirement rr
        JOIN activity a ON a.id = rr.activity_id
        JOIN resource_type rt ON rt.id = rr.resource_type_id
        WHERE a.planning_problem_id <> rt.planning_problem_id
    ) THEN
        RAISE EXCEPTION
            'Migration V4: requirement references a type from another planning';
END IF;

    -- Activity -> Allowed TimeSlot
    IF EXISTS (
        SELECT 1
        FROM activity_allowed_time_slot ats
        JOIN activity a ON a.id = ats.activity_id
        JOIN time_slot ts ON ts.id = ats.time_slot_id
        WHERE a.planning_problem_id <> ts.planning_problem_id
    ) THEN
        RAISE EXCEPTION
            'Migration V4: activity references a time slot from another planning';
END IF;

    -- Activity -> Allowed Location
    IF EXISTS (
        SELECT 1
        FROM activity_allowed_location al
        JOIN activity a ON a.id = al.activity_id
        JOIN location l ON l.id = al.location_id
        WHERE a.planning_problem_id <> l.planning_problem_id
    ) THEN
        RAISE EXCEPTION
            'Migration V4: activity references a location from another planning';
END IF;

    -- ResourceRequirement -> Candidate Resource
    IF EXISTS (
        SELECT 1
        FROM requirement_candidate_resource rcr
        JOIN resource_requirement rr
            ON rr.id = rcr.requirement_id
        JOIN activity a ON a.id = rr.activity_id
        JOIN resource r ON r.id = rcr.resource_id
        WHERE a.planning_problem_id <> r.planning_problem_id
    ) THEN
        RAISE EXCEPTION
            'Migration V4: requirement references a resource from another planning';
END IF;
END $$;


-- ============================================================
-- 2. Add technical identity and collection positions
-- ============================================================

ALTER TABLE resource_type
    ADD COLUMN persistence_id UUID,
    ADD COLUMN position INTEGER;

ALTER TABLE resource
    ADD COLUMN persistence_id UUID,
    ADD COLUMN position INTEGER;

ALTER TABLE activity
    ADD COLUMN persistence_id UUID,
    ADD COLUMN position INTEGER;

ALTER TABLE time_slot
    ADD COLUMN persistence_id UUID,
    ADD COLUMN position INTEGER;

ALTER TABLE location
    ADD COLUMN persistence_id UUID,
    ADD COLUMN position INTEGER;

ALTER TABLE planning_constraint
    ADD COLUMN persistence_id UUID,
    ADD COLUMN position INTEGER;

ALTER TABLE resource_requirement
    ADD COLUMN persistence_id UUID,
    ADD COLUMN planning_problem_id VARCHAR(255),
    ADD COLUMN position INTEGER;


-- ============================================================
-- 3. Populate technical identifiers
-- ============================================================

UPDATE resource_type
SET persistence_id = gen_random_uuid();

UPDATE resource
SET persistence_id = gen_random_uuid();

UPDATE activity
SET persistence_id = gen_random_uuid();

UPDATE time_slot
SET persistence_id = gen_random_uuid();

UPDATE location
SET persistence_id = gen_random_uuid();

UPDATE planning_constraint
SET persistence_id = gen_random_uuid();

UPDATE resource_requirement
SET persistence_id = gen_random_uuid();


-- ============================================================
-- 4. Initialize collection positions
-- ============================================================
--
-- Historical collection order was not explicitly persisted.
-- Initialize positions deterministically using domain IDs.
-- Positions start at zero.
--
-- ============================================================

-- Resource types

WITH ordered AS (
    SELECT
        id,
        ROW_NUMBER() OVER (
            PARTITION BY planning_problem_id
            ORDER BY id COLLATE "C"
        ) - 1 AS new_position
    FROM resource_type
)
UPDATE resource_type rt
SET position = ordered.new_position
    FROM ordered
WHERE rt.id = ordered.id;


-- Resources

WITH ordered AS (
    SELECT
        id,
        ROW_NUMBER() OVER (
            PARTITION BY planning_problem_id
            ORDER BY id COLLATE "C"
        ) - 1 AS new_position
    FROM resource
)
UPDATE resource r
SET position = ordered.new_position
    FROM ordered
WHERE r.id = ordered.id;


-- Activities

WITH ordered AS (
    SELECT
        id,
        ROW_NUMBER() OVER (
            PARTITION BY planning_problem_id
            ORDER BY id COLLATE "C"
        ) - 1 AS new_position
    FROM activity
)
UPDATE activity a
SET position = ordered.new_position
    FROM ordered
WHERE a.id = ordered.id;


-- Time slots

WITH ordered AS (
    SELECT
        id,
        ROW_NUMBER() OVER (
            PARTITION BY planning_problem_id
            ORDER BY id COLLATE "C"
        ) - 1 AS new_position
    FROM time_slot
)
UPDATE time_slot ts
SET position = ordered.new_position
    FROM ordered
WHERE ts.id = ordered.id;


-- Locations

WITH ordered AS (
    SELECT
        id,
        ROW_NUMBER() OVER (
            PARTITION BY planning_problem_id
            ORDER BY id COLLATE "C"
        ) - 1 AS new_position
    FROM location
)
UPDATE location l
SET position = ordered.new_position
    FROM ordered
WHERE l.id = ordered.id;


-- Planning constraints

WITH ordered AS (
    SELECT
        id,
        ROW_NUMBER() OVER (
            PARTITION BY planning_problem_id
            ORDER BY id COLLATE "C"
        ) - 1 AS new_position
    FROM planning_constraint
)
UPDATE planning_constraint pc
SET position = ordered.new_position
    FROM ordered
WHERE pc.id = ordered.id;


-- Resource requirements
-- Requirement positions are local to their owning activity.

WITH ordered AS (
    SELECT
        id,
        ROW_NUMBER() OVER (
            PARTITION BY activity_id
            ORDER BY id COLLATE "C"
        ) - 1 AS new_position
    FROM resource_requirement
)
UPDATE resource_requirement rr
SET position = ordered.new_position
    FROM ordered
WHERE rr.id = ordered.id;


-- ============================================================
-- 5. Add new relationship columns
-- ============================================================

ALTER TABLE resource
    ADD COLUMN type_persistence_id UUID;

ALTER TABLE resource_requirement
    ADD COLUMN activity_persistence_id UUID,
    ADD COLUMN resource_type_persistence_id UUID;

ALTER TABLE activity_allowed_time_slot
    ADD COLUMN planning_problem_id VARCHAR(255),
    ADD COLUMN activity_persistence_id UUID,
    ADD COLUMN time_slot_persistence_id UUID;

ALTER TABLE activity_allowed_location
    ADD COLUMN planning_problem_id VARCHAR(255),
    ADD COLUMN activity_persistence_id UUID,
    ADD COLUMN location_persistence_id UUID;

ALTER TABLE requirement_candidate_resource
    ADD COLUMN planning_problem_id VARCHAR(255),
    ADD COLUMN requirement_persistence_id UUID,
    ADD COLUMN resource_persistence_id UUID;


-- ============================================================
-- 6. Migrate existing relationships
-- ============================================================

-- Resource -> ResourceType

UPDATE resource r
SET type_persistence_id = rt.persistence_id
    FROM resource_type rt
WHERE r.type_id = rt.id;


-- ResourceRequirement -> Activity

UPDATE resource_requirement rr
SET
    activity_persistence_id = a.persistence_id,
    planning_problem_id = a.planning_problem_id
    FROM activity a
WHERE rr.activity_id = a.id;


-- ResourceRequirement -> ResourceType

UPDATE resource_requirement rr
SET resource_type_persistence_id = rt.persistence_id
    FROM resource_type rt
WHERE rr.resource_type_id = rt.id;


-- Activity -> Allowed TimeSlot

UPDATE activity_allowed_time_slot ats
SET
    planning_problem_id = a.planning_problem_id,
    activity_persistence_id = a.persistence_id,
    time_slot_persistence_id = ts.persistence_id
    FROM activity a, time_slot ts
WHERE ats.activity_id = a.id
  AND ats.time_slot_id = ts.id;


-- Activity -> Allowed Location

UPDATE activity_allowed_location al
SET
    planning_problem_id = a.planning_problem_id,
    activity_persistence_id = a.persistence_id,
    location_persistence_id = l.persistence_id
    FROM activity a, location l
WHERE al.activity_id = a.id
  AND al.location_id = l.id;


-- ResourceRequirement -> Candidate Resource

UPDATE requirement_candidate_resource rcr
SET
    planning_problem_id = rr.planning_problem_id,
    requirement_persistence_id = rr.persistence_id,
    resource_persistence_id = r.persistence_id
    FROM resource_requirement rr, resource r
WHERE rcr.requirement_id = rr.id
  AND rcr.resource_id = r.id;


-- ============================================================
-- 7. Enforce mandatory columns
-- ============================================================

ALTER TABLE resource_type
    ALTER COLUMN persistence_id SET NOT NULL,
ALTER COLUMN position SET NOT NULL;

ALTER TABLE resource
    ALTER COLUMN persistence_id SET NOT NULL,
ALTER COLUMN position SET NOT NULL,
    ALTER COLUMN type_persistence_id SET NOT NULL;

ALTER TABLE activity
    ALTER COLUMN persistence_id SET NOT NULL,
ALTER COLUMN position SET NOT NULL;

ALTER TABLE time_slot
    ALTER COLUMN persistence_id SET NOT NULL,
ALTER COLUMN position SET NOT NULL;

ALTER TABLE location
    ALTER COLUMN persistence_id SET NOT NULL,
ALTER COLUMN position SET NOT NULL;

ALTER TABLE planning_constraint
    ALTER COLUMN persistence_id SET NOT NULL,
ALTER COLUMN position SET NOT NULL;

ALTER TABLE resource_requirement
    ALTER COLUMN persistence_id SET NOT NULL,
ALTER COLUMN planning_problem_id SET NOT NULL,
    ALTER COLUMN activity_persistence_id SET NOT NULL,
    ALTER COLUMN resource_type_persistence_id SET NOT NULL,
    ALTER COLUMN position SET NOT NULL;

ALTER TABLE activity_allowed_time_slot
    ALTER COLUMN planning_problem_id SET NOT NULL,
ALTER COLUMN activity_persistence_id SET NOT NULL,
    ALTER COLUMN time_slot_persistence_id SET NOT NULL;

ALTER TABLE activity_allowed_location
    ALTER COLUMN planning_problem_id SET NOT NULL,
ALTER COLUMN activity_persistence_id SET NOT NULL,
    ALTER COLUMN location_persistence_id SET NOT NULL;

ALTER TABLE requirement_candidate_resource
    ALTER COLUMN planning_problem_id SET NOT NULL,
ALTER COLUMN requirement_persistence_id SET NOT NULL,
    ALTER COLUMN resource_persistence_id SET NOT NULL;


-- ============================================================
-- 8. Remove legacy foreign keys
-- ============================================================
--
-- Foreign keys referencing planning_problem are preserved.
-- Only relationships referencing legacy domain primary keys
-- are removed.
--
-- ============================================================

ALTER TABLE resource
DROP CONSTRAINT fk_resource_type;

ALTER TABLE resource_requirement
DROP CONSTRAINT fk_resource_requirement_activity,
    DROP CONSTRAINT fk_resource_requirement_resource_type;

ALTER TABLE activity_allowed_time_slot
DROP CONSTRAINT fk_activity_allowed_time_slot_activity,
    DROP CONSTRAINT fk_activity_allowed_time_slot_time_slot;

ALTER TABLE activity_allowed_location
DROP CONSTRAINT fk_activity_allowed_location_activity,
    DROP CONSTRAINT fk_activity_allowed_location_location;

ALTER TABLE requirement_candidate_resource
DROP CONSTRAINT fk_requirement_candidate_requirement,
    DROP CONSTRAINT fk_requirement_candidate_resource;


-- ============================================================
-- 9. Replace primary keys
-- ============================================================

-- Child entity primary keys

ALTER TABLE resource_type
DROP CONSTRAINT resource_type_pkey,
    ADD CONSTRAINT resource_type_pkey
        PRIMARY KEY (persistence_id);

ALTER TABLE resource
DROP CONSTRAINT resource_pkey,
    ADD CONSTRAINT resource_pkey
        PRIMARY KEY (persistence_id);

ALTER TABLE activity
DROP CONSTRAINT activity_pkey,
    ADD CONSTRAINT activity_pkey
        PRIMARY KEY (persistence_id);

ALTER TABLE time_slot
DROP CONSTRAINT time_slot_pkey,
    ADD CONSTRAINT time_slot_pkey
        PRIMARY KEY (persistence_id);

ALTER TABLE location
DROP CONSTRAINT location_pkey,
    ADD CONSTRAINT location_pkey
        PRIMARY KEY (persistence_id);

ALTER TABLE planning_constraint
DROP CONSTRAINT planning_constraint_pkey,
    ADD CONSTRAINT planning_constraint_pkey
        PRIMARY KEY (persistence_id);

ALTER TABLE resource_requirement
DROP CONSTRAINT resource_requirement_pkey,
    ADD CONSTRAINT resource_requirement_pkey
        PRIMARY KEY (persistence_id);


-- Association primary keys

ALTER TABLE activity_allowed_time_slot
DROP CONSTRAINT activity_allowed_time_slot_pkey,
    ADD CONSTRAINT activity_allowed_time_slot_pkey
        PRIMARY KEY (
            activity_persistence_id,
            time_slot_persistence_id
        );

ALTER TABLE activity_allowed_location
DROP CONSTRAINT activity_allowed_location_pkey,
    ADD CONSTRAINT activity_allowed_location_pkey
        PRIMARY KEY (
            activity_persistence_id,
            location_persistence_id
        );

ALTER TABLE requirement_candidate_resource
DROP CONSTRAINT requirement_candidate_resource_pkey,
    ADD CONSTRAINT requirement_candidate_resource_pkey
        PRIMARY KEY (
            requirement_persistence_id,
            resource_persistence_id
        );


-- ============================================================
-- 10. Add contextual uniqueness and ordering constraints
-- ============================================================
--
-- Domain identifiers are unique within their owning context.
-- Contextual technical identifiers support composite FKs.
-- Collection positions are unique and non-negative.
--
-- ============================================================

-- Resource types

ALTER TABLE resource_type
    ADD CONSTRAINT uk_resource_type_planning_id
        UNIQUE (planning_problem_id, id),

    ADD CONSTRAINT uk_resource_type_planning_persistence_id
        UNIQUE (planning_problem_id, persistence_id),

    ADD CONSTRAINT uk_resource_type_planning_position
        UNIQUE (planning_problem_id, position),

    ADD CONSTRAINT chk_resource_type_position
        CHECK (position >= 0);


-- Resources

ALTER TABLE resource
    ADD CONSTRAINT uk_resource_planning_id
        UNIQUE (planning_problem_id, id),

    ADD CONSTRAINT uk_resource_planning_persistence_id
        UNIQUE (planning_problem_id, persistence_id),

    ADD CONSTRAINT uk_resource_planning_position
        UNIQUE (planning_problem_id, position),

    ADD CONSTRAINT chk_resource_position
        CHECK (position >= 0);


-- Activities

ALTER TABLE activity
    ADD CONSTRAINT uk_activity_planning_id
        UNIQUE (planning_problem_id, id),

    ADD CONSTRAINT uk_activity_planning_persistence_id
        UNIQUE (planning_problem_id, persistence_id),

    ADD CONSTRAINT uk_activity_planning_position
        UNIQUE (planning_problem_id, position),

    ADD CONSTRAINT chk_activity_position
        CHECK (position >= 0);


-- Time slots

ALTER TABLE time_slot
    ADD CONSTRAINT uk_time_slot_planning_id
        UNIQUE (planning_problem_id, id),

    ADD CONSTRAINT uk_time_slot_planning_persistence_id
        UNIQUE (planning_problem_id, persistence_id),

    ADD CONSTRAINT uk_time_slot_planning_position
        UNIQUE (planning_problem_id, position),

    ADD CONSTRAINT chk_time_slot_position
        CHECK (position >= 0);


-- Locations

ALTER TABLE location
    ADD CONSTRAINT uk_location_planning_id
        UNIQUE (planning_problem_id, id),

    ADD CONSTRAINT uk_location_planning_persistence_id
        UNIQUE (planning_problem_id, persistence_id),

    ADD CONSTRAINT uk_location_planning_position
        UNIQUE (planning_problem_id, position),

    ADD CONSTRAINT chk_location_position
        CHECK (position >= 0);


-- Planning constraints

ALTER TABLE planning_constraint
    ADD CONSTRAINT uk_constraint_planning_id
        UNIQUE (planning_problem_id, id),

    ADD CONSTRAINT uk_constraint_planning_persistence_id
        UNIQUE (planning_problem_id, persistence_id),

    ADD CONSTRAINT uk_constraint_planning_position
        UNIQUE (planning_problem_id, position),

    ADD CONSTRAINT chk_constraint_position
        CHECK (position >= 0);


-- Resource requirements

ALTER TABLE resource_requirement
    ADD CONSTRAINT uk_requirement_activity_id
        UNIQUE (activity_persistence_id, id),

    ADD CONSTRAINT uk_requirement_activity_position
        UNIQUE (activity_persistence_id, position),

    ADD CONSTRAINT uk_requirement_planning_persistence_id
        UNIQUE (planning_problem_id, persistence_id),

    ADD CONSTRAINT chk_requirement_position
        CHECK (position >= 0);


-- ============================================================
-- 11. Add contextual foreign keys
-- ============================================================
--
-- All relational references between child entities include
-- the planning context to prevent cross-aggregate references.
--
-- ============================================================

-- Resource -> ResourceType

ALTER TABLE resource
    ADD CONSTRAINT fk_resource_type
        FOREIGN KEY (
                     planning_problem_id,
                     type_persistence_id
            )
            REFERENCES resource_type (
                                      planning_problem_id,
                                      persistence_id
                );


-- ResourceRequirement -> Activity / ResourceType

ALTER TABLE resource_requirement
    ADD CONSTRAINT fk_requirement_activity
        FOREIGN KEY (
                     planning_problem_id,
                     activity_persistence_id
            )
            REFERENCES activity (
                                 planning_problem_id,
                                 persistence_id
                )
            ON DELETE CASCADE,

    ADD CONSTRAINT fk_requirement_resource_type
        FOREIGN KEY (
            planning_problem_id,
            resource_type_persistence_id
        )
        REFERENCES resource_type (
            planning_problem_id,
            persistence_id
        );


-- Activity -> Allowed TimeSlot

ALTER TABLE activity_allowed_time_slot
    ADD CONSTRAINT fk_allowed_time_slot_activity
        FOREIGN KEY (
                     planning_problem_id,
                     activity_persistence_id
            )
            REFERENCES activity (
                                 planning_problem_id,
                                 persistence_id
                )
            ON DELETE CASCADE,

    ADD CONSTRAINT fk_allowed_time_slot_time_slot
        FOREIGN KEY (
            planning_problem_id,
            time_slot_persistence_id
        )
        REFERENCES time_slot (
            planning_problem_id,
            persistence_id
        )
        ON DELETE CASCADE;


-- Activity -> Allowed Location

ALTER TABLE activity_allowed_location
    ADD CONSTRAINT fk_allowed_location_activity
        FOREIGN KEY (
                     planning_problem_id,
                     activity_persistence_id
            )
            REFERENCES activity (
                                 planning_problem_id,
                                 persistence_id
                )
            ON DELETE CASCADE,

    ADD CONSTRAINT fk_allowed_location_location
        FOREIGN KEY (
            planning_problem_id,
            location_persistence_id
        )
        REFERENCES location (
            planning_problem_id,
            persistence_id
        )
        ON DELETE CASCADE;


-- ResourceRequirement -> Candidate Resource

ALTER TABLE requirement_candidate_resource
    ADD CONSTRAINT fk_candidate_resource_requirement
        FOREIGN KEY (
                     planning_problem_id,
                     requirement_persistence_id
            )
            REFERENCES resource_requirement (
                                             planning_problem_id,
                                             persistence_id
                )
            ON DELETE CASCADE,

    ADD CONSTRAINT fk_candidate_resource_resource
        FOREIGN KEY (
            planning_problem_id,
            resource_persistence_id
        )
        REFERENCES resource (
            planning_problem_id,
            persistence_id
        )
        ON DELETE CASCADE;


-- ============================================================
-- 12. Remove obsolete relationship columns
-- ============================================================
--
-- Domain entity IDs are preserved.
-- Only legacy foreign key columns are removed.
--
-- ============================================================

ALTER TABLE resource
DROP COLUMN type_id;

ALTER TABLE resource_requirement
DROP COLUMN activity_id,
    DROP COLUMN resource_type_id;

ALTER TABLE activity_allowed_time_slot
DROP COLUMN activity_id,
    DROP COLUMN time_slot_id;

ALTER TABLE activity_allowed_location
DROP COLUMN activity_id,
    DROP COLUMN location_id;

ALTER TABLE requirement_candidate_resource
DROP COLUMN requirement_id,
    DROP COLUMN resource_id;


-- ============================================================
-- 13. Update indexes
-- ============================================================

-- Remove indexes superseded by contextual unique constraints.

DROP INDEX IF EXISTS idx_resource_planning_problem;
DROP INDEX IF EXISTS idx_time_slot_planning_problem;
DROP INDEX IF EXISTS idx_location_planning_problem;
DROP INDEX IF EXISTS idx_activity_planning_problem;
DROP INDEX IF EXISTS idx_constraint_planning_problem;

-- The legacy requirement activity index is automatically
-- removed when its activity_id column is dropped.


-- Resource type references

CREATE INDEX idx_resource_context_type
    ON resource (
                 planning_problem_id,
                 type_persistence_id
        );


-- Requirement references

CREATE INDEX idx_requirement_context_activity
    ON resource_requirement (
                             planning_problem_id,
                             activity_persistence_id
        );

CREATE INDEX idx_requirement_context_type
    ON resource_requirement (
                             planning_problem_id,
                             resource_type_persistence_id
        );


-- Activity allowed time slots

CREATE INDEX idx_allowed_time_slot_context_activity
    ON activity_allowed_time_slot (
                                   planning_problem_id,
                                   activity_persistence_id
        );

CREATE INDEX idx_allowed_time_slot_context_slot
    ON activity_allowed_time_slot (
                                   planning_problem_id,
                                   time_slot_persistence_id
        );


-- Activity allowed locations

CREATE INDEX idx_allowed_location_context_activity
    ON activity_allowed_location (
                                  planning_problem_id,
                                  activity_persistence_id
        );

CREATE INDEX idx_allowed_location_context_location
    ON activity_allowed_location (
                                  planning_problem_id,
                                  location_persistence_id
        );


-- Requirement candidate resources

CREATE INDEX idx_candidate_resource_context_requirement
    ON requirement_candidate_resource (
                                       planning_problem_id,
                                       requirement_persistence_id
        );

CREATE INDEX idx_candidate_resource_context_resource
    ON requirement_candidate_resource (
                                       planning_problem_id,
                                       resource_persistence_id
        );
