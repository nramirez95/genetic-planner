package com.geneticplanner.application

import com.geneticplanner.application.model.PlanningConfiguration
import com.geneticplanner.domain.PlanningHorizon
import com.geneticplanner.domain.PlanningProblem
import com.geneticplanner.domain.constraint.hard.AvailabilityConstraint
import com.geneticplanner.domain.validation.ValidationErrorCode
import org.junit.jupiter.api.AfterEach
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertThrows
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.test.context.ActiveProfiles
import java.time.LocalDateTime

@SpringBootTest
@ActiveProfiles("test")
class PlanningValidationIntegrationTest {

    @Autowired
    private lateinit var planningService: PlanningService

    @AfterEach
    fun cleanUp() {
        planningService.delete(PLANNING_ID)
    }

    @Test
    fun `create rejects invalid structural references`() {
        val exception = assertThrows(
            InvalidPlanningProblemException::class.java
        ) {
            planningService.create(invalidProblem())
        }

        assertStructuralError(exception)

        assertFalse(
            planningService.findById(PLANNING_ID) != null
        )
    }

    @Test
    fun `create configuration rejects invalid structural references`() {
        val exception = assertThrows(
            InvalidPlanningProblemException::class.java
        ) {
            planningService.createConfiguration(
                PlanningConfiguration(
                    problem = invalidProblem(),
                    optimizationConfiguration = null
                )
            )
        }

        assertStructuralError(exception)

        assertFalse(
            planningService.findById(PLANNING_ID) != null
        )
    }

    @Test
    fun `invalid update preserves existing planning`() {
        planningService.create(validProblem())

        val exception = assertThrows(
            InvalidPlanningProblemException::class.java
        ) {
            planningService.update(
                PLANNING_ID,
                invalidProblem()
            )
        }

        assertStructuralError(exception)
        assertOriginalPlanningPreserved()
    }

    @Test
    fun `invalid configuration update preserves existing planning`() {
        planningService.createConfiguration(
            PlanningConfiguration(
                problem = validProblem(),
                optimizationConfiguration = null
            )
        )

        val exception = assertThrows(
            InvalidPlanningProblemException::class.java
        ) {
            planningService.updateConfiguration(
                PLANNING_ID,
                PlanningConfiguration(
                    problem = invalidProblem(),
                    optimizationConfiguration = null
                )
            )
        }

        assertStructuralError(exception)
        assertOriginalPlanningPreserved()
    }

    @Test
    fun `structurally valid incomplete planning can be persisted`() {
        planningService.create(validProblem())

        val stored = requireNotNull(
            planningService.findById(PLANNING_ID)
        )

        assertEquals(PLANNING_ID, stored.id)
        assertTrue(stored.activities.isEmpty())
    }

    private fun assertStructuralError(
        exception: InvalidPlanningProblemException
    ) {
        assertEquals(PLANNING_ID, exception.planningId)

        assertTrue(
            exception.validationResult.errors.any {
                it.code == ValidationErrorCode.UNKNOWN_RESOURCE &&
                        it.entityId == "availability-1"
            }
        )
    }

    private fun assertOriginalPlanningPreserved() {
        val stored = requireNotNull(
            planningService.findById(PLANNING_ID)
        )

        assertEquals("Original planning", stored.name)
        assertTrue(stored.constraints.isEmpty())
    }

    private fun validProblem(): PlanningProblem =
        PlanningProblem(
            id = PLANNING_ID,
            name = "Original planning",
            templateType = "ACADEMIC",
            planningHorizon = PlanningHorizon(
                start = LocalDateTime.of(2026, 9, 21, 8, 0),
                end = LocalDateTime.of(2026, 9, 25, 18, 0)
            ),
            resourceTypes = emptyList(),
            resources = emptyList(),
            activities = emptyList(),
            timeSlots = emptyList(),
            locations = emptyList(),
            constraints = emptyList()
        )

    private fun invalidProblem(): PlanningProblem =
        validProblem().copy(
            name = "Invalid planning",
            constraints = listOf(
                AvailabilityConstraint(
                    id = "availability-1",
                    name = "Availability",
                    weight = 1000.0,
                    availableTimeSlotIdsByResourceId = mapOf(
                        "unknown-resource" to emptySet()
                    )
                )
            )
        )

    companion object {
        private const val PLANNING_ID =
            "planning-validation-integration-test"
    }
}