package com.geneticplanner.domain.validation

inline fun requireConfiguration(
    condition: Boolean,
    lazyMessage: () -> String
) {
    if (!condition) {
        throw InvalidConfigurationException(
            lazyMessage()
        )
    }
}

inline fun <T : Any> requireConfigurationNotNull(
    value: T?,
    lazyMessage: () -> String = {
        "A required configuration value is missing."
    }
): T {
    return value ?: throw InvalidConfigurationException(
        lazyMessage()
    )
}