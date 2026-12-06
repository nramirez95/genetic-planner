import { describe, expect, it } from 'vitest';

import {
    optimizationConfigurationSchema,
    optimizationFormSchema,
} from './optimizationSchema';

import {
    createDefaultOptimizationFormValues,
    createOptimizationConfiguration,
} from '../constants/optimizationPresets';

describe('optimizationConfigurationSchema', () => {
    it.each([
        'FAST',
        'BALANCED',
        'EXHAUSTIVE',
    ] as const)(
        'accepts the %s preset configuration',
        (preset) => {
            const result =
                optimizationConfigurationSchema.safeParse(
                    createOptimizationConfiguration(preset),
                );

            expect(result.success).toBe(true);
        },
    );

    it.each([
        ['populationSize', 0],
        ['populationSize', -1],
        ['populationSize', 10.5],
        ['populationSize', 2_147_483_648],

        ['generationLimit', 0],
        ['generationLimit', -1],
        ['generationLimit', 10.5],
        ['generationLimit', 2_147_483_648],

        ['mutationProbability', -0.01],
        ['mutationProbability', 1.01],
        ['mutationProbability', NaN],
        ['mutationProbability', Infinity],

        ['crossoverProbability', -0.01],
        ['crossoverProbability', 1.01],
        ['crossoverProbability', NaN],
        ['crossoverProbability', Infinity],

        ['eliteCount', -1],
        ['eliteCount', 1.5],
        ['eliteCount', 2_147_483_648],

        ['randomSeed', 1.5],
        ['randomSeed', Number.MAX_SAFE_INTEGER + 1],
        ['randomSeed', Number.MIN_SAFE_INTEGER - 1],
    ] as const)(
        'rejects invalid %s value: %s',
        (field, value) => {
            const configuration = {
                ...createOptimizationConfiguration(),
                [field]: value,
            };

            const result =
                optimizationConfigurationSchema.safeParse(
                    configuration,
                );

            expect(result.success).toBe(false);

            if (!result.success) {
                expect(
                    result.error.issues.some(
                        (issue) => issue.path.includes(field),
                    ),
                ).toBe(true);
            }
        },
    );

    it.each([
        ['mutationProbability', 0],
        ['mutationProbability', 1],
        ['crossoverProbability', 0],
        ['crossoverProbability', 1],
        ['eliteCount', 0],
        ['randomSeed', null],
        ['randomSeed', 0],
        ['randomSeed', 42],
        ['randomSeed', -42],
        ['randomSeed', Number.MAX_SAFE_INTEGER],
        ['randomSeed', Number.MIN_SAFE_INTEGER],
    ] as const)(
        'accepts valid %s value: %s',
        (field, value) => {
            const result =
                optimizationConfigurationSchema.safeParse({
                    ...createOptimizationConfiguration(),
                    [field]: value,
                });

            expect(result.success).toBe(true);
        },
    );
    it.each([
        [100, 100],
        [100, 101],
        [1, 1],
    ])(
        'rejects elite count %i when population and elite values are %i',
        (populationSize, eliteCount) => {
            const result = optimizationConfigurationSchema.safeParse({
                ...createOptimizationConfiguration(),
                populationSize,
                eliteCount,
            });

            expect(result.success).toBe(false);

            if (!result.success) {
                expect(
                    result.error.issues.some(
                        (issue) => issue.path.includes('eliteCount'),
                    ),
                ).toBe(true);
            }
        },
    );
    it.each([
        [100, 99],
        [100, 0],
        [1, 0],
    ])(
        'accepts population size %i with elite count %i',
        (populationSize, eliteCount) => {
            const result = optimizationConfigurationSchema.safeParse({
                ...createOptimizationConfiguration(),
                populationSize,
                eliteCount,
            });

            expect(result.success).toBe(true);
        },
    );
});

describe('optimizationFormSchema', () => {
    it('accepts default form values', () => {
        const result = optimizationFormSchema.safeParse(
            createDefaultOptimizationFormValues(),
        );

        expect(result.success).toBe(true);
    });

    it('rejects unknown presets', () => {
        const result = optimizationFormSchema.safeParse({
            ...createDefaultOptimizationFormValues(),
            preset: 'UNKNOWN',
        });

        expect(result.success).toBe(false);
    });

    it('accepts customized preset configurations', () => {
        const result = optimizationFormSchema.safeParse({
            preset: 'BALANCED',
            configuration: {
                ...createOptimizationConfiguration(),
                populationSize: 200,
                randomSeed: 42,
            },
        });

        expect(result.success).toBe(true);
    });

    it('rejects invalid nested configurations', () => {
        const result = optimizationFormSchema.safeParse({
            preset: 'BALANCED',
            configuration: {
                ...createOptimizationConfiguration(),
                mutationProbability: 2,
            },
        });

        expect(result.success).toBe(false);
    });
});