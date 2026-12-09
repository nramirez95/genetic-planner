package com.geneticplanner.genetic.config

import com.geneticplanner.domain.validation.requireConfiguration

data class GeneticAlgorithmConfig(
    val populationSize: Int,
    val generationLimit: Int,
    val mutationProbability: Double,
    val crossoverProbability: Double,
    val eliteCount: Int,
    val randomSeed: Long? = null
) {

    init {
        requireConfiguration(populationSize > 0) {
            "Population size must be greater than zero."
        }

        requireConfiguration(generationLimit > 0) {
            "Generation limit must be greater than zero."
        }

        requireConfiguration(mutationProbability in 0.0..1.0) {
            "Mutation probability must be between 0.0 and 1.0."
        }

        requireConfiguration(crossoverProbability in 0.0..1.0) {
            "Crossover probability must be between 0.0 and 1.0."
        }

        requireConfiguration(eliteCount >= 0) {
            "Elite count cannot be negative."
        }

        requireConfiguration(eliteCount < populationSize) {
            "Elite count must be smaller than population size."
        }
    }
}