package com.geneticplanner.persistence.repository

import com.geneticplanner.persistence.entity.OptimizationResultEntity
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param

interface OptimizationResultJpaRepository :
    JpaRepository<OptimizationResultEntity, String> {

    @Query(
        """
        SELECT result.planningProblemId
        FROM OptimizationResultEntity result
        WHERE result.planningProblemId IN :planningProblemIds
        """
    )
    fun findPlanningProblemIdsWithResults(
        @Param("planningProblemIds")
        planningProblemIds: Collection<String>
    ): List<String>
}