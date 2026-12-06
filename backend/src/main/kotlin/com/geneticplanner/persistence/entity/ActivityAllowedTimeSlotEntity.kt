package com.geneticplanner.persistence.entity

import jakarta.persistence.*
import java.io.Serializable
import java.util.UUID

@Embeddable
data class ActivityAllowedTimeSlotId(

    @Column(
        name = "activity_persistence_id",
        nullable = false
    )
    var activityPersistenceId: UUID,

    @Column(
        name = "time_slot_persistence_id",
        nullable = false
    )
    var timeSlotPersistenceId: UUID

) : Serializable


@Entity
@Table(name = "activity_allowed_time_slot")
class ActivityAllowedTimeSlotEntity(

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @MapsId("activityPersistenceId")
    @JoinColumn(
        name = "activity_persistence_id",
        nullable = false
    )
    var activity: ActivityEntity,

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @MapsId("timeSlotPersistenceId")
    @JoinColumn(
        name = "time_slot_persistence_id",
        nullable = false
    )
    var timeSlot: TimeSlotEntity,

    @Column(
        name = "planning_problem_id",
        nullable = false,
        length = 255
    )
    var planningProblemId: String

) {

    @EmbeddedId
    var id: ActivityAllowedTimeSlotId =
        ActivityAllowedTimeSlotId(
            activityPersistenceId = activity.persistenceId,
            timeSlotPersistenceId = timeSlot.persistenceId
        )
        protected set
}