package com.geneticplanner.persistence.entity

import jakarta.persistence.*
import org.hibernate.annotations.JdbcTypeCode
import org.hibernate.type.SqlTypes
import java.util.UUID

@Entity
@Table(name = "resource")
class ResourceEntity(

    @Column(name = "id", nullable = false, length = 255)
    var id: String,

    @Column(name = "name", nullable = false, length = 255)
    var name: String,

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "planning_problem_id", nullable = false)
    var planningProblem: PlanningProblemEntity,

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "type_persistence_id", nullable = false)
    var type: ResourceTypeEntity,

    @Column(name = "position", nullable = false)
    var position: Int,

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(
        name = "attributes",
        nullable = false,
        columnDefinition = "jsonb"
    )
    var attributes: Map<String, String> = emptyMap()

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