package com.geneticplanner.persistence.repository

import com.geneticplanner.persistence.entity.ResourceTypeEntity
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param
import java.util.UUID

interface ResourceTypeJpaRepository :
    JpaRepository<ResourceTypeEntity, UUID> {

    @Query("""
        SELECT rt
        FROM ResourceTypeEntity rt
        WHERE rt.planningProblem.id = :planningProblemId
        ORDER BY rt.position ASC
    """)
    fun findAllByPlanningProblemId(
        @Param("planningProblemId") planningProblemId: String
    ): List<ResourceTypeEntity>

    fun deleteAllByPlanningProblemId(
        planningProblemId: String
    )
}