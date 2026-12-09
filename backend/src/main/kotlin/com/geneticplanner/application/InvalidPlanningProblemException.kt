package com.geneticplanner.application

import com.geneticplanner.domain.validation.ValidationResult

class InvalidPlanningProblemException(
    val planningId: String,
    val validationResult: ValidationResult,
    message: String =
        "Planning '$planningId' is not valid for generation."
) : RuntimeException(message)