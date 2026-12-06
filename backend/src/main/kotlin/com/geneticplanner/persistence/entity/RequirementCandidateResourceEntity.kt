package com.geneticplanner.persistence.entity

import jakarta.persistence.*
import java.io.Serializable
import java.util.UUID

@Embeddable
data class RequirementCandidateResourceId(

    @Column(
        name = "requirement_persistence_id",
        nullable = false
    )
    var requirementPersistenceId: UUID,

    @Column(
        name = "resource_persistence_id",
        nullable = false
    )
    var resourcePersistenceId: UUID

) : Serializable


@Entity
@Table(name = "requirement_candidate_resource")
class RequirementCandidateResourceEntity(

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @MapsId("requirementPersistenceId")
    @JoinColumn(
        name = "requirement_persistence_id",
        nullable = false
    )
    var requirement: ResourceRequirementEntity,

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @MapsId("resourcePersistenceId")
    @JoinColumn(
        name = "resource_persistence_id",
        nullable = false
    )
    var resource: ResourceEntity,

    @Column(
        name = "planning_problem_id",
        nullable = false,
        length = 255
    )
    var planningProblemId: String

) {

    @EmbeddedId
    var id: RequirementCandidateResourceId =
        RequirementCandidateResourceId(
            requirementPersistenceId = requirement.persistenceId,
            resourcePersistenceId = resource.persistenceId
        )
        protected set
}