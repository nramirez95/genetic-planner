package com.geneticplanner.persistence.entity

import jakarta.persistence.*
import java.time.LocalDateTime
import java.util.UUID

@Entity
@Table(name = "time_slot")
class TimeSlotEntity(

    @Column(name = "id", nullable = false, length = 255)
    var id: String,

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "planning_problem_id", nullable = false)
    var planningProblem: PlanningProblemEntity,

    @Column(name = "start_time", nullable = false)
    var start: LocalDateTime,

    @Column(name = "end_time", nullable = false)
    var end: LocalDateTime,

    @Column(name = "position", nullable = false)
    var position: Int,

    @Column(name = "label", length = 255)
    var label: String? = null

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