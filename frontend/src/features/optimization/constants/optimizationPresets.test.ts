import { describe, expect, it } from 'vitest';

import {
    createDefaultOptimizationFormValues,
    createOptimizationConfiguration,
    DEFAULT_OPTIMIZATION_PRESET,
    isCustomizedOptimizationConfiguration,
    OPTIMIZATION_PRESETS,
} from './optimizationPresets';

import type {
    OptimizationPreset,
} from '../types/optimization';

describe('optimizationPresets', () => {
    it('uses BALANCED as the default preset', () => {
        expect(DEFAULT_OPTIMIZATION_PRESET).toBe('BALANCED');
    });

    it.each([
        ['FAST', 50, 100, 0.10, 0.70, 2],
        ['BALANCED', 100, 300, 0.15, 0.80, 5],
        ['EXHAUSTIVE', 250, 1000, 0.20, 0.85, 10],
    ] as const)(
        'defines the expected configuration for %s',
        (
            preset,
            populationSize,
            generationLimit,
            mutationProbability,
            crossoverProbability,
            eliteCount,
        ) => {
            expect(
                OPTIMIZATION_PRESETS[preset].configuration,
            ).toEqual({
                populationSize,
                generationLimit,
                mutationProbability,
                crossoverProbability,
                eliteCount,
                randomSeed: null,
            });
        },
    );

    it('creates default optimization form values', () => {
        expect(
            createDefaultOptimizationFormValues(),
        ).toEqual({
            preset: 'BALANCED',
            configuration:
            OPTIMIZATION_PRESETS.BALANCED.configuration,
        });
    });

    it('creates independent configuration instances', () => {
        const first = createOptimizationConfiguration();
        const second = createOptimizationConfiguration();

        first.populationSize = 500;

        expect(second.populationSize).toBe(100);
        expect(
            OPTIMIZATION_PRESETS.BALANCED.configuration.populationSize,
        ).toBe(100);
    });

    it.each<OptimizationPreset>([
        'FAST',
        'BALANCED',
        'EXHAUSTIVE',
    ])(
        'does not consider the original %s preset customized',
        (preset) => {
            expect(
                isCustomizedOptimizationConfiguration(
                    preset,
                    createOptimizationConfiguration(preset),
                ),
            ).toBe(false);
        },
    );

    it.each([
        ['populationSize', 200],
        ['generationLimit', 500],
        ['mutationProbability', 0.25],
        ['crossoverProbability', 0.90],
        ['eliteCount', 8],
    ] as const)(
        'detects customization of %s',
        (field, value) => {
            const configuration =
                createOptimizationConfiguration();

            expect(
                isCustomizedOptimizationConfiguration(
                    'BALANCED',
                    {
                        ...configuration,
                        [field]: value,
                    },
                ),
            ).toBe(true);
        },
    );

    it('does not consider a random seed a preset customization', () => {
        const configuration =
            createOptimizationConfiguration('BALANCED', 42);

        expect(
            isCustomizedOptimizationConfiguration(
                'BALANCED',
                configuration,
            ),
        ).toBe(false);
    });

    it('preserves the random seed when changing presets', () => {
        const current =
            createOptimizationConfiguration('BALANCED', 42);

        const updated =
            createOptimizationConfiguration(
                'FAST',
                current.randomSeed,
            );

        expect(updated).toEqual({
            ...OPTIMIZATION_PRESETS.FAST.configuration,
            randomSeed: 42,
        });
    });

    it('preserves the random seed when restoring preset defaults', () => {
        const customized = {
            ...createOptimizationConfiguration('BALANCED', 42),
            populationSize: 200,
        };

        const restored =
            createOptimizationConfiguration(
                'BALANCED',
                customized.randomSeed,
            );

        expect(restored.populationSize).toBe(100);
        expect(restored.randomSeed).toBe(42);

        expect(
            isCustomizedOptimizationConfiguration(
                'BALANCED',
                restored,
            ),
        ).toBe(false);
    });

    it('restores the original preset configuration', () => {
        const configuration =
            createOptimizationConfiguration('FAST');

        configuration.populationSize = 150;

        const restored =
            createOptimizationConfiguration('FAST');

        expect(restored.populationSize).toBe(50);

        expect(
            isCustomizedOptimizationConfiguration(
                'FAST',
                restored,
            ),
        ).toBe(false);
    });
});