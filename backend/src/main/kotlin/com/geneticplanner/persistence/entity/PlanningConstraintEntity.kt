package com.geneticplanner.persistence.entity

import jakarta.persistence.*
import org.hibernate.annotations.JdbcTypeCode
import org.hibernate.type.SqlTypes
import java.util.UUID

@Entity
@Table(name = "planning_constraint")
class PlanningConstraintEntity(

    @Column(name = "id", nullable = false, length = 255)
    var id: String,

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "planning_problem_id", nullable = false)
    var planningProblem: PlanningProblemEntity,

    @Column(
        name = "constraint_key",
        nullable = false,
        length = 100
    )
    var constraintKey: String,

    @Enumerated(EnumType.STRING)
    @Column(
        name = "constraint_type",
        nullable = false,
        length = 20
    )
    var constraintType: PersistenceConstraintType,

    @Column(name = "name", nullable = false, length = 255)
    var name: String,

    @Column(name = "weight", nullable = false)
    var weight: Double,

    @Column(name = "position", nullable = false)
    var position: Int,

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(
        name = "configuration",
        nullable = false,
        columnDefinition = "jsonb"
    )
    var configuration: Map<String, Any?> = emptyMap()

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

enum class PersistenceConstraintType {
    HARD,
    SOFT
}