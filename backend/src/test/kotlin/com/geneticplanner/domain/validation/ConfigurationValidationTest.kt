package com.geneticplanner.domain.validation

import org.junit.jupiter.api.Assertions.*
import org.junit.jupiter.api.Test

class ConfigurationValidationTest {

    @Test
    fun `valid configuration is accepted`() {
        assertDoesNotThrow {
            requireConfiguration(true) {
                "Invalid configuration"
            }
        }
    }

    @Test
    fun `invalid configuration produces explicit exception`() {
        val exception = assertThrows(
            InvalidConfigurationException::class.java
        ) {
            requireConfiguration(false) {
                "Invalid configuration"
            }
        }

        assertEquals(
            "Invalid configuration",
            exception.message
        )
    }

    @Test
    fun `non null configuration value is returned`() {
        val value = requireConfigurationNotNull("teacher-1")

        assertEquals("teacher-1", value)
    }

    @Test
    fun `missing configuration value preserves message`() {
        val exception = assertThrows(
            InvalidConfigurationException::class.java
        ) {
            requireConfigurationNotNull<String>(null) {
                "Teacher is required."
            }
        }

        assertEquals(
            "Teacher is required.",
            exception.message
        )
    }

    @Test
    fun `configuration exception remains an illegal argument`() {
        assertTrue(
            IllegalArgumentException::class.java
                .isAssignableFrom(
                    InvalidConfigurationException::class.java
                )
        )
    }
}