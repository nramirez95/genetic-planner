import type {
    OptimizationConfiguration,
    OptimizationFormValues,
    OptimizationPreset,
    OptimizationPresetDefinition,
} from '../types/optimization';

export const DEFAULT_OPTIMIZATION_PRESET: OptimizationPreset =
    'BALANCED';

export const OPTIMIZATION_PRESETS: Readonly<
    Record<OptimizationPreset, OptimizationPresetDefinition>
> = {
    FAST: {
        key: 'FAST',
        name: 'Fast',
        description:
            'Prioritize execution speed with a lower computational effort.',
        recommended: false,
        configuration: {
            populationSize: 50,
            generationLimit: 100,
            mutationProbability: 0.10,
            crossoverProbability: 0.70,
            eliteCount: 2,
            randomSeed: null,
        },
    },

    BALANCED: {
        key: 'BALANCED',
        name: 'Balanced',
        description:
            'Balance solution quality and execution time.',
        recommended: true,
        configuration: {
            populationSize: 100,
            generationLimit: 300,
            mutationProbability: 0.15,
            crossoverProbability: 0.80,
            eliteCount: 5,
            randomSeed: null,
        },
    },

    EXHAUSTIVE: {
        key: 'EXHAUSTIVE',
        name: 'Exhaustive',
        description:
            'Increase computational effort to search for better solutions.',
        recommended: false,
        configuration: {
            populationSize: 250,
            generationLimit: 1000,
            mutationProbability: 0.20,
            crossoverProbability: 0.85,
            eliteCount: 10,
            randomSeed: null,
        },
    },
};

export function createOptimizationConfiguration(
    preset: OptimizationPreset = DEFAULT_OPTIMIZATION_PRESET,
    randomSeed: number | null = null,
): OptimizationConfiguration {
    return {
        ...OPTIMIZATION_PRESETS[preset].configuration,
        randomSeed,
    };
}

export function createDefaultOptimizationFormValues():
    OptimizationFormValues {
    return {
        preset: DEFAULT_OPTIMIZATION_PRESET,
        configuration: createOptimizationConfiguration(),
    };
}

export function isCustomizedOptimizationConfiguration(
    preset: OptimizationPreset,
    configuration: OptimizationConfiguration,
): boolean {
    const defaults = OPTIMIZATION_PRESETS[preset].configuration;

    return (
        configuration.populationSize !== defaults.populationSize ||
        configuration.generationLimit !== defaults.generationLimit ||
        configuration.mutationProbability !== defaults.mutationProbability ||
        configuration.crossoverProbability !== defaults.crossoverProbability ||
        configuration.eliteCount !== defaults.eliteCount
    );
}