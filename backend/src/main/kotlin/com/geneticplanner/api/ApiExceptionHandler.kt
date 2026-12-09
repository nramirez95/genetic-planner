package com.geneticplanner.api

import com.geneticplanner.application.InvalidPlanningProblemException
import com.geneticplanner.application.OptimizationResultNotFoundException
import com.geneticplanner.application.PlanningAlreadyExistsException
import com.geneticplanner.application.PlanningNotFoundException
import com.geneticplanner.application.PlanningOperationConflictException
import com.geneticplanner.application.ScheduleGenerationException
import com.geneticplanner.domain.validation.InvalidConfigurationException
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.MethodArgumentNotValidException
import org.springframework.web.bind.annotation.ExceptionHandler
import org.springframework.web.bind.annotation.RestControllerAdvice
import org.slf4j.LoggerFactory
import org.springframework.http.converter.HttpMessageNotReadableException
import org.springframework.web.HttpRequestMethodNotSupportedException
import org.springframework.web.HttpMediaTypeNotSupportedException
import org.springframework.web.ErrorResponse
import org.springframework.web.method.annotation.HandlerMethodValidationException
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException

@RestControllerAdvice
class ApiExceptionHandler {

    private val logger =
        LoggerFactory.getLogger(ApiExceptionHandler::class.java)

    @ExceptionHandler(InvalidConfigurationException::class)
    fun handleInvalidConfiguration(
        exception: InvalidConfigurationException
    ): ResponseEntity<ApiErrorResponse> =
        error(
            status = HttpStatus.BAD_REQUEST,
            message = exception.message
                ?: "Invalid configuration."
        )

    @ExceptionHandler(MethodArgumentNotValidException::class)
    fun handleValidation(
        exception: MethodArgumentNotValidException
    ): ResponseEntity<ApiErrorResponse> {
        val message =
            exception.bindingResult
                .fieldErrors
                .joinToString("; ") { fieldError ->
                    "${fieldError.field}: " +
                            (fieldError.defaultMessage ?: "invalid value")
                }

        return error(
            status = HttpStatus.BAD_REQUEST,
            message = message.ifBlank {
                "Request validation failed."
            }
        )
    }

    @ExceptionHandler(PlanningAlreadyExistsException::class)
    fun handleAlreadyExists(
        exception: PlanningAlreadyExistsException
    ): ResponseEntity<ApiErrorResponse> =
        error(
            status = HttpStatus.CONFLICT,
            message = exception.message
                ?: "Planning already exists."
        )

    @ExceptionHandler(PlanningOperationConflictException::class)
    fun handlePlanningOperationConflict(
        exception: PlanningOperationConflictException
    ): ResponseEntity<ApiErrorResponse> =
        error(
            status = HttpStatus.CONFLICT,
            message = exception.message
                ?: "Another planning operation is in progress."
        )

    @ExceptionHandler(PlanningNotFoundException::class)
    fun handlePlanningNotFound(
        exception: PlanningNotFoundException
    ): ResponseEntity<ApiErrorResponse> =
        error(
            status = HttpStatus.NOT_FOUND,
            message = exception.message
                ?: "Planning was not found."
        )

    @ExceptionHandler(InvalidPlanningProblemException::class)
    fun handleInvalidPlanningProblem(
        exception: InvalidPlanningProblemException
    ): ResponseEntity<PlanningValidationErrorResponse> {

        val status =
            HttpStatus.BAD_REQUEST

        val errors =
            exception.validationResult.errors.map { validationError ->
                PlanningValidationIssueResponse(
                    code =
                        validationError.code.name,
                    message =
                        validationError.message,
                    entityType =
                        validationError.entityType,
                    entityId =
                        validationError.entityId,
                    field =
                        validationError.field
                )
            }

        return ResponseEntity
            .status(status)
            .body(
                PlanningValidationErrorResponse(
                    status = status.value(),
                    error = status.reasonPhrase,
                    message =
                        exception.message
                            ?: "Planning is not valid for generation.",
                    errors = errors
                )
            )
    }

    @ExceptionHandler(ScheduleGenerationException::class)
    fun handleScheduleGeneration(
        exception: ScheduleGenerationException
    ): ResponseEntity<ApiErrorResponse> {
        logger.error("Schedule generation failed", exception)

        return error(
            status = HttpStatus.INTERNAL_SERVER_ERROR,
            message = "The schedule could not be generated. " +
                    "Please check the server status and try again."
        )
    }

    @ExceptionHandler(
        OptimizationResultNotFoundException::class
    )
    fun handleOptimizationResultNotFound(
        exception: OptimizationResultNotFoundException
    ): ResponseEntity<ApiErrorResponse> =
        error(
            status = HttpStatus.NOT_FOUND,
            message =
                exception.message
                    ?: "Optimization result was not found."
        )

    @ExceptionHandler(HttpMessageNotReadableException::class)
    fun handleUnreadableRequest(
        exception: HttpMessageNotReadableException
    ): ResponseEntity<ApiErrorResponse> {
        logger.debug("Unreadable request body", exception)

        return error(
            status = HttpStatus.BAD_REQUEST,
            message =
                "The request body is missing or contains invalid data. " +
                        "Check the required fields, formats and values."
        )
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException::class)
    fun handleArgumentTypeMismatch(
        exception: MethodArgumentTypeMismatchException
    ): ResponseEntity<ApiErrorResponse> =
        error(
            status = HttpStatus.BAD_REQUEST,
            message = "Invalid value for parameter '${exception.name}'."
        )

    @ExceptionHandler(HandlerMethodValidationException::class)
    fun handleMethodValidation(
        exception: HandlerMethodValidationException
    ): ResponseEntity<ApiErrorResponse> {
        if (exception.statusCode.is5xxServerError) {
            logger.error("Controller return value validation failed", exception)

            return error(
                status = HttpStatus.INTERNAL_SERVER_ERROR,
                message = "An unexpected server error occurred."
            )
        }

        return error(
            status = HttpStatus.BAD_REQUEST,
            message = "One or more request parameters are invalid."
        )
    }

    @ExceptionHandler(Exception::class)
    fun handleUnexpectedException(
        exception: Exception
    ): ResponseEntity<ApiErrorResponse> {

        if (exception is ErrorResponse) {
            val status = exception.statusCode

            if (status.is5xxServerError) {
                logger.error("Unexpected HTTP server error", exception)
            }

            return ResponseEntity
                .status(status)
                .headers(exception.headers)
                .body(
                    ApiErrorResponse(
                        status = status.value(),
                        error = HttpStatus.resolve(status.value())
                            ?.reasonPhrase ?: "HTTP Error",
                        message = when {
                            status.is5xxServerError ->
                                "An unexpected server error occurred."

                            status.value() == 404 ->
                                "The requested resource was not found."

                            else ->
                                "The request could not be processed."
                        }
                    )
                )
        }

        logger.error("Unexpected application error", exception)

        return error(
            status = HttpStatus.INTERNAL_SERVER_ERROR,
            message = "An unexpected server error occurred. " +
                    "Please try again later."
        )
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException::class)
    fun handleMethodNotSupported(
        exception: HttpRequestMethodNotSupportedException
    ): ResponseEntity<ApiErrorResponse> =
        ResponseEntity
            .status(HttpStatus.METHOD_NOT_ALLOWED)
            .headers(exception.headers)
            .body(
                ApiErrorResponse(
                    status = 405,
                    error = "Method Not Allowed",
                    message = "This HTTP method is not supported."
                )
            )

    @ExceptionHandler(HttpMediaTypeNotSupportedException::class)
    fun handleMediaTypeNotSupported(
        exception: HttpMediaTypeNotSupportedException
    ): ResponseEntity<ApiErrorResponse> =
        ResponseEntity
            .status(HttpStatus.UNSUPPORTED_MEDIA_TYPE)
            .headers(exception.headers)
            .body(
                ApiErrorResponse(
                    status = 415,
                    error = "Unsupported Media Type",
                    message = "The request content type is not supported."
                )
            )

    private fun error(
        status: HttpStatus,
        message: String
    ): ResponseEntity<ApiErrorResponse> =
        ResponseEntity
            .status(status)
            .body(
                ApiErrorResponse(
                    status = status.value(),
                    error = status.reasonPhrase,
                    message = message
                )
            )
}