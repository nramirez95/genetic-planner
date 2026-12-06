package com.geneticplanner.persistence.repository

import com.geneticplanner.persistence.entity.ResourceEntity
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param
import java.util.UUID

interface ResourceJpaRepository :
    JpaRepository<ResourceEntity, UUID> {

    @Query("""
        SELECT r
        FROM ResourceEntity r
        WHERE r.planningProblem.id = :planningProblemId
        ORDER BY r.position ASC
    """)
    fun findAllByPlanningProblemId(
        @Param("planningProblemId") planningProblemId: String
    ): List<ResourceEntity>

    fun deleteAllByPlanningProblemId(
        planningProblemId: String
    )
}