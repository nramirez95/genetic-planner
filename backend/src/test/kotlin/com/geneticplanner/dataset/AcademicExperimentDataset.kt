package com.geneticplanner.dataset

import com.geneticplanner.domain.Assignment
import com.geneticplanner.domain.PlanningProblem
import com.geneticplanner.domain.Schedule
import com.geneticplanner.domain.constraint.hard.AvailabilityConstraint
import com.geneticplanner.domain.constraint.soft.MaxConsecutiveConstraint
import com.geneticplanner.domain.constraint.soft.PreferredTimeSlotConstraint
import com.geneticplanner.template.academic.*
import java.time.LocalDateTime
import kotlin.random.Random

object AcademicExperimentDataset {

    const val CONSTRUCTION_SEED = 2026

    enum class Scenario(
        val datasetId: String,
        val activityCount: Int,
        val teacherCount: Int,
        val groupCount: Int,
        val classroomCount: Int,
        val periodsPerDay: Int,
        val highConstraints: Boolean
    ) {
        MEDIUM(
            "D2", 30, 8, 4, 5, 5, false
        ),
        LARGE(
            "D3", 60, 15, 8, 8, 8, false
        ),
        HIGH_CONSTRAINTS(
            "D4", 30, 8, 4, 5, 5, true
        )
    }

    data class Instance(
        val datasetId: String,
        val problem: PlanningProblem,
        val witness: Schedule
    )

    fun create(scenario: Scenario): Instance {

        val random = Random(CONSTRUCTION_SEED)

        val start = LocalDateTime.of(
            2026, 1, 12, 8, 0
        )

        val teachers = List(scenario.teacherCount) { index ->
            AcademicTeacher(
                id = "teacher-${index + 1}",
                name = "Teacher ${index + 1}"
            )
        }

        val groups = List(scenario.groupCount) { index ->
            AcademicStudentGroup(
                id = "group-${index + 1}",
                name = "Group ${index + 1}",
                size = 20 + (index % 4) * 5
            )
        }

        val classrooms = List(scenario.classroomCount) { index ->
            AcademicClassroom(
                id = "room-${index + 1}",
                name = "Classroom ${index + 1}",
                capacity = 25 + (index % 4) * 10
            )
        }

        val periods = (0 until 5).flatMap { day ->
            (0 until scenario.periodsPerDay).map { period ->

                val periodStart = start
                    .plusDays(day.toLong())
                    .plusHours(period.toLong())

                AcademicTeachingPeriod(
                    id = "day-${day + 1}-period-${period + 1}",
                    start = periodStart,
                    end = periodStart.plusHours(1),
                    label = "Day ${day + 1}, period ${period + 1}"
                )
            }
        }

        val occupiedTeachers =
            mutableSetOf<Pair<String, String>>()

        val occupiedGroups =
            mutableSetOf<Pair<String, String>>()

        val occupiedRooms =
            mutableSetOf<Pair<String, String>>()

        val lessons = mutableListOf<AcademicLesson>()

        val witnessAssignments = mutableListOf<Assignment>()

        /*
         * Construct a feasible reference schedule before
         * generating availability and preference constraints.
         */
        repeat(scenario.activityCount) { index ->

            val lessonId = "lesson-${index + 1}"

            val group = groups[index % groups.size]

            val teacher = teachers[index % teachers.size]

            val eligibleRooms = classrooms.filter {
                it.capacity!! >= group.size!!
            }

            val possibleAssignments = periods.flatMap { period ->

                eligibleRooms.mapNotNull { room ->

                    val teacherKey = teacher.id to period.id
                    val groupKey = group.id to period.id
                    val roomKey = room.id to period.id

                    if (
                        teacherKey in occupiedTeachers ||
                        groupKey in occupiedGroups ||
                        roomKey in occupiedRooms
                    ) {
                        null
                    } else {
                        period to room
                    }
                }
            }

            check(possibleAssignments.isNotEmpty()) {
                "Unable to construct witness for $lessonId"
            }

            val (period, room) =
                possibleAssignments.random(random)

            occupiedTeachers += teacher.id to period.id
            occupiedGroups += group.id to period.id
            occupiedRooms += room.id to period.id

            lessons += AcademicLesson(
                id = lessonId,
                name = "Lesson ${index + 1}",
                teacherIds = setOf(teacher.id),
                studentGroupIds = setOf(group.id)
            )

            witnessAssignments += Assignment(
                activityId = lessonId,
                timeSlotId = period.id,
                resourceAssignments = mapOf(
                    "$lessonId-teacher-${teacher.id}" to
                            listOf(teacher.id),

                    "$lessonId-student-group-${group.id}" to
                            listOf(group.id)
                ),
                locationId = room.id
            )
        }

        val config = AcademicSchedulingConfig(
            id = "experiment-${scenario.datasetId.lowercase()}",
            name = scenario.name,
            horizonStart = periods.first().start,
            horizonEnd = periods.last().end,
            teachers = teachers,
            studentGroups = groups,
            lessons = lessons,
            classrooms = classrooms,
            teachingPeriods = periods
        )

        val baseProblem = AcademicSchedulingTemplate()
            .createPlanningProblem(config)

        val witness = Schedule(
            planningProblemId = baseProblem.id,
            assignments = witnessAssignments
        )

        val allPeriodIds = periods.map { it.id }

        /*
         * Every resource remains available during its
         * witness assignments.
         *
         * Additional available periods are selected using
         * deterministic rankings. The high-constraints
         * scenario uses a subset of the medium scenario.
         */
        val availabilityRatio =
            if (scenario.highConstraints) 0.40 else 0.80

        val availability = baseProblem.resources.associate { resource ->

            val mandatoryPeriods = witnessAssignments
                .filter { assignment ->
                    resource.id in assignment
                        .resourceAssignments
                        .values
                        .flatten()
                }
                .map { it.timeSlotId }
                .toSet()

            val rankedPeriods = allPeriodIds
                .filterNot { it in mandatoryPeriods }
                .shuffled(random)

            val targetCount =
                (allPeriodIds.size * availabilityRatio).toInt()

            val additionalCount =
                (targetCount - mandatoryPeriods.size)
                    .coerceAtLeast(0)

            resource.id to (
                    mandatoryPeriods +
                            rankedPeriods.take(additionalCount)
                    )
        }

        /*
         * Preferences are generated independently from
         * the witness. A feasible witness does not imply
         * a zero-penalty solution.
         */
        val preferredPeriodCount =
            if (scenario.highConstraints) 2 else 5

        val preferences = lessons.associate { lesson ->
            lesson.id to allPeriodIds
                .shuffled(random)
                .take(preferredPeriodCount)
                .toSet()
        }

        val problem = baseProblem.copy(
            constraints = baseProblem.constraints + listOf(
                AvailabilityConstraint(
                    id = "academic-availability",
                    name = "Resource availability",
                    weight = 1000.0,
                    availableTimeSlotIdsByResourceId = availability
                ),
                PreferredTimeSlotConstraint(
                    id = "academic-preferred-time",
                    name = "Preferred teaching periods",
                    weight = 10.0,
                    preferredTimeSlotIdsByActivityId = preferences
                ),
                MaxConsecutiveConstraint(
                    id = "academic-max-consecutive",
                    name = "Maximum consecutive lessons",
                    weight = 5.0,
                    maxConsecutive = 3,
                    timeSlots = baseProblem.timeSlots
                )
            )
        )

        return Instance(
            datasetId = scenario.datasetId,
            problem = problem,
            witness = witness
        )
    }
}