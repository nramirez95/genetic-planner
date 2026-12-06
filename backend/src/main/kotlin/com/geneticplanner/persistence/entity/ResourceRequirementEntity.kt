package com.geneticplanner.persistence.entity

import jakarta.persistence.*
import java.util.UUID

@Entity
@Table(name = "resource_requirement")
class ResourceRequirementEntity(

    @Column(name = "id", nullable = false, length = 255)
    var id: String,

    @Column(
        name = "planning_problem_id",
        nullable = false,
        length = 255
    )
    var planningProblemId: String,

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
        name = "activity_persistence_id",
        nullable = false
    )
    var activity: ActivityEntity,

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
        name = "resource_type_persistence_id",
        nullable = false
    )
    var resourceType: ResourceTypeEntity,

    @Column(name = "position", nullable = false)
    var position: Int,

    @Column(name = "quantity", nullable = false)
    var quantity: Int = 1,

    @Column(
        name = "candidate_resources_restricted",
        nullable = false
    )
    var candidateResourcesRestricted: Boolean = false,

    @OneToMany(
        mappedBy = "requirement",
        cascade = [CascadeType.ALL],
        orphanRemoval = true,
        fetch = FetchType.LAZY
    )
    var candidateResourceLinks:
    MutableSet<RequirementCandidateResourceEntity> = mutableSetOf()

) {

    @Id
    @Column(
        name = "persistence_id",
        nullable = false,
        updatable = false
    )
    var persistenceId: UUID = UUID.randomUUID()
        protected set
}