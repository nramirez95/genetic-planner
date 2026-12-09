package com.geneticplanner.domain.validation

import com.geneticplanner.domain.Activity
import com.geneticplanner.domain.Location
import com.geneticplanner.domain.PlanningHorizon
import com.geneticplanner.domain.PlanningProblem
import com.geneticplanner.domain.Resource
import com.geneticplanner.domain.ResourceRequirement
import com.geneticplanner.domain.ResourceType
import com.geneticplanner.domain.TimeSlot
import com.geneticplanner.domain.constraint.hard.AvailabilityConstraint
import com.geneticplanner.domain.constraint.hard.NoOverlapConstraint
import com.geneticplanner.domain.constraint.soft.BalancedWorkloadConstraint
import com.geneticplanner.domain.constraint.soft.PreferredTimeSlotConstraint
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import java.time.LocalDateTime

class ProblemValidatorTest {

    private val validator = ProblemValidator()

    @Test
    fun `valid problem returns no validation errors`() {
        val result = validator.validate(validProblem())

        assertTrue(result.isValid)
        assertTrue(result.errors.isEmpty())
    }

    @Test
    fun `duplicate resource IDs are detected`() {
        val problem = validProblem().copy(
            resources = listOf(
                Resource(
                    id = "teacher-1",
                    name = "Teacher 1",
                    typeId = "teacher"
                ),
                Resource(
                    id = "teacher-1",
                    name = "Teacher 2",
                    typeId = "teacher"
                )
            )
        )

        val result = validator.validate(problem)

        assertFalse(result.isValid)
        assertTrue(
            result.errors.any {
                it.code == ValidationErrorCode.DUPLICATE_ID &&
                        it.entityType == "Resource" &&
                        it.entityId == "teacher-1"
            }
        )
    }

    @Test
    fun `duplicate constraint IDs are detected`() {
        val original = validProblem()

        val problem = original.copy(
            constraints = listOf(
                NoOverlapConstraint(
                    id = "constraint-1",
                    name = "No overlap 1",
                    weight = 1000.0,
                    timeSlots = original.timeSlots
                ),
                NoOverlapConstraint(
                    id = "constraint-1",
                    name = "No overlap 2",
                    weight = 1000.0,
                    timeSlots = original.timeSlots
                )
            )
        )

        val result = validator.validate(problem)

        assertFalse(result.isValid)
        assertTrue(
            result.errors.any {
                it.code == ValidationErrorCode.DUPLICATE_ID &&
                        it.entityType == "Constraint" &&
                        it.entityId == "constraint-1" &&
                        it.field == "id"
            }
        )
    }

    @Test
    fun `constraints of the same type with different IDs are valid`() {
        val original = validProblem()

        val problem = original.copy(
            constraints = listOf(
                NoOverlapConstraint(
                    id = "constraint-1",
                    name = "No overlap 1",
                    weight = 1000.0,
                    timeSlots = original.timeSlots
                ),
                NoOverlapConstraint(
                    id = "constraint-2",
                    name = "No overlap 2",
                    weight = 2000.0,
                    timeSlots = original.timeSlots
                )
            )
        )

        val result = validator.validate(problem)

        assertTrue(result.isValid)
        assertTrue(result.errors.isEmpty())
    }

    @Test
    fun `duplicate requirement IDs within the same activity are detected`() {
        val original = validProblem()
        val activity = original.activities.first()
        val requirement = activity.resourceRequirements.first()

        val problem = original.copy(
            activities = listOf(
                activity.copy(
                    resourceRequirements = listOf(
                        requirement,
                        requirement.copy()
                    )
                )
            )
        )

        val result = validator.validate(problem)

        assertFalse(result.isValid)
        assertTrue(
            result.errors.any {
                it.code == ValidationErrorCode.DUPLICATE_ID &&
                        it.entityType == "ResourceRequirement" &&
                        it.entityId == "teacher-requirement" &&
                        it.field == "id"
            }
        )
    }

    @Test
    fun `requirement IDs can be shared across different activities`() {
        val original = validProblem()
        val activity = original.activities.first()

        val problem = original.copy(
            activities = listOf(
                activity,
                activity.copy(
                    id = "math-session-2",
                    name = "Mathematics 1A - Session 2",
                    resourceRequirements =
                        activity.resourceRequirements.map { it.copy() }
                )
            )
        )

        val result = validator.validate(problem)

        assertTrue(result.isValid)
        assertTrue(result.errors.isEmpty())
    }

    @Test
    fun `invalid planning horizon is detected`() {
        val problem = validProblem().copy(
            planningHorizon = PlanningHorizon(
                start = LocalDateTime.of(2026, 9, 25, 18, 0),
                end = LocalDateTime.of(2026, 9, 21, 8, 0)
            )
        )

        val result = validator.validate(problem)

        assertFalse(result.isValid)
        assertTrue(
            result.errors.any {
                it.code == ValidationErrorCode.INVALID_PLANNING_HORIZON
            }
        )
    }

    @Test
    fun `time slot outside planning horizon is detected`() {
        val original = validProblem()

        val problem = original.copy(
            timeSlots = listOf(
                TimeSlot(
                    id = "slot-1",
                    start = LocalDateTime.of(2026, 9, 26, 9, 0),
                    end = LocalDateTime.of(2026, 9, 26, 10, 0)
                )
            )
        )

        val result = validator.validate(problem)

        assertFalse(result.isValid)
        assertTrue(
            result.errors.any {
                it.code == ValidationErrorCode.INVALID_TIME_SLOT &&
                        it.entityId == "slot-1"
            }
        )
    }

    @Test
    fun `resource with unknown resource type is detected`() {
        val original = validProblem()

        val problem = original.copy(
            resources = listOf(
                original.resources.first().copy(
                    typeId = "unknown-type"
                )
            )
        )

        val result = validator.validate(problem)

        assertFalse(result.isValid)
        assertTrue(
            result.errors.any {
                it.code == ValidationErrorCode.UNKNOWN_RESOURCE_TYPE &&
                        it.entityType == "Resource" &&
                        it.entityId == "teacher-1"
            }
        )
    }

    @Test
    fun `insufficient candidate resources are detected`() {
        val original = validProblem()
        val activity = original.activities.first()

        val requirement = activity.resourceRequirements.first().copy(
            quantity = 2,
            candidateResourceIds = setOf("teacher-1")
        )

        val problem = original.copy(
            activities = listOf(
                activity.copy(
                    resourceRequirements = listOf(requirement)
                )
            )
        )

        val result = validator.validate(problem)

        assertFalse(result.isValid)
        assertTrue(
            result.errors.any {
                it.code ==
                        ValidationErrorCode.INSUFFICIENT_CANDIDATE_RESOURCES &&
                        it.entityId == "teacher-requirement"
            }
        )
    }

    @Test
    fun `resource requirement with unknown resource type is detected`() {
        val original = validProblem()
        val activity = original.activities.first()

        val requirement = activity.resourceRequirements.first().copy(
            resourceTypeId = "unknown-type",
            candidateResourceIds = null
        )

        val problem = original.copy(
            activities = listOf(
                activity.copy(
                    resourceRequirements = listOf(requirement)
                )
            )
        )

        val result = validator.validate(problem)

        assertFalse(result.isValid)
        assertTrue(
            result.errors.any {
                it.code == ValidationErrorCode.UNKNOWN_RESOURCE_TYPE &&
                        it.entityType == "ResourceRequirement" &&
                        it.entityId == "teacher-requirement"
            }
        )
    }

    @Test
    fun `unknown candidate resource is detected`() {
        val original = validProblem()
        val activity = original.activities.first()

        val requirement = activity.resourceRequirements.first().copy(
            candidateResourceIds = setOf("unknown-teacher")
        )

        val problem = original.copy(
            activities = listOf(
                activity.copy(
                    resourceRequirements = listOf(requirement)
                )
            )
        )

        val result = validator.validate(problem)

        assertFalse(result.isValid)
        assertTrue(
            result.errors.any {
                it.code == ValidationErrorCode.UNKNOWN_CANDIDATE_RESOURCE &&
                        it.entityId == "teacher-requirement"
            }
        )
    }

    @Test
    fun `candidate resource with wrong type is detected`() {
        val original = validProblem()

        val roomType = ResourceType(
            id = "room-resource",
            name = "Room Resource"
        )

        val roomResource = Resource(
            id = "room-resource-1",
            name = "Room Resource 1",
            typeId = roomType.id
        )

        val activity = original.activities.first()

        val requirement = activity.resourceRequirements.first().copy(
            candidateResourceIds = setOf(roomResource.id)
        )

        val problem = original.copy(
            resourceTypes = original.resourceTypes + roomType,
            resources = original.resources + roomResource,
            activities = listOf(
                activity.copy(
                    resourceRequirements = listOf(requirement)
                )
            )
        )

        val result = validator.validate(problem)

        assertFalse(result.isValid)
        assertTrue(
            result.errors.any {
                it.code ==
                        ValidationErrorCode.CANDIDATE_RESOURCE_TYPE_MISMATCH &&
                        it.entityId == "teacher-requirement"
            }
        )
    }

    @Test
    fun `resource requirement quantity below one is detected`() {
        val original = validProblem()
        val activity = original.activities.first()

        val requirement = activity.resourceRequirements.first().copy(
            quantity = 0
        )

        val problem = original.copy(
            activities = listOf(
                activity.copy(
                    resourceRequirements = listOf(requirement)
                )
            )
        )

        val result = validator.validate(problem)

        assertFalse(result.isValid)
        assertTrue(
            result.errors.any {
                it.code ==
                        ValidationErrorCode.INVALID_REQUIREMENT_QUANTITY &&
                        it.entityId == "teacher-requirement"
            }
        )
    }

    @Test
    fun `unknown allowed time slot is detected`() {
        val original = validProblem()

        val problem = original.copy(
            activities = listOf(
                original.activities.first().copy(
                    allowedTimeSlotIds = setOf("unknown-slot")
                )
            )
        )

        val result = validator.validate(problem)

        assertFalse(result.isValid)
        assertTrue(
            result.errors.any {
                it.code == ValidationErrorCode.UNKNOWN_TIME_SLOT &&
                        it.entityId == "math-session-1"
            }
        )
    }

    @Test
    fun `activity without possible time slot is detected`() {
        val original = validProblem()

        val problem = original.copy(
            activities = listOf(
                original.activities.first().copy(
                    allowedTimeSlotIds = emptySet()
                )
            )
        )

        val result = validator.validate(problem)

        assertFalse(result.isValid)
        assertTrue(
            result.errors.any {
                it.code == ValidationErrorCode.NO_POSSIBLE_TIME_SLOT &&
                        it.entityId == "math-session-1"
            }
        )
    }

    @Test
    fun `activity has no possible time slot when problem contains no time slots`() {
        val original = validProblem()

        val problem = original.copy(
            timeSlots = emptyList(),
            activities = listOf(
                original.activities.first().copy(
                    allowedTimeSlotIds = null
                )
            )
        )

        val result = validator.validate(problem)

        assertFalse(result.isValid)
        assertTrue(
            result.errors.any {
                it.code == ValidationErrorCode.NO_POSSIBLE_TIME_SLOT &&
                        it.entityId == "math-session-1"
            }
        )
    }

    @Test
    fun `unknown allowed location is detected`() {
        val original = validProblem()

        val problem = original.copy(
            activities = listOf(
                original.activities.first().copy(
                    allowedLocationIds = setOf("unknown-location")
                )
            )
        )

        val result = validator.validate(problem)

        assertFalse(result.isValid)
        assertTrue(
            result.errors.any {
                it.code == ValidationErrorCode.UNKNOWN_LOCATION &&
                        it.entityId == "math-session-1"
            }
        )
    }

    @Test
    fun `planning problem without activities is invalid`() {
        val problem = validProblem().copy(
            activities = emptyList()
        )

        val result = validator.validate(problem)

        assertFalse(result.isValid)
        assertTrue(
            result.errors.any {
                it.code == ValidationErrorCode.NO_ACTIVITIES &&
                        it.entityType == "PlanningProblem" &&
                        it.field == "activities"
            }
        )
    }

    @Test
    fun `duplicate resource IDs across different resource types are invalid`() {
        val original = validProblem()

        val groupType = ResourceType(
            id = "student-group",
            name = "Student group"
        )

        val problem = original.copy(
            resourceTypes = original.resourceTypes + groupType,
            resources = original.resources + Resource(
                id = original.resources.first().id,
                name = "Group A",
                typeId = groupType.id
            )
        )

        val result = validator.validate(problem)

        assertFalse(result.isValid)
        assertTrue(
            result.errors.any {
                it.code == ValidationErrorCode.DUPLICATE_ID &&
                        it.entityType == "Resource"
            }
        )
    }

    @Test
    fun `unrestricted requirement without enough resources is invalid`() {
        val original = validProblem()
        val activity = original.activities.first()

        val requirement = activity.resourceRequirements.first().copy(
            quantity = 2,
            candidateResourceIds = null
        )

        val problem = original.copy(
            activities = listOf(
                activity.copy(
                    resourceRequirements = listOf(requirement)
                )
            )
        )

        val result = validator.validate(problem)

        assertFalse(result.isValid)
        assertTrue(
            result.errors.any {
                it.code ==
                        ValidationErrorCode.INSUFFICIENT_CANDIDATE_RESOURCES &&
                        it.entityId == requirement.id
            }
        )
    }

    @Test
    fun `unrestricted requirement with enough resources is valid`() {
        val original = validProblem()
        val activity = original.activities.first()

        val requirement = activity.resourceRequirements.first().copy(
            candidateResourceIds = null
        )

        val problem = original.copy(
            activities = listOf(
                activity.copy(
                    resourceRequirements = listOf(requirement)
                )
            )
        )

        assertTrue(validator.validate(problem).isValid)
    }

    @Test
    fun `activity with explicitly empty allowed locations is invalid`() {
        val original = validProblem()

        val problem = original.copy(
            activities = listOf(
                original.activities.first().copy(
                    allowedLocationIds = emptySet()
                )
            )
        )

        val result = validator.validate(problem)

        assertFalse(result.isValid)
        assertTrue(
            result.errors.any {
                it.code == ValidationErrorCode.NO_POSSIBLE_LOCATION &&
                        it.entityId == "math-session-1" &&
                        it.field == "allowedLocationIds"
            }
        )
    }

    @Test
    fun `activity without location restrictions is valid without locations`() {
        val original = validProblem()

        val problem = original.copy(
            locations = emptyList(),
            activities = listOf(
                original.activities.first().copy(
                    allowedLocationIds = null
                )
            )
        )

        assertTrue(validator.validate(problem).isValid)
    }

    @Test
    fun `activity without resource requirements is valid`() {
        val original = validProblem()

        val problem = original.copy(
            resources = emptyList(),
            activities = listOf(
                original.activities.first().copy(
                    resourceRequirements = emptyList()
                )
            )
        )

        assertTrue(validator.validate(problem).isValid)
    }

    @Test
    fun `complete problem passes structural validation`() {
        assertTrue(
            validator.validateStructure(validProblem()).isValid
        )
    }

    @Test
    fun `planning without activities is structurally valid`() {
        val problem = validProblem().copy(
            activities = emptyList()
        )

        assertTrue(validator.validateStructure(problem).isValid)
        assertFalse(validator.validate(problem).isValid)
    }

    @Test
    fun `insufficient candidates do not prevent saving configuration`() {
        val original = validProblem()
        val activity = original.activities.first()

        val problem = original.copy(
            activities = listOf(
                activity.copy(
                    resourceRequirements = listOf(
                        activity.resourceRequirements.first().copy(
                            quantity = 2
                        )
                    )
                )
            )
        )

        assertTrue(validator.validateStructure(problem).isValid)

        assertTrue(
            validator.validate(problem).errors.any {
                it.code ==
                        ValidationErrorCode.INSUFFICIENT_CANDIDATE_RESOURCES
            }
        )
    }

    @Test
    fun `empty allowed time slots do not prevent saving configuration`() {
        val original = validProblem()

        val problem = original.copy(
            activities = listOf(
                original.activities.first().copy(
                    allowedTimeSlotIds = emptySet()
                )
            )
        )

        assertTrue(validator.validateStructure(problem).isValid)

        assertTrue(
            validator.validate(problem).errors.any {
                it.code == ValidationErrorCode.NO_POSSIBLE_TIME_SLOT
            }
        )
    }

    @Test
    fun `empty allowed locations do not prevent saving configuration`() {
        val original = validProblem()

        val problem = original.copy(
            activities = listOf(
                original.activities.first().copy(
                    allowedLocationIds = emptySet()
                )
            )
        )

        assertTrue(validator.validateStructure(problem).isValid)

        assertTrue(
            validator.validate(problem).errors.any {
                it.code == ValidationErrorCode.NO_POSSIBLE_LOCATION
            }
        )
    }

    @Test
    fun `unknown allowed time slot prevents saving configuration`() {
        val original = validProblem()

        val problem = original.copy(
            activities = listOf(
                original.activities.first().copy(
                    allowedTimeSlotIds = setOf("unknown-slot")
                )
            )
        )

        val result = validator.validateStructure(problem)

        assertFalse(result.isValid)
        assertTrue(
            result.errors.any {
                it.code == ValidationErrorCode.UNKNOWN_TIME_SLOT
            }
        )
    }

    @Test
    fun `duplicate identifiers prevent saving configuration`() {
        val original = validProblem()

        val problem = original.copy(
            resources = original.resources + original.resources.first()
        )

        val result = validator.validateStructure(problem)

        assertFalse(result.isValid)
        assertTrue(
            result.errors.any {
                it.code == ValidationErrorCode.DUPLICATE_ID
            }
        )
    }

    @Test
    fun `availability rejects unknown resource references`() {
        val problem = validProblem().copy(
            constraints = listOf(
                AvailabilityConstraint(
                    id = "availability-1",
                    name = "Availability",
                    weight = 1000.0,
                    availableTimeSlotIdsByResourceId = mapOf(
                        "unknown-resource" to setOf("slot-1")
                    )
                )
            )
        )

        val result = validator.validateStructure(problem)

        assertFalse(result.isValid)
        assertTrue(
            result.errors.any {
                it.code == ValidationErrorCode.UNKNOWN_RESOURCE &&
                        it.entityType == "Constraint" &&
                        it.entityId == "availability-1" &&
                        it.field == "availableTimeSlotIdsByResourceId"
            }
        )
    }

    @Test
    fun `availability rejects unknown time slot references`() {
        val problem = validProblem().copy(
            constraints = listOf(
                AvailabilityConstraint(
                    id = "availability-1",
                    name = "Availability",
                    weight = 1000.0,
                    availableTimeSlotIdsByResourceId = mapOf(
                        "teacher-1" to setOf("unknown-slot")
                    )
                )
            )
        )

        assertTrue(
            validator.validateStructure(problem).errors.any {
                it.code == ValidationErrorCode.UNKNOWN_TIME_SLOT &&
                        it.entityId == "availability-1"
            }
        )
    }

    @Test
    fun `empty resource availability is structurally valid`() {
        val problem = validProblem().copy(
            constraints = listOf(
                AvailabilityConstraint(
                    id = "availability-1",
                    name = "Availability",
                    weight = 1000.0,
                    availableTimeSlotIdsByResourceId = mapOf(
                        "teacher-1" to emptySet()
                    )
                )
            )
        )

        assertTrue(validator.validateStructure(problem).isValid)
        assertTrue(validator.validate(problem).isValid)
    }

    @Test
    fun `preferred time slot rejects unknown activity references`() {
        val problem = validProblem().copy(
            constraints = listOf(
                PreferredTimeSlotConstraint(
                    id = "preferred-1",
                    name = "Preferred time slot",
                    weight = 10.0,
                    preferredTimeSlotIdsByActivityId = mapOf(
                        "unknown-activity" to setOf("slot-1")
                    )
                )
            )
        )

        assertTrue(
            validator.validateStructure(problem).errors.any {
                it.code == ValidationErrorCode.UNKNOWN_ACTIVITY &&
                        it.entityId == "preferred-1" &&
                        it.field == "preferredTimeSlotIdsByActivityId"
            }
        )
    }

    @Test
    fun `preferred time slot rejects unknown time slot references`() {
        val problem = validProblem().copy(
            constraints = listOf(
                PreferredTimeSlotConstraint(
                    id = "preferred-1",
                    name = "Preferred time slot",
                    weight = 10.0,
                    preferredTimeSlotIdsByActivityId = mapOf(
                        "math-session-1" to setOf("unknown-slot")
                    )
                )
            )
        )

        assertTrue(
            validator.validateStructure(problem).errors.any {
                it.code == ValidationErrorCode.UNKNOWN_TIME_SLOT &&
                        it.entityId == "preferred-1"
            }
        )
    }

    @Test
    fun `balanced workload rejects unknown resource references`() {
        val problem = validProblem().copy(
            constraints = listOf(
                BalancedWorkloadConstraint(
                    id = "workload-1",
                    name = "Balanced workload",
                    weight = 10.0,
                    resourceIds = setOf(
                        "teacher-1",
                        "unknown-resource"
                    ),
                    allowedDifference = 1
                )
            )
        )

        assertTrue(
            validator.validateStructure(problem).errors.any {
                it.code == ValidationErrorCode.UNKNOWN_RESOURCE &&
                        it.entityId == "workload-1" &&
                        it.field == "resourceIds"
            }
        )
    }

    @Test
    fun `valid constraint references pass complete validation`() {
        val original = validProblem()

        val secondTeacher = original.resources.first().copy(
            id = "teacher-2",
            name = "Teacher 2"
        )

        val problem = original.copy(
            resources = original.resources + secondTeacher,
            constraints = listOf(
                AvailabilityConstraint(
                    id = "availability-1",
                    name = "Availability",
                    weight = 1000.0,
                    availableTimeSlotIdsByResourceId = mapOf(
                        "teacher-1" to setOf("slot-1")
                    )
                ),
                PreferredTimeSlotConstraint(
                    id = "preferred-1",
                    name = "Preferred time slot",
                    weight = 10.0,
                    preferredTimeSlotIdsByActivityId = mapOf(
                        "math-session-1" to setOf("slot-1")
                    )
                ),
                BalancedWorkloadConstraint(
                    id = "workload-1",
                    name = "Balanced workload",
                    weight = 10.0,
                    resourceIds = setOf("teacher-1", "teacher-2"),
                    allowedDifference = 1
                )
            )
        )

        assertTrue(validator.validateStructure(problem).isValid)
        assertTrue(validator.validate(problem).isValid)
    }

    @Test
    fun `complete validation also rejects invalid constraint references`() {
        val problem = validProblem().copy(
            constraints = listOf(
                PreferredTimeSlotConstraint(
                    id = "preferred-1",
                    name = "Preferred time slot",
                    weight = 10.0,
                    preferredTimeSlotIdsByActivityId = mapOf(
                        "unknown-activity" to setOf("slot-1")
                    )
                )
            )
        )

        val result = validator.validate(problem)

        assertFalse(result.isValid)
        assertTrue(
            result.errors.any {
                it.code == ValidationErrorCode.UNKNOWN_ACTIVITY
            }
        )
    }

    private fun validProblem(): PlanningProblem {
        val teacherType = ResourceType(
            id = "teacher",
            name = "Teacher"
        )

        val teacher = Resource(
            id = "teacher-1",
            name = "Teacher 1",
            typeId = teacherType.id
        )

        val timeSlot = TimeSlot(
            id = "slot-1",
            start = LocalDateTime.of(2026, 9, 21, 9, 0),
            end = LocalDateTime.of(2026, 9, 21, 10, 0),
            label = "Monday 09:00-10:00"
        )

        val location = Location(
            id = "room-1",
            name = "Room 1",
            type = "classroom",
            capacity = 30
        )

        val requirement = ResourceRequirement(
            id = "teacher-requirement",
            resourceTypeId = teacherType.id,
            quantity = 1,
            candidateResourceIds = setOf(teacher.id)
        )

        val activity = Activity(
            id = "math-session-1",
            name = "Mathematics 1A - Session 1",
            resourceRequirements = listOf(requirement),
            allowedTimeSlotIds = setOf(timeSlot.id),
            allowedLocationIds = setOf(location.id)
        )

        return PlanningProblem(
            id = "problem-1",
            name = "Valid Planning Problem",
            templateType = "academic",
            planningHorizon = PlanningHorizon(
                start = LocalDateTime.of(2026, 9, 21, 8, 0),
                end = LocalDateTime.of(2026, 9, 25, 18, 0)
            ),
            resourceTypes = listOf(teacherType),
            resources = listOf(teacher),
            activities = listOf(activity),
            timeSlots = listOf(timeSlot),
            locations = listOf(location)
        )
    }
}