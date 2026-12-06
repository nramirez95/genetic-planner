package com.geneticplanner.persistence.repository

import com.geneticplanner.persistence.entity.PlanningConstraintEntity
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param
import java.util.UUID

interface PlanningConstraintJpaRepository :
    JpaRepository<PlanningConstraintEntity, UUID> {

    @Query("""
        SELECT pc
        FROM PlanningConstraintEntity pc
        WHERE pc.planningProblem.id = :planningProblemId
        ORDER BY pc.position ASC
    """)
    fun findAllByPlanningProblemId(
        @Param("planningProblemId") planningProblemId: String
    ): List<PlanningConstraintEntity>

    fun deleteAllByPlanningProblemId(
        planningProblemId: String
    )
}