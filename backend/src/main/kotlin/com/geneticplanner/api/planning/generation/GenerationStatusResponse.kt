package com.geneticplanner.api.planning.generation

import com.geneticplanner.application.GenerationStatus

data class GenerationStatusResponse(
    val planningId: String,
    val status: GenerationStatus
)