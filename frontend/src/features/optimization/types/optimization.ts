export type OptimizationPreset =
    | 'FAST'
    | 'BALANCED'
    | 'EXHAUSTIVE';

export interface OptimizationConfiguration {
    populationSize: number;
    generationLimit: number;
    mutationProbability: number;
    crossoverProbability: number;
    eliteCount: number;
    randomSeed: number | null;
}

export interface OptimizationPresetDefinition {
    key: OptimizationPreset;
    name: string;
    description: string;
    recommended: boolean;
    configuration: Readonly<OptimizationConfiguration>;
}

export interface OptimizationFormValues {
    preset: OptimizationPreset;
    configuration: OptimizationConfiguration;
}