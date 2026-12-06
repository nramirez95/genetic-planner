package com.geneticplanner.persistence.mapper

import com.geneticplanner.domain.*
import com.geneticplanner.persistence.entity.*
import org.springframework.stereotype.Component

@Component
class PlanningProblemPersistenceMapper(
    private val constraintMapper: ConstraintPersistenceMapper
) {

    fun toPersistence(
        problem: PlanningProblem
    ): PlanningProblemPersistenceData {

        val problemEntity = PlanningProblemEntity(
            id = problem.id,
            name = problem.name,
            templateType = problem.templateType,
            planningHorizonStart = problem.planningHorizon.start,
            planningHorizonEnd = problem.planningHorizon.end
        )

        val resourceTypeEntities =
            problem.resourceTypes.mapIndexed { index, resourceType ->
                ResourceTypeEntity(
                    id = resourceType.id,
                    name = resourceType.name,
                    planningProblem = problemEntity,
                    position = index
                )
            }

        val resourceTypesById =
            resourceTypeEntities.associateBy { it.id }

        val resourceEntities =
            problem.resources.mapIndexed { index, resource ->
                ResourceEntity(
                    id = resource.id,
                    name = resource.name,
                    planningProblem = problemEntity,
                    type = requireNotNull(
                        resourceTypesById[resource.typeId]
                    ) {
                        "Resource '${resource.id}' references unknown resource type '${resource.typeId}'"
                    },
                    position = index,
                    attributes = resource.attributes
                )
            }

        val resourcesById =
            resourceEntities.associateBy { it.id }

        val timeSlotEntities =
            problem.timeSlots.mapIndexed { index, timeSlot ->
                TimeSlotEntity(
                    id = timeSlot.id,
                    planningProblem = problemEntity,
                    start = timeSlot.start,
                    end = timeSlot.end,
                    position = index,
                    label = timeSlot.label
                )
            }

        val timeSlotsById =
            timeSlotEntities.associateBy { it.id }

        val locationEntities =
            problem.locations.mapIndexed { index, location ->
                LocationEntity(
                    id = location.id,
                    planningProblem = problemEntity,
                    name = location.name,
                    position = index,
                    type = location.type,
                    capacity = location.capacity,
                    attributes = location.attributes
                )
            }

        val locationsById =
            locationEntities.associateBy { it.id }

        val activityEntities =
            problem.activities.mapIndexed { index, activity ->

                val activityEntity = ActivityEntity(
                    id = activity.id,
                    planningProblem = problemEntity,
                    name = activity.name,
                    position = index,
                    type = activity.type,

                    timeSlotsRestricted =
                        activity.allowedTimeSlotIds != null,

                    locationsRestricted =
                        activity.allowedLocationIds != null,

                    requiredLocationCapacity =
                        activity.requiredLocationCapacity,

                    attributes = activity.attributes
                )

                activity.allowedTimeSlotIds?.forEach { timeSlotId ->

                    val timeSlotEntity = requireNotNull(
                        timeSlotsById[timeSlotId]
                    ) {
                        "Activity '${activity.id}' references unknown time slot '$timeSlotId'"
                    }

                    activityEntity.allowedTimeSlotLinks.add(
                        ActivityAllowedTimeSlotEntity(
                            activity = activityEntity,
                            timeSlot = timeSlotEntity,
                            planningProblemId = problemEntity.id
                        )
                    )
                }

                activity.allowedLocationIds?.forEach { locationId ->

                    val locationEntity = requireNotNull(
                        locationsById[locationId]
                    ) {
                        "Activity '${activity.id}' references unknown location '$locationId'"
                    }

                    activityEntity.allowedLocationLinks.add(
                        ActivityAllowedLocationEntity(
                            activity = activityEntity,
                            location = locationEntity,
                            planningProblemId = problemEntity.id
                        )
                    )
                }

                activityEntity
            }

        val activitiesById =
            activityEntities.associateBy { it.id }

        val requirementEntities =
            problem.activities.flatMap { activity ->

                val activityEntity = requireNotNull(
                    activitiesById[activity.id]
                )

                activity.resourceRequirements.mapIndexed {
                        index, requirement ->

                    val requirementEntity =
                        ResourceRequirementEntity(
                            id = requirement.id,
                            planningProblemId = problemEntity.id,
                            activity = activityEntity,

                            resourceType = requireNotNull(
                                resourceTypesById[
                                    requirement.resourceTypeId
                                ]
                            ) {
                                "Requirement '${requirement.id}' references unknown resource type '${requirement.resourceTypeId}'"
                            },

                            position = index,
                            quantity = requirement.quantity,

                            candidateResourcesRestricted =
                                requirement.candidateResourceIds != null
                        )

                    requirement.candidateResourceIds
                        ?.forEach { resourceId ->

                            val resourceEntity = requireNotNull(
                                resourcesById[resourceId]
                            ) {
                                "Requirement '${requirement.id}' references unknown resource '$resourceId'"
                            }

                            requirementEntity.candidateResourceLinks.add(
                                RequirementCandidateResourceEntity(
                                    requirement = requirementEntity,
                                    resource = resourceEntity,
                                    planningProblemId = problemEntity.id
                                )
                            )
                        }

                    requirementEntity
                }
            }

        val constraintEntities =
            problem.constraints.mapIndexed { index, constraint ->
                constraintMapper.toPersistence(
                    constraint = constraint,
                    planningProblem = problemEntity,
                    position = index
                )
            }

        return PlanningProblemPersistenceData(
            problem = problemEntity,
            resourceTypes = resourceTypeEntities,
            resources = resourceEntities,
            timeSlots = timeSlotEntities,
            locations = locationEntities,
            activities = activityEntities,
            requirements = requirementEntities,
            constraints = constraintEntities
        )
    }

    fun toDomain(
        problem: PlanningProblemEntity,
        resourceTypes: List<ResourceTypeEntity>,
        resources: List<ResourceEntity>,
        timeSlots: List<TimeSlotEntity>,
        locations: List<LocationEntity>,
        activities: List<ActivityEntity>,
        requirements: List<ResourceRequirementEntity>,
        constraints: List<PlanningConstraintEntity>
    ): PlanningProblem {

        val requirementsByActivityId =
            requirements.groupBy { it.activity.id }

        val domainResourceTypes = resourceTypes.map {
            ResourceType(
                id = it.id,
                name = it.name
            )
        }

        val domainResources = resources.map {
            Resource(
                id = it.id,
                name = it.name,
                typeId = it.type.id,
                attributes = it.attributes
            )
        }

        val domainTimeSlots = timeSlots.map {
            TimeSlot(
                id = it.id,
                start = it.start,
                end = it.end,
                label = it.label
            )
        }

        val domainLocations = locations.map {
            Location(
                id = it.id,
                name = it.name,
                type = it.type,
                capacity = it.capacity,
                attributes = it.attributes
            )
        }

        val domainActivities = activities.map { activity ->
            Activity(
                id = activity.id,
                name = activity.name,
                type = activity.type,

                resourceRequirements =
                    requirementsByActivityId[activity.id]
                        .orEmpty()
                        .map { requirement ->
                            ResourceRequirement(
                                id = requirement.id,
                                resourceTypeId =
                                    requirement.resourceType.id,

                                quantity = requirement.quantity,

                                candidateResourceIds =
                                    if (
                                        requirement
                                            .candidateResourcesRestricted
                                    ) {
                                        requirement.candidateResourceLinks
                                            .map { it.resource.id }
                                            .toSet()
                                    } else {
                                        null
                                    }
                            )
                        },

                allowedTimeSlotIds =
                    if (activity.timeSlotsRestricted) {
                        activity.allowedTimeSlotLinks
                            .map { it.timeSlot.id }
                            .toSet()
                    } else {
                        null
                    },

                allowedLocationIds =
                    if (activity.locationsRestricted) {
                        activity.allowedLocationLinks
                            .map { it.location.id }
                            .toSet()
                    } else {
                        null
                    },

                requiredLocationCapacity =
                    activity.requiredLocationCapacity,

                attributes = activity.attributes
            )
        }

        val domainConstraints = constraints.map { constraint ->
            constraintMapper.toDomain(
                entity = constraint,
                activities = domainActivities,
                resources = domainResources,
                timeSlots = domainTimeSlots,
                locations = domainLocations
            )
        }

        return PlanningProblem(
            id = problem.id,
            name = problem.name,
            templateType = problem.templateType,

            planningHorizon = PlanningHorizon(
                start = problem.planningHorizonStart,
                end = problem.planningHorizonEnd
            ),

            resourceTypes = domainResourceTypes,
            resources = domainResources,
            activities = domainActivities,
            timeSlots = domainTimeSlots,
            locations = domainLocations,
            constraints = domainConstraints
        )
    }
}