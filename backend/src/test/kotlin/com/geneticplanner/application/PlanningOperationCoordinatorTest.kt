package com.geneticplanner.application

import org.junit.jupiter.api.Assertions.*
import org.junit.jupiter.api.Test
import java.util.concurrent.CountDownLatch
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

class PlanningOperationCoordinatorTest {

    private val coordinator =
        PlanningOperationCoordinator()

    @Test
    fun `should execute operation and return its result`() {

        val result = coordinator.execute(
            "planning-1",
            PlanningOperation.GENERATE
        ) {
            assertEquals(
                PlanningOperation.GENERATE,
                coordinator.currentOperation("planning-1")
            )

            "completed"
        }

        assertEquals("completed", result)

        assertNull(
            coordinator.currentOperation("planning-1")
        )
    }

    @Test
    fun `should release operation after failure`() {

        assertThrows(IllegalStateException::class.java) {
            coordinator.execute(
                "planning-1",
                PlanningOperation.GENERATE
            ) {
                throw IllegalStateException("Test failure")
            }
        }

        assertNull(
            coordinator.currentOperation("planning-1")
        )

        val result = coordinator.execute(
            "planning-1",
            PlanningOperation.GENERATE
        ) {
            "retried"
        }

        assertEquals("retried", result)
    }

    @Test
    fun `should reject concurrent generation for same planning`() {

        assertConflict(PlanningOperation.GENERATE)
    }

    @Test
    fun `should reject update during generation`() {

        assertConflict(PlanningOperation.UPDATE)
    }

    @Test
    fun `should reject deletion during generation`() {

        assertConflict(PlanningOperation.DELETE)
    }

    @Test
    fun `should reject creation during generation`() {

        assertConflict(PlanningOperation.CREATE)
    }

    @Test
    fun `should allow operations for different plannings`() {

        coordinator.execute(
            "planning-1",
            PlanningOperation.GENERATE
        ) {
            val result = coordinator.execute(
                "planning-2",
                PlanningOperation.GENERATE
            ) {
                "completed"
            }

            assertEquals("completed", result)

            assertEquals(
                PlanningOperation.GENERATE,
                coordinator.currentOperation("planning-1")
            )
        }
    }

    @Test
    fun `should reject simultaneous operations from different threads`() {

        val executor =
            Executors.newSingleThreadExecutor()

        val started = CountDownLatch(1)
        val release = CountDownLatch(1)

        try {
            val future = executor.submit {
                coordinator.execute(
                    "planning-1",
                    PlanningOperation.GENERATE
                ) {
                    started.countDown()

                    check(
                        release.await(5, TimeUnit.SECONDS)
                    )
                }
            }

            assertTrue(
                started.await(5, TimeUnit.SECONDS)
            )

            assertThrows(
                PlanningOperationConflictException::class.java
            ) {
                coordinator.execute(
                    "planning-1",
                    PlanningOperation.UPDATE
                ) {
                    fail<Unit>(
                        "Concurrent operation should not execute"
                    )
                }
            }

            release.countDown()

            future.get(5, TimeUnit.SECONDS)

            assertNull(
                coordinator.currentOperation("planning-1")
            )

        } finally {
            release.countDown()
            executor.shutdownNow()
        }
    }

    private fun assertConflict(
        requestedOperation: PlanningOperation
    ) {
        coordinator.execute(
            "planning-1",
            PlanningOperation.GENERATE
        ) {
            val exception = assertThrows(
                PlanningOperationConflictException::class.java
            ) {
                coordinator.execute(
                    "planning-1",
                    requestedOperation
                ) {
                    fail<Unit>(
                        "Conflicting operation should not execute"
                    )
                }
            }

            assertEquals(
                "planning-1",
                exception.planningId
            )

            assertEquals(
                PlanningOperation.GENERATE,
                exception.activeOperation
            )
        }
    }
}