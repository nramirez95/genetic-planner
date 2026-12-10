package com.geneticplanner.dataset

import com.geneticplanner.domain.candidate.AssignmentCandidateGenerator
import com.geneticplanner.domain.constraint.hard.AvailabilityConstraint
import com.geneticplanner.domain.constraint.soft.PreferredTimeSlotConstraint
import com.geneticplanner.domain.evaluation.ConstraintEvaluator
import com.geneticplanner.domain.validation.ProblemValidator
import org.junit.jupiter.api.Assertions.*
import org.junit.jupiter.api.Test

class AcademicExperimentDatasetTest {

    private val validator = ProblemValidator()

    private val candidateGenerator =
        AssignmentCandidateGenerator()

    @Test
    fun `academic datasets have expected dimensions`() {

        AcademicExperimentDataset.Scenario.entries.forEach { scenario ->

            val instance =
                AcademicExperimentDataset.create(scenario)

            val problem = instance.problem

            assertEquals(
                scenario.activityCount,
                problem.activities.size
            )

            assertEquals(
                scenario.teacherCount + scenario.groupCount,
                problem.resources.size
            )

            assertEquals(
                scenario.classroomCount,
                problem.locations.size
            )

            assertEquals(
                scenario.periodsPerDay * 5,
                problem.timeSlots.size
            )

            assertEquals(
                6,
                problem.constraints.size
            )
        }
    }

    @Test
    fun `academic datasets pass planning validation`() {

        AcademicExperimentDataset.Scenario.entries.forEach { scenario ->

            val problem =
                AcademicExperimentDataset.create(scenario).problem

            val validation = validator.validate(problem)

            assertTrue(
                validation.isValid,
                "${scenario.name}: ${validation.errors}"
            )
        }
    }

    @Test
    fun `every activity has assignment candidates`() {

        AcademicExperimentDataset.Scenario.entries.forEach { scenario ->

            val problem =
                AcademicExperimentDataset.create(scenario).problem

            val candidates =
                candidateGenerator.generate(problem)

            assertFalse(
                candidates.hasMissingOptions,
                "${scenario.name}: " +
                        candidates.activitiesWithoutOptions
            )
        }
    }

    @Test
    fun `reference schedules satisfy all hard constraints`() {

        AcademicExperimentDataset.Scenario.entries.forEach { scenario ->

            val instance =
                AcademicExperimentDataset.create(scenario)

            val evaluation = ConstraintEvaluator(
                instance.problem.constraints
            ).evaluate(instance.witness)

            assertTrue(
                evaluation.feasible,
                "${scenario.name}: ${evaluation.constraintResults}"
            )

            assertEquals(
                0.0,
                evaluation.hardPenalty
            )
        }
    }

    @Test
    fun `reference schedules assign every activity exactly once`() {

        AcademicExperimentDataset.Scenario.entries.forEach { scenario ->

            val instance =
                AcademicExperimentDataset.create(scenario)

            val expectedActivityIds =
                instance.problem.activities.map { it.id }

            val assignedActivityIds =
                instance.witness.assignments.map { it.activityId }

            assertEquals(
                expectedActivityIds.sorted(),
                assignedActivityIds.sorted()
            )
        }
    }

    @Test
    fun `reference assignments belong to generated candidate space`() {

        AcademicExperimentDataset.Scenario.entries.forEach { scenario ->

            val instance =
                AcademicExperimentDataset.create(scenario)

            val candidates = candidateGenerator
                .generate(instance.problem)
                .candidatesByActivity
                .associateBy { it.activityId }

            instance.witness.assignments.forEach { assignment ->

                val options =
                    candidates.getValue(assignment.activityId).options

                assertTrue(
                    options.any { option ->
                        option.timeSlotId == assignment.timeSlotId &&
                                option.locationId == assignment.locationId &&
                                option.resourceAssignments ==
                                assignment.resourceAssignments
                    },
                    "Witness assignment is not a valid candidate: $assignment"
                )
            }
        }
    }

    @Test
    fun `reference schedules have no resource or classroom conflicts`() {

        AcademicExperimentDataset.Scenario.entries.forEach { scenario ->

            val instance =
                AcademicExperimentDataset.create(scenario)

            val assignments = instance.witness.assignments

            val slots = instance.problem.timeSlots
                .associateBy { it.id }

            val locations = instance.problem.locations
                .associateBy { it.id }

            val activities = instance.problem.activities
                .associateBy { it.id }

            val availability = instance.problem.constraints
                .filterIsInstance<AvailabilityConstraint>()
                .single()
                .availableTimeSlotIdsByResourceId

            assignments.forEach { assignment ->

                val activity =
                    activities.getValue(assignment.activityId)

                val location =
                    locations.getValue(requireNotNull(assignment.locationId))

                assertTrue(
                    requireNotNull(location.capacity) >=
                            requireNotNull(activity.requiredLocationCapacity)
                )

                assignment.resourceAssignments.values
                    .flatten()
                    .forEach { resourceId ->
                        assertTrue(
                            assignment.timeSlotId in
                                    availability.getValue(resourceId)
                        )
                    }
            }

            assignments.forEachIndexed { index, first ->

                val firstSlot = slots.getValue(first.timeSlotId)

                assignments.drop(index + 1).forEach { second ->

                    val secondSlot =
                        slots.getValue(second.timeSlotId)

                    val overlaps =
                        firstSlot.start < secondSlot.end &&
                                secondSlot.start < firstSlot.end

                    if (overlaps) {

                        val firstResources =
                            first.resourceAssignments.values
                                .flatten()
                                .toSet()

                        val secondResources =
                            second.resourceAssignments.values
                                .flatten()
                                .toSet()

                        assertTrue(
                            firstResources
                                .intersect(secondResources)
                                .isEmpty()
                        )

                        assertNotEquals(
                            first.locationId,
                            second.locationId
                        )
                    }
                }
            }
        }
    }

    @Test
    fun `high constraints dataset preserves medium dataset entities`() {

        val medium = AcademicExperimentDataset.create(
            AcademicExperimentDataset.Scenario.MEDIUM
        )

        val high = AcademicExperimentDataset.create(
            AcademicExperimentDataset.Scenario.HIGH_CONSTRAINTS
        )

        assertEquals(
            medium.problem.activities,
            high.problem.activities
        )

        assertEquals(
            medium.problem.resources,
            high.problem.resources
        )

        assertEquals(
            medium.problem.locations,
            high.problem.locations
        )

        assertEquals(
            medium.problem.timeSlots,
            high.problem.timeSlots
        )

        assertEquals(
            medium.witness.assignments,
            high.witness.assignments
        )

        assertEquals(
            medium.problem.constraints.map { it.id to it.weight },
            high.problem.constraints.map { it.id to it.weight }
        )
    }

    @Test
    fun `high constraints dataset has stricter availability and preferences`() {

        val medium = AcademicExperimentDataset.create(
            AcademicExperimentDataset.Scenario.MEDIUM
        ).problem

        val high = AcademicExperimentDataset.create(
            AcademicExperimentDataset.Scenario.HIGH_CONSTRAINTS
        ).problem

        val mediumAvailability = medium.constraints
            .filterIsInstance<AvailabilityConstraint>()
            .single()
            .availableTimeSlotIdsByResourceId

        val highAvailability = high.constraints
            .filterIsInstance<AvailabilityConstraint>()
            .single()
            .availableTimeSlotIdsByResourceId

        mediumAvailability.forEach { (resourceId, periods) ->

            assertTrue(
                periods.containsAll(
                    highAvailability.getValue(resourceId)
                )
            )
        }

        assertTrue(
            highAvailability.values.sumOf { it.size } <
                    mediumAvailability.values.sumOf { it.size }
        )

        val mediumPreferences = medium.constraints
            .filterIsInstance<PreferredTimeSlotConstraint>()
            .single()
            .preferredTimeSlotIdsByActivityId

        val highPreferences = high.constraints
            .filterIsInstance<PreferredTimeSlotConstraint>()
            .single()
            .preferredTimeSlotIdsByActivityId

        mediumPreferences.forEach { (activityId, periods) ->

            val restrictedPeriods =
                highPreferences.getValue(activityId)

            assertTrue(
                periods.containsAll(restrictedPeriods)
            )

            assertTrue(
                restrictedPeriods.size < periods.size
            )
        }
    }

    @Test
    fun `dataset construction is reproducible`() {

        AcademicExperimentDataset.Scenario.entries.forEach { scenario ->

            val first =
                AcademicExperimentDataset.create(scenario)

            val second =
                AcademicExperimentDataset.create(scenario)

            assertEquals(
                first.problem.activities,
                second.problem.activities
            )

            assertEquals(
                first.witness,
                second.witness
            )

            assertEquals(
                first.problem.constraints
                    .filterIsInstance<AvailabilityConstraint>()
                    .single()
                    .availableTimeSlotIdsByResourceId,

                second.problem.constraints
                    .filterIsInstance<AvailabilityConstraint>()
                    .single()
                    .availableTimeSlotIdsByResourceId
            )

            assertEquals(
                first.problem.constraints
                    .filterIsInstance<PreferredTimeSlotConstraint>()
                    .single()
                    .preferredTimeSlotIdsByActivityId,

                second.problem.constraints
                    .filterIsInstance<PreferredTimeSlotConstraint>()
                    .single()
                    .preferredTimeSlotIdsByActivityId
            )
        }
    }
}