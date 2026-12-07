package com.geneticplanner.application

class PlanningOperationConflictException(
    val planningId: String,
    val activeOperation: PlanningOperation
) : RuntimeException(
    "Planning '$planningId' is currently processing " +
            "a ${activeOperation.name.lowercase()} operation."
)