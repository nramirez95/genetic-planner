package com.geneticplanner.api.planning.academic

import com.geneticplanner.api.planning.PlanningApiMapper
import com.geneticplanner.api.planning.PlanningResponse
import com.geneticplanner.application.PlanningService
import com.geneticplanner.domain.validation.requireConfiguration
import jakarta.validation.Valid
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController
import java.net.URI
import org.springframework.http.HttpStatus
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.server.ResponseStatusException

@RestController
@RequestMapping("/api/plannings/from-template/academic")
class AcademicPlanningController(
    private val planningService: PlanningService,
    private val academicMapper: AcademicPlanningApiMapper,
    private val planningApiMapper: PlanningApiMapper
) {

    @PostMapping
    fun create(
        @Valid @RequestBody request: AcademicPlanningRequest
    ): ResponseEntity<PlanningResponse> {

        val configuration =
            academicMapper.toConfiguration(request)

        val created =
            planningService.createConfiguration(configuration)

        val response =
            planningApiMapper.toResponse(
                configuration = created,
                hasResult = false
            )

        return ResponseEntity
            .created(
                URI.create(
                    "/api/plannings/${created.problem.id}"
                )
            )
            .body(response)
    }

    @PutMapping("/{id}")
    fun update(
        @PathVariable id: String,
        @Valid @RequestBody request: AcademicPlanningRequest
    ): ResponseEntity<PlanningResponse> {

        requireConfiguration(id == request.id) {
            "Planning ID in path and body must match."
        }

        val configuration =
            academicMapper.toConfiguration(request)

        val updated =
            planningService.updateConfiguration(
                id = id,
                configuration = configuration
            ) ?: throw ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Planning '$id' not found."
            )

        return ResponseEntity.ok(
            planningApiMapper.toResponse(
                configuration = updated,
                hasResult = false
            )
        )
    }
}