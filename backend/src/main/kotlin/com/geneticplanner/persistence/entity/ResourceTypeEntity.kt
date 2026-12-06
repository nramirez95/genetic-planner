package com.geneticplanner.persistence.entity

import jakarta.persistence.*
import java.util.UUID

@Entity
@Table(name = "resource_type")
class ResourceTypeEntity(

    @Column(name = "id", nullable = false, length = 255)
    var id: String,

    @Column(name = "name", nullable = false, length = 255)
    var name: String,

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "planning_problem_id", nullable = false)
    var planningProblem: PlanningProblemEntity,

    @Column(name = "position", nullable = false)
    var position: Int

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