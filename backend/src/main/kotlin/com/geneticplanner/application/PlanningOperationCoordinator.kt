package com.geneticplanner.application

import org.springframework.stereotype.Component
import java.util.concurrent.ConcurrentHashMap

enum class PlanningOperation {
    CREATE,
    UPDATE,
    DELETE,
    GENERATE,
    READ_STATUS
}

@Component
class PlanningOperationCoordinator {

    private val activeOperations =
        ConcurrentHashMap<String, PlanningOperation>()

    fun currentOperation(
        planningId: String
    ): PlanningOperation? =
        activeOperations[planningId]

    fun <T> execute(
        planningId: String,
        operation: PlanningOperation,
        action: () -> T
    ): T {

        val existingOperation =
            activeOperations.putIfAbsent(
                planningId,
                operation
            )

        if (existingOperation != null) {
            throw PlanningOperationConflictException(
                planningId = planningId,
                activeOperation = existingOperation
            )
        }

        return try {
            action()
        } finally {
            activeOperations.remove(
                planningId,
                operation
            )
        }
    }
}