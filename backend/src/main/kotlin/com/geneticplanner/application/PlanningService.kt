package com.geneticplanner.application

import com.geneticplanner.application.model.PlanningConfiguration
import com.geneticplanner.application.port.out.OptimizationConfigurationPersistencePort
import com.geneticplanner.application.port.out.OptimizationResultPersistencePort
import com.geneticplanner.application.port.out.PlanningProblemPersistencePort
import com.geneticplanner.domain.PlanningProblem
import com.geneticplanner.domain.validation.ProblemValidator
import com.geneticplanner.domain.validation.requireConfiguration
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.transaction.support.TransactionTemplate

@Service
class PlanningService(
    private val persistencePort: PlanningProblemPersistencePort,
    private val optimizationConfigurationPersistencePort:
    OptimizationConfigurationPersistencePort,
    private val optimizationResultPersistencePort:
    OptimizationResultPersistencePort,
    private val operationCoordinator: PlanningOperationCoordinator,
    private val transactionTemplate: TransactionTemplate,
    private val problemValidator: ProblemValidator
) {

    fun create(problem: PlanningProblem): PlanningProblem =
        operationCoordinator.execute(
            problem.id,
            PlanningOperation.CREATE
        ) {
            requireNotNull(
                transactionTemplate.execute {
                    if (persistencePort.existsById(problem.id)) {
                        throw PlanningAlreadyExistsException(problem.id)
                    }

                    validateStructure(problem)

                    persistencePort.save(problem)
                }
            )
        }


    fun findAll(): List<PlanningProblem> =
        persistencePort.findAll()

    fun findById(id: String): PlanningProblem? =
        persistencePort.findById(id)

    fun update(
        id: String,
        problem: PlanningProblem
    ): PlanningProblem? =
        operationCoordinator.execute(
            id,
            PlanningOperation.UPDATE
        ) {
            transactionTemplate.execute transaction@{
                if (!persistencePort.existsById(id)) {
                    return@transaction null
                }

                requireConfiguration(id == problem.id) {
                    "Planning ID in path and body must match."
                }

                validateStructure(problem)

                val savedProblem =
                    persistencePort.save(problem)

                optimizationResultPersistencePort
                    .deleteByPlanningProblemId(id)

                savedProblem
            }
        }

    fun delete(id: String): Boolean =
        deleteConfiguration(id)

    /*
     * Complete planning configuration API.
     *
     * This includes both the PlanningProblem and the optional
     * genetic algorithm configuration.
     */

    fun createConfiguration(
        configuration: PlanningConfiguration
    ): PlanningConfiguration =
        operationCoordinator.execute(
            configuration.problem.id,
            PlanningOperation.CREATE
        ) {
            requireNotNull(
                transactionTemplate.execute {
                    val problem = configuration.problem

                    if (persistencePort.existsById(problem.id)) {
                        throw PlanningAlreadyExistsException(problem.id)
                    }

                    validateStructure(problem)

                    val savedProblem =
                        persistencePort.save(problem)

                    configuration.optimizationConfiguration?.let {
                        optimizationConfigurationPersistencePort.save(
                            planningProblemId = problem.id,
                            configuration = it
                        )
                    }

                    PlanningConfiguration(
                        problem = savedProblem,
                        optimizationConfiguration =
                            configuration.optimizationConfiguration
                    )
                }
            )
        }

    fun updateConfiguration(
        id: String,
        configuration: PlanningConfiguration
    ): PlanningConfiguration? =
        operationCoordinator.execute(
            id,
            PlanningOperation.UPDATE
        ) {
            transactionTemplate.execute transaction@ {
                if (!persistencePort.existsById(id)) {
                    return@transaction null
                }

                requireConfiguration(id == configuration.problem.id) {
                    "Planning ID in path and body must match."
                }

                validateStructure(configuration.problem)

                val savedProblem =
                    persistencePort.save(configuration.problem)

                optimizationResultPersistencePort
                    .deleteByPlanningProblemId(id)

                val optimizationConfiguration =
                    configuration.optimizationConfiguration

                if (optimizationConfiguration != null) {
                    optimizationConfigurationPersistencePort.save(
                        planningProblemId = id,
                        configuration = optimizationConfiguration
                    )
                } else {
                    optimizationConfigurationPersistencePort
                        .deleteByPlanningProblemId(id)
                }

                PlanningConfiguration(
                    problem = savedProblem,
                    optimizationConfiguration =
                        optimizationConfiguration
                )
            }
        }

    fun deleteConfiguration(id: String): Boolean =
        operationCoordinator.execute(
            id,
            PlanningOperation.DELETE
        ) {
            transactionTemplate.execute transaction@{
                if (!persistencePort.existsById(id)) {
                    return@transaction false
                }

                optimizationConfigurationPersistencePort
                    .deleteByPlanningProblemId(id)

                persistencePort.deleteById(id)

                true
            }
        }

    @Transactional(readOnly = true)
    fun findConfigurationById(
        id: String
    ): PlanningConfiguration? {

        val problem =
            persistencePort.findById(id)
                ?: return null

        val optimizationConfiguration =
            optimizationConfigurationPersistencePort
                .findByPlanningProblemId(id)

        return PlanningConfiguration(
            problem = problem,
            optimizationConfiguration = optimizationConfiguration
        )
    }

    @Transactional(readOnly = true)
    fun findAllConfigurations(): List<PlanningConfiguration> =
        persistencePort.findAll()
            .map { problem ->
                PlanningConfiguration(
                    problem = problem,
                    optimizationConfiguration =
                        optimizationConfigurationPersistencePort
                            .findByPlanningProblemId(problem.id)
                )
            }

    @Transactional(readOnly = true)
    fun hasResult(planningId: String): Boolean =
        optimizationResultPersistencePort
            .existsByPlanningProblemId(planningId)

    @Transactional(readOnly = true)
    fun findPlanningIdsWithResults(
        planningIds: Collection<String>
    ): Set<String> =
        optimizationResultPersistencePort
            .findPlanningProblemIdsWithResults(planningIds)

    private fun validateStructure(problem: PlanningProblem) {
        val validationResult =
            problemValidator.validateStructure(problem)

        if (!validationResult.isValid) {
            throw InvalidPlanningProblemException(
                planningId = problem.id,
                validationResult = validationResult,
                message =
                    "Planning '${problem.id}' contains invalid configuration data."
            )
        }
    }
}