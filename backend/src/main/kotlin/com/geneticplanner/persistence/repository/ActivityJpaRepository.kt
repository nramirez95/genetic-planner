package com.geneticplanner.persistence.repository

import com.geneticplanner.persistence.entity.ActivityEntity
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param
import java.util.UUID

interface ActivityJpaRepository :
    JpaRepository<ActivityEntity, UUID> {

    @Query("""
        SELECT a
        FROM ActivityEntity a
        WHERE a.planningProblem.id = :planningProblemId
        ORDER BY a.position ASC
    """)
    fun findAllByPlanningProblemId(
        @Param("planningProblemId") planningProblemId: String
    ): List<ActivityEntity>

    fun deleteAllByPlanningProblemId(
        planningProblemId: String
    )
}