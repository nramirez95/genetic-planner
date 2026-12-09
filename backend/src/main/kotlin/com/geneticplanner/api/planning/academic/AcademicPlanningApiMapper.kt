package com.geneticplanner.api.planning.academic

import com.geneticplanner.api.planning.ConstraintApiMapper
import com.geneticplanner.api.planning.ConstraintRequest
import com.geneticplanner.api.planning.PlanningApiMapper
import com.geneticplanner.application.model.PlanningConfiguration
import com.geneticplanner.domain.PlanningProblem
import com.geneticplanner.domain.validation.requireConfiguration
import com.geneticplanner.domain.validation.requireConfigurationNotNull
import com.geneticplanner.template.academic.AcademicClassroom
import com.geneticplanner.template.academic.AcademicLesson
import com.geneticplanner.template.academic.AcademicSchedulingConfig
import com.geneticplanner.template.academic.AcademicSchedulingTemplate
import com.geneticplanner.template.academic.AcademicStudentGroup
import com.geneticplanner.template.academic.AcademicTeacher
import com.geneticplanner.template.academic.AcademicTeachingPeriod
import org.springframework.stereotype.Component

@Component
class AcademicPlanningApiMapper(
    private val academicSchedulingTemplate: AcademicSchedulingTemplate,
    private val planningApiMapper: PlanningApiMapper,
    private val constraintApiMapper: ConstraintApiMapper
) {

    fun toConfiguration(
        request: AcademicPlanningRequest
    ): PlanningConfiguration {

        val academicConfig = AcademicSchedulingConfig(
            id = request.id,
            name = request.name,

            horizonStart = requireConfigurationNotNull(request.horizonStart) {
                "Planning horizon start is required."
            },

            horizonEnd = requireConfigurationNotNull(request.horizonEnd) {
                "Planning horizon end is required."
            },

            teachers = request.teachers.map {
                AcademicTeacher(
                    id = it.id,
                    name = it.name
                )
            },

            studentGroups = request.studentGroups.map {
                AcademicStudentGroup(
                    id = it.id,
                    name = it.name,
                    size = it.size
                )
            },

            lessons = request.lessons.map {
                AcademicLesson(
                    id = it.id,
                    name = it.name,
                    teacherIds = it.teacherIds,
                    studentGroupIds = it.studentGroupIds,
                    allowedTeachingPeriodIds =
                        it.allowedTeachingPeriodIds,
                    allowedClassroomIds =
                        it.allowedClassroomIds,
                    requiredCapacity =
                        it.requiredCapacity
                )
            },

            classrooms = request.classrooms.map {
                AcademicClassroom(
                    id = it.id,
                    name = it.name,
                    capacity = it.capacity
                )
            },

            teachingPeriods = request.teachingPeriods.map {
                AcademicTeachingPeriod(
                    id = it.id,
                    start = requireConfigurationNotNull(it.start) {
                        "Teaching period '${it.id}' start is required."
                    },
                    end = requireConfigurationNotNull(it.end) {
                        "Teaching period '${it.id}' end is required."
                    },
                    label = it.label
                )
            }
        )

        validateAcademicDates(academicConfig)

        val defaultProblem = academicSchedulingTemplate
            .createPlanningProblem(academicConfig)

        val problem = applyConstraints(
            problem = defaultProblem,
            constraints = request.constraints
        )

        return PlanningConfiguration(
            problem = problem,
            optimizationConfiguration = planningApiMapper
                .toGeneticConfig(
                    request.optimizationConfiguration
                )
        )
    }

    private fun applyConstraints(
        problem: PlanningProblem,
        constraints: List<ConstraintRequest>?
    ): PlanningProblem {

        if (constraints == null) {
            return problem
        }

        validateConstraints(constraints)

        val configuredConstraints = constraints.map { request ->
            constraintApiMapper.toDomain(
                request = request,
                activities = problem.activities,
                resources = problem.resources,
                timeSlots = problem.timeSlots,
                locations = problem.locations
            )
        }

        return problem.copy(
            constraints = configuredConstraints
        )
    }

    private fun validateAcademicDates(
        config: AcademicSchedulingConfig
    ) {
        requireConfiguration(config.horizonStart < config.horizonEnd) {
            "Planning horizon start must be before end."
        }

        config.teachingPeriods.forEach { period ->
            requireConfiguration(period.start < period.end) {
                "Teaching period '${period.id}' start must be before end."
            }

            requireConfiguration(
                !period.start.isBefore(config.horizonStart) &&
                        !period.end.isAfter(config.horizonEnd)
            ) {
                "Teaching period '${period.id}' must be inside " +
                        "the planning horizon."
            }
        }
    }

    private fun validateConstraints(
        constraints: List<ConstraintRequest>
    ) {
        val ids = constraints.map { it.id }
        val keys = constraints.map { it.key }

        requireConfiguration(ids.size == ids.toSet().size) {
            "Academic configuration contains duplicate constraint IDs."
        }

        requireConfiguration(keys.size == keys.toSet().size) {
            "Academic configuration contains duplicate constraint types."
        }
    }
}