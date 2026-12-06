package com.geneticplanner.persistence.repository

import com.geneticplanner.persistence.entity.TimeSlotEntity
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param
import java.util.UUID

interface TimeSlotJpaRepository :
    JpaRepository<TimeSlotEntity, UUID> {

    @Query("""
        SELECT ts
        FROM TimeSlotEntity ts
        WHERE ts.planningProblem.id = :planningProblemId
        ORDER BY ts.position ASC
    """)
    fun findAllByPlanningProblemId(
        @Param("planningProblemId") planningProblemId: String
    ): List<TimeSlotEntity>

    fun deleteAllByPlanningProblemId(
        planningProblemId: String
    )
}