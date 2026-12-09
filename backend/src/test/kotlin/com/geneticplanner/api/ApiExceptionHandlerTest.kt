package com.geneticplanner.api

import com.geneticplanner.application.PlanningOperation
import com.geneticplanner.application.PlanningOperationConflictException
import com.geneticplanner.application.ScheduleGenerationException
import com.geneticplanner.domain.validation.InvalidConfigurationException
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertNotNull
import org.junit.jupiter.api.Test
import org.springframework.http.HttpStatus
import org.springframework.web.HttpRequestMethodNotSupportedException
import org.springframework.web.server.ResponseStatusException

class ApiExceptionHandlerTest {

    private val handler =
        ApiExceptionHandler()

    @Test
    fun `should return structured 500 for schedule generation failure`() {
        val cause =
            IllegalStateException(
                "Internal genetic engine failure."
            )

        val exception =
            ScheduleGenerationException(
                planningId = PLANNING_ID,
                cause = cause
            )

        val response =
            handler.handleScheduleGeneration(
                exception
            )

        assertEquals(
            HttpStatus.INTERNAL_SERVER_ERROR,
            response.statusCode
        )

        val body =
            response.body

        assertNotNull(body)

        assertEquals(
            500,
            body!!.status
        )

        assertEquals(
            "Internal Server Error",
            body.error
        )

        assertEquals(
            "The schedule could not be generated. " +
                    "Please check the server status and try again.",
            response.body?.message
        )

        assertFalse(
            response.body?.message?.contains(exception.message.orEmpty()) == true
        )
    }

    @Test
    fun `should return structured 409 for concurrent planning operation`() {
        val exception = PlanningOperationConflictException(
            planningId = PLANNING_ID,
            activeOperation = PlanningOperation.GENERATE
        )

        val response =
            handler.handlePlanningOperationConflict(exception)

        assertEquals(
            HttpStatus.CONFLICT,
            response.statusCode
        )

        val body = response.body

        assertNotNull(body)
        assertEquals(409, body!!.status)
        assertEquals("Conflict", body.error)
        assertEquals(exception.message, body.message)
    }

    @Test
    fun `unexpected errors return generic server message`() {
        val response = handler.handleUnexpectedException(
            IllegalStateException(
                "Internal PostgreSQL connection details"
            )
        )

        assertEquals(
            HttpStatus.INTERNAL_SERVER_ERROR,
            response.statusCode
        )

        val body = requireNotNull(response.body)

        assertEquals(500, body.status)

        assertFalse(
            body.message.contains("PostgreSQL")
        )
    }

    @Test
    fun `unexpected errors do not expose exception class`() {
        val response = handler.handleUnexpectedException(
            NullPointerException("Internal implementation error")
        )

        val body = requireNotNull(response.body)

        assertFalse(
            body.message.contains("NullPointerException")
        )

        assertFalse(
            body.message.contains("Internal implementation error")
        )
    }

    @Test
    fun `framework not found status is preserved`() {
        val response = handler.handleUnexpectedException(
            ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Internal resource information"
            )
        )

        assertEquals(
            HttpStatus.NOT_FOUND,
            response.statusCode
        )

        assertEquals(
            "The requested resource was not found.",
            response.body?.message
        )
    }

    @Test
    fun `framework server error does not expose reason`() {
        val response = handler.handleUnexpectedException(
            ResponseStatusException(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "Internal database information"
            )
        )

        assertEquals(
            HttpStatus.INTERNAL_SERVER_ERROR,
            response.statusCode
        )

        assertEquals(
            "An unexpected server error occurred.",
            response.body?.message
        )
    }

    @Test
    fun `unsupported method preserves allow header`() {
        val response = handler.handleMethodNotSupported(
            HttpRequestMethodNotSupportedException(
                "PATCH",
                listOf("GET", "POST")
            )
        )

        assertEquals(
            HttpStatus.METHOD_NOT_ALLOWED,
            response.statusCode
        )

        assertNotNull(
            response.headers.getFirst("Allow")
        )
    }

    @Test
    fun `configuration errors preserve functional message`() {
        val message =
            "Planning horizon start must be before end."

        val response = handler.handleInvalidConfiguration(
            InvalidConfigurationException(message)
        )

        assertEquals(
            HttpStatus.BAD_REQUEST,
            response.statusCode
        )

        assertEquals(400, response.body?.status)
        assertEquals(message, response.body?.message)
    }

    @Test
    fun `unexpected illegal argument does not expose internal details`() {
        val response = handler.handleUnexpectedException(
            IllegalArgumentException(
                "Internal persistence mapping details"
            )
        )

        assertEquals(
            HttpStatus.INTERNAL_SERVER_ERROR,
            response.statusCode
        )

        assertEquals(500, response.body?.status)

        assertFalse(
            requireNotNull(response.body)
                .message.contains("Internal persistence")
        )
    }

    @Test
    fun `generation failure caused by illegal argument is safe`() {
        val response = handler.handleScheduleGeneration(
            ScheduleGenerationException(
                planningId = PLANNING_ID,
                cause = IllegalArgumentException(
                    "Invalid internal genotype"
                )
            )
        )

        assertEquals(
            HttpStatus.INTERNAL_SERVER_ERROR,
            response.statusCode
        )

        assertFalse(
            requireNotNull(response.body)
                .message.contains("genotype")
        )
    }

    companion object {
        private const val PLANNING_ID =
            "generation-api-test"
    }
}