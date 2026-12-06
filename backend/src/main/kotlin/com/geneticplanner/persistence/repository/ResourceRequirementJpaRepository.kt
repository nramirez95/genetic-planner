package com.geneticplanner.persistence.repository

import com.geneticplanner.persistence.entity.ResourceRequirementEntity
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param
import java.util.UUID

interface ResourceRequirementJpaRepository :
    JpaRepository<ResourceRequirementEntity, UUID> {

    @Query("""
        SELECT rr
        FROM ResourceRequirementEntity rr
        JOIN rr.activity a
        WHERE rr.planningProblemId = :planningProblemId
        ORDER BY a.position ASC, rr.position ASC
    """)
    fun findAllByPlanningProblemId(
        @Param("planningProblemId") planningProblemId: String
    ): List<ResourceRequirementEntity>

    fun deleteAllByPlanningProblemId(
        planningProblemId: String
    )
}