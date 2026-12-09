package com.geneticplanner.application

import com.geneticplanner.application.model.PlanningConfiguration
import com.geneticplanner.application.port.out.OptimizationResultPersistencePort
import com.geneticplanner.application.port.out.PlanningProblemPersistencePort
import com.geneticplanner.dataset.TrivialDataset
import com.geneticplanner.domain.PlanningProblem
import com.geneticplanner.domain.constraint.hard.AvailabilityConstraint
import com.geneticplanner.domain.validation.ValidationErrorCode
import com.geneticplanner.genetic.GeneticEngine
import com.geneticplanner.genetic.config.GeneticAlgorithmConfig
import com.geneticplanner.genetic.config.GeneticAlgorithmPreset
import org.junit.jupiter.api.AfterEach
import org.junit.jupiter.api.Assertions.*
import org.junit.jupiter.api.Test
import org.mockito.Mockito.*
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc
import org.springframework.test.context.ActiveProfiles
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.*
import org.springframework.transaction.support.TransactionSynchronization
import org.springframework.transaction.support.TransactionSynchronizationManager
import java.util.UUID
import java.util.concurrent.CountDownLatch
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PlanningConcurrencyIntegrationTest {

    @Autowired
    private lateinit var planningService: PlanningService

    @Autowired
    private lateinit var generationService: ScheduleGenerationService

    @Autowired
    private lateinit var operationCoordinator: PlanningOperationCoordinator

    @Autowired
    private lateinit var resultPersistence:
            OptimizationResultPersistencePort

    @Autowired
    private lateinit var mockMvc: MockMvc

    @MockitoSpyBean
    private lateinit var geneticEngine: GeneticEngine

    @MockitoSpyBean
    private lateinit var planningPersistence:
            PlanningProblemPersistencePort

    private val planningIds = mutableSetOf<String>()

    @AfterEach
    fun cleanUp() {
        reset(geneticEngine, planningPersistence)

        planningIds.forEach { id ->
            if (planningPersistence.existsById(id)) {
                planningService.delete(id)
            }

            assertFalse(
                planningPersistence.existsById(id),
                "Test planning '$id' was not deleted."
            )
        }

        planningIds.clear()
    }

    /*
     * Concurrent generation and planning mutations.
     */

    @Test
    fun `should reject concurrent operations during generation`() {

        val problem = createPlanning()

        val engineStarted = CountDownLatch(1)
        val releaseEngine = CountDownLatch(1)

        pauseEngine(
            problem.id,
            engineStarted,
            releaseEngine
        )

        val executor = Executors.newSingleThreadExecutor()

        try {
            val generation = executor.submit {
                generationService.generateInitial(problem.id)
            }

            awaitLatch(engineStarted)

            assertEquals(
                PlanningOperation.GENERATE,
                operationCoordinator.currentOperation(problem.id)
            )

            assertEquals(
                GenerationStatus.RUNNING,
                generationService.getStatus(problem.id)
            )

            mockMvc.perform(
                post("/api/plannings/${problem.id}/generate-initial")
            ).andExpect(status().isConflict)

            mockMvc.perform(
                post("/api/plannings/${problem.id}/generate")
            ).andExpect(status().isConflict)

            mockMvc.perform(
                delete("/api/plannings/${problem.id}")
            ).andExpect(status().isConflict)

            assertThrows(
                PlanningOperationConflictException::class.java
            ) {
                planningService.update(
                    problem.id,
                    problem.copy(name = "Concurrent update")
                )
            }

            assertThrows(
                PlanningOperationConflictException::class.java
            ) {
                planningService.create(problem)
            }

            assertEquals(
                problem.name,
                planningService.findById(problem.id)?.name
            )

            assertNull(
                resultPersistence.findByPlanningProblemId(problem.id)
            )

            releaseEngine.countDown()

            generation.get(TIMEOUT_SECONDS, TimeUnit.SECONDS)

            assertEquals(
                GenerationStatus.COMPLETED,
                generationService.getStatus(problem.id)
            )

            assertNotNull(
                resultPersistence.findByPlanningProblemId(problem.id)
            )

            assertNull(
                operationCoordinator.currentOperation(problem.id)
            )

        } finally {
            releaseEngine.countDown()
            shutdownExecutor(executor)
        }
    }

    /*
     * Independent planning operations.
     */

    @Test
    fun `should allow simultaneous generation for different plannings`() {

        val first = createPlanning()
        val second = createPlanning()

        val engineStarted = CountDownLatch(1)
        val releaseEngine = CountDownLatch(1)

        pauseEngine(
            first.id,
            engineStarted,
            releaseEngine
        )

        val executor = Executors.newFixedThreadPool(2)

        try {
            val firstGeneration = executor.submit {
                generationService.generateInitial(first.id)
            }

            awaitLatch(engineStarted)

            val secondGeneration = executor.submit {
                generationService.generateInitial(second.id)
            }

            secondGeneration.get(
                TIMEOUT_SECONDS,
                TimeUnit.SECONDS
            )

            assertEquals(
                GenerationStatus.RUNNING,
                generationService.getStatus(first.id)
            )

            assertEquals(
                GenerationStatus.COMPLETED,
                generationService.getStatus(second.id)
            )

            assertNotNull(
                resultPersistence.findByPlanningProblemId(second.id)
            )

            releaseEngine.countDown()

            firstGeneration.get(
                TIMEOUT_SECONDS,
                TimeUnit.SECONDS
            )

            assertNotNull(
                resultPersistence.findByPlanningProblemId(first.id)
            )

            assertEquals(
                GenerationStatus.COMPLETED,
                generationService.getStatus(first.id)
            )

        } finally {
            releaseEngine.countDown()
            shutdownExecutor(executor)
        }
    }

    /*
     * Initial generation idempotency.
     */

    @Test
    fun `should persist initial generation only once`() {

        val problem = createPlanning()

        mockMvc.perform(
            post("/api/plannings/${problem.id}/generate-initial")
        ).andExpect(status().isNoContent)

        val firstResult =
            resultPersistence.findByPlanningProblemId(problem.id)

        assertNotNull(firstResult)

        mockMvc.perform(
            post("/api/plannings/${problem.id}/generate-initial")
        ).andExpect(status().isNoContent)

        val secondResult =
            resultPersistence.findByPlanningProblemId(problem.id)

        assertEquals(firstResult, secondResult)

        verify(geneticEngine, times(1))
            .optimize(
                anyArgument<PlanningProblem>(),
                anyArgument<GeneticAlgorithmConfig>()
            )

        mockMvc.perform(
            get("/api/plannings/${problem.id}/generation-status")
        )
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.planningId").value(problem.id))
            .andExpect(jsonPath("$.status").value("COMPLETED"))
    }

    /*
     * Recovery after an optimization failure.
     */

    @Test
    fun `should release generation lock and allow retry after failure`() {

        val problem = createPlanning()

        doThrow(IllegalStateException("Simulated engine failure"))
            .doCallRealMethod()
            .`when`(geneticEngine)
            .optimize(
                anyArgument<PlanningProblem>(),
                anyArgument<GeneticAlgorithmConfig>()
            )

        mockMvc.perform(
            post("/api/plannings/${problem.id}/generate-initial")
        ).andExpect(status().isInternalServerError)

        assertNull(
            operationCoordinator.currentOperation(problem.id)
        )

        assertNull(
            resultPersistence.findByPlanningProblemId(problem.id)
        )

        assertEquals(
            GenerationStatus.NOT_STARTED,
            generationService.getStatus(problem.id)
        )

        assertNotNull(
            planningService.findById(problem.id)
        )

        mockMvc.perform(
            post("/api/plannings/${problem.id}/generate-initial")
        ).andExpect(status().isNoContent)

        assertEquals(
            GenerationStatus.COMPLETED,
            generationService.getStatus(problem.id)
        )

        assertNotNull(
            resultPersistence.findByPlanningProblemId(problem.id)
        )
    }

    /*
     * Result invalidation after a planning update.
     */

    @Test
    fun `should invalidate previous result after updating planning`() {

        val problem = createPlanning()

        generationService.generateInitial(problem.id)

        assertNotNull(
            resultPersistence.findByPlanningProblemId(problem.id)
        )

        val updatedProblem =
            problem.copy(name = "Updated planning")

        assertNotNull(
            planningService.update(problem.id, updatedProblem)
        )

        assertEquals(
            updatedProblem.name,
            planningService.findById(problem.id)?.name
        )

        assertNull(
            resultPersistence.findByPlanningProblemId(problem.id)
        )

        assertEquals(
            GenerationStatus.NOT_STARTED,
            generationService.getStatus(problem.id)
        )

        generationService.generateInitial(problem.id)

        assertEquals(
            GenerationStatus.COMPLETED,
            generationService.getStatus(problem.id)
        )

        verify(geneticEngine, times(2))
            .optimize(
                anyArgument<PlanningProblem>(),
                anyArgument<GeneticAlgorithmConfig>()
            )
    }

    /*
     * Transaction boundaries and concurrent creation.
     */

    @Test
    fun `should retain creation lock until transaction commits`() {

        val problem = newPlanning()

        val beforeCommit = CountDownLatch(1)
        val releaseCommit = CountDownLatch(1)

        doAnswer { invocation ->

            val saved =
                invocation.callRealMethod() as PlanningProblem

            if (saved.id == problem.id) {

                assertTrue(
                    TransactionSynchronizationManager
                        .isActualTransactionActive()
                )

                TransactionSynchronizationManager
                    .registerSynchronization(
                        object : TransactionSynchronization {

                            override fun beforeCommit(
                                readOnly: Boolean
                            ) {
                                beforeCommit.countDown()
                                awaitLatch(releaseCommit)
                            }
                        }
                    )
            }

            saved

        }.`when`(planningPersistence)
            .save(anyArgument<PlanningProblem>())

        val executor = Executors.newSingleThreadExecutor()

        try {
            val creation = executor.submit {
                planningService.create(problem)
            }

            awaitLatch(beforeCommit)

            assertEquals(
                PlanningOperation.CREATE,
                operationCoordinator.currentOperation(problem.id)
            )

            assertEquals(
                GenerationStatus.BUSY,
                generationService.getStatus(problem.id)
            )

            assertThrows(
                PlanningOperationConflictException::class.java
            ) {
                planningService.create(problem)
            }

            assertThrows(
                PlanningOperationConflictException::class.java
            ) {
                generationService.generateInitial(problem.id)
            }

            assertFalse(
                planningPersistence.existsById(problem.id)
            )

            releaseCommit.countDown()

            creation.get(
                TIMEOUT_SECONDS,
                TimeUnit.SECONDS
            )

            assertTrue(
                planningPersistence.existsById(problem.id)
            )

            assertNull(
                operationCoordinator.currentOperation(problem.id)
            )

            assertThrows(
                PlanningAlreadyExistsException::class.java
            ) {
                planningService.create(problem)
            }

            assertEquals(
                1,
                planningService.findAll()
                    .count { it.id == problem.id }
            )

            assertEquals(
                GenerationStatus.NOT_STARTED,
                generationService.getStatus(problem.id)
            )

        } finally {
            releaseCommit.countDown()
            shutdownExecutor(executor)
        }
    }

    /*
     * Transaction rollback and aggregate consistency.
     */

    @Test
    fun `should preserve previous planning and result after rollback`() {

        val problem = createPlanning()

        generationService.generateInitial(problem.id)

        val previousResult =
            resultPersistence.findByPlanningProblemId(problem.id)

        assertNotNull(previousResult)

        doAnswer { invocation ->

            val saved =
                invocation.callRealMethod() as PlanningProblem

            if (saved.id == problem.id) {

                TransactionSynchronizationManager
                    .registerSynchronization(
                        object : TransactionSynchronization {

                            override fun beforeCommit(
                                readOnly: Boolean
                            ) {
                                throw IllegalStateException(
                                    "Simulated transaction failure"
                                )
                            }
                        }
                    )
            }

            saved

        }.`when`(planningPersistence)
            .save(anyArgument<PlanningProblem>())

        assertThrows(IllegalStateException::class.java) {
            planningService.update(
                problem.id,
                problem.copy(name = "Rolled back update")
            )
        }

        assertNull(
            operationCoordinator.currentOperation(problem.id)
        )

        assertEquals(
            problem.name,
            planningService.findById(problem.id)?.name
        )

        assertEquals(
            previousResult,
            resultPersistence.findByPlanningProblemId(problem.id)
        )

        assertEquals(
            GenerationStatus.COMPLETED,
            generationService.getStatus(problem.id)
        )

        reset(planningPersistence)

        assertNotNull(
            planningService.update(
                problem.id,
                problem.copy(name = "Successful update")
            )
        )

        assertEquals(
            "Successful update",
            planningService.findById(problem.id)?.name
        )

        assertNull(
            resultPersistence.findByPlanningProblemId(problem.id)
        )

        assertEquals(
            GenerationStatus.NOT_STARTED,
            generationService.getStatus(problem.id)
        )
    }

    /*
 * Structural validation and persisted configuration integrity.
 */

    @Test
    fun `invalid update preserves existing planning and result`() {
        val problem = createPlanning()

        generationService.generateInitial(problem.id)

        val previousResult = requireNotNull(
            resultPersistence.findByPlanningProblemId(problem.id)
        )

        val invalidProblem =
            createStructurallyInvalidProblem(problem)

        val exception = assertThrows(
            InvalidPlanningProblemException::class.java
        ) {
            planningService.update(
                problem.id,
                invalidProblem
            )
        }

        assertTrue(
            exception.validationResult.errors.any {
                it.code == ValidationErrorCode.UNKNOWN_RESOURCE
            }
        )

        assertEquals(
            problem.name,
            planningService.findById(problem.id)?.name
        )

        assertEquals(
            previousResult,
            resultPersistence.findByPlanningProblemId(problem.id)
        )

        assertEquals(
            GenerationStatus.COMPLETED,
            generationService.getStatus(problem.id)
        )

        assertNull(
            operationCoordinator.currentOperation(problem.id)
        )
    }

    @Test
    fun `invalid configuration update preserves planning result and optimization configuration`() {
        val problem = newPlanning()

        val originalConfig =
            GeneticAlgorithmPreset.DEFAULT.toConfig().copy(
                randomSeed = 42L
            )

        planningService.createConfiguration(
            PlanningConfiguration(
                problem = problem,
                optimizationConfiguration = originalConfig
            )
        )

        generationService.generateInitial(problem.id)

        val previousConfiguration = requireNotNull(
            planningService.findConfigurationById(problem.id)
        )

        val previousResult = requireNotNull(
            resultPersistence.findByPlanningProblemId(problem.id)
        )

        val invalidConfiguration =
            PlanningConfiguration(
                problem = createStructurallyInvalidProblem(problem),
                optimizationConfiguration = originalConfig.copy(
                    randomSeed = 99L
                )
            )

        val exception = assertThrows(
            InvalidPlanningProblemException::class.java
        ) {
            planningService.updateConfiguration(
                problem.id,
                invalidConfiguration
            )
        }

        assertTrue(
            exception.validationResult.errors.any {
                it.code == ValidationErrorCode.UNKNOWN_RESOURCE
            }
        )

        val currentConfiguration = requireNotNull(
            planningService.findConfigurationById(problem.id)
        )

        assertEquals(
            previousConfiguration.problem.name,
            currentConfiguration.problem.name
        )

        assertEquals(
            previousConfiguration.problem.constraints.map { it.id },
            currentConfiguration.problem.constraints.map { it.id }
        )

        assertEquals(
            originalConfig,
            currentConfiguration.optimizationConfiguration
        )

        assertEquals(
            previousResult,
            resultPersistence.findByPlanningProblemId(problem.id)
        )

        assertEquals(
            GenerationStatus.COMPLETED,
            generationService.getStatus(problem.id)
        )

        assertNull(
            operationCoordinator.currentOperation(problem.id)
        )
    }

    /*
     * Test helpers.
     */

    private fun newPlanning(): PlanningProblem {

        val id = "concurrency-test-${UUID.randomUUID()}"

        planningIds.add(id)

        return TrivialDataset.create().copy(id = id)
    }

    private fun createPlanning(): PlanningProblem =
        planningService.create(newPlanning())

    private fun pauseEngine(
        planningId: String,
        started: CountDownLatch,
        release: CountDownLatch
    ) {

        doAnswer { invocation ->

            val problem =
                invocation.getArgument<PlanningProblem>(0)

            if (problem.id == planningId) {
                started.countDown()
                awaitLatch(release)
            }

            invocation.callRealMethod()

        }.`when`(geneticEngine)
            .optimize(
                anyArgument<PlanningProblem>(),
                anyArgument<GeneticAlgorithmConfig>()
            )
    }

    private fun awaitLatch(latch: CountDownLatch) {
        check(
            latch.await(
                TIMEOUT_SECONDS,
                TimeUnit.SECONDS
            )
        ) {
            "Timed out waiting for concurrent operation."
        }
    }

    private fun shutdownExecutor(
        executor: java.util.concurrent.ExecutorService
    ) {
        executor.shutdownNow()

        check(
            executor.awaitTermination(
                TIMEOUT_SECONDS,
                TimeUnit.SECONDS
            )
        ) {
            "Concurrent test executor did not terminate."
        }
    }

    private fun createStructurallyInvalidProblem(
        problem: PlanningProblem
    ): PlanningProblem =
        problem.copy(
            name = "Invalid planning update",
            constraints = problem.constraints + AvailabilityConstraint(
                id = "invalid-availability-${UUID.randomUUID()}",
                name = "Invalid availability",
                weight = 1000.0,
                availableTimeSlotIdsByResourceId = mapOf(
                    "unknown-resource-${UUID.randomUUID()}" to emptySet()
                )
            )
        )

    companion object {
        private const val TIMEOUT_SECONDS = 30L
    }
}

private inline fun <reified T : Any> anyArgument(): T {
    any(T::class.java)
    return nullArgument()
}

@Suppress("UNCHECKED_CAST")
private fun <T> nullArgument(): T = null as T