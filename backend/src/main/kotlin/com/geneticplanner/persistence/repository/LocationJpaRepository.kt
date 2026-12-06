package com.geneticplanner.persistence.repository

import com.geneticplanner.persistence.entity.LocationEntity
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param
import java.util.UUID

interface LocationJpaRepository :
    JpaRepository<LocationEntity, UUID> {

    @Query("""
        SELECT l
        FROM LocationEntity l
        WHERE l.planningProblem.id = :planningProblemId
        ORDER BY l.position ASC
    """)
    fun findAllByPlanningProblemId(
        @Param("planningProblemId") planningProblemId: String
    ): List<LocationEntity>

    fun deleteAllByPlanningProblemId(
        planningProblemId: String
    )
}