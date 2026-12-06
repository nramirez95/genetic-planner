import { z } from 'zod';

const MAX_KOTLIN_INT = 2_147_483_647;

export const optimizationPresetSchema = z.enum([
    'FAST',
    'BALANCED',
    'EXHAUSTIVE',
]);

export const optimizationConfigurationSchema = z.object({
    populationSize: z
        .number()
        .int('Population size must be an integer.')
        .min(1, 'Population size must be at least 1.')
        .max(MAX_KOTLIN_INT, 'Population size is too large.'),

    generationLimit: z
        .number()
        .int('Generation limit must be an integer.')
        .min(1, 'Generation limit must be at least 1.')
        .max(MAX_KOTLIN_INT, 'Generation limit is too large.'),

    mutationProbability: z
        .number()
        .finite()
        .min(0, 'Mutation probability must be between 0 and 1.')
        .max(1, 'Mutation probability must be between 0 and 1.'),

    crossoverProbability: z
        .number()
        .finite()
        .min(0, 'Crossover probability must be between 0 and 1.')
        .max(1, 'Crossover probability must be between 0 and 1.'),

    eliteCount: z
        .number()
        .int('Elite count must be an integer.')
        .min(0, 'Elite count cannot be negative.')
        .max(MAX_KOTLIN_INT, 'Elite count is too large.'),

    randomSeed: z
        .number()
        .int('Random seed must be an integer.')
        .min(Number.MIN_SAFE_INTEGER)
        .max(Number.MAX_SAFE_INTEGER)
        .nullable(),
}).refine(
    (configuration) =>
        configuration.eliteCount < configuration.populationSize,
    {
        path: ['eliteCount'],
        message: 'Elite count must be smaller than population size.',
    },
);

export const optimizationFormSchema = z.object({
    preset: optimizationPresetSchema,
    configuration: optimizationConfigurationSchema,
});