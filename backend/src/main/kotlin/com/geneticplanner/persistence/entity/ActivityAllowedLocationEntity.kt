package com.geneticplanner.persistence.entity

import jakarta.persistence.*
import java.io.Serializable
import java.util.UUID

@Embeddable
data class ActivityAllowedLocationId(

    @Column(
        name = "activity_persistence_id",
        nullable = false
    )
    var activityPersistenceId: UUID,

    @Column(
        name = "location_persistence_id",
        nullable = false
    )
    var locationPersistenceId: UUID

) : Serializable


@Entity
@Table(name = "activity_allowed_location")
class ActivityAllowedLocationEntity(

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @MapsId("activityPersistenceId")
    @JoinColumn(
        name = "activity_persistence_id",
        nullable = false
    )
    var activity: ActivityEntity,

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @MapsId("locationPersistenceId")
    @JoinColumn(
        name = "location_persistence_id",
        nullable = false
    )
    var location: LocationEntity,

    @Column(
        name = "planning_problem_id",
        nullable = false,
        length = 255
    )
    var planningProblemId: String

) {

    @EmbeddedId
    var id: ActivityAllowedLocationId =
        ActivityAllowedLocationId(
            activityPersistenceId = activity.persistenceId,
            locationPersistenceId = location.persistenceId
        )
        protected set
}