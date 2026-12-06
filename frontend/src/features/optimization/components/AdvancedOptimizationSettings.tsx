import {
    Box,
    Button,
    TextField,
    Typography,
} from '@mui/material';

import RestartAltOutlinedIcon
    from '@mui/icons-material/RestartAltOutlined';

import {
    Controller,
    useFormContext,
} from 'react-hook-form';

import type {
    AcademicWizardValues,
} from '../../wizard/types/wizard';

import type {
    OptimizationConfiguration,
} from '../types/optimization';

interface AdvancedOptimizationSettingsProps {
    customized: boolean;
    onReset: () => void;
}

interface NumericFieldDefinition {
    key: keyof OptimizationConfiguration;
    label: string;
    description: string;
    min?: number;
    max?: number;
    step: number;
    optional?: boolean;
}

const numericFields: NumericFieldDefinition[] = [
    {
        key: 'populationSize',
        label: 'Population size',
        description:
            'Number of individuals in each generation.',
        min: 1,
        step: 1,
    },
    {
        key: 'generationLimit',
        label: 'Generation limit',
        description:
            'Maximum number of generations.',
        min: 1,
        step: 1,
    },
    {
        key: 'mutationProbability',
        label: 'Mutation probability',
        description:
            'Probability of applying mutation, between 0 and 1.',
        min: 0,
        max: 1,
        step: 0.01,
    },
    {
        key: 'crossoverProbability',
        label: 'Crossover probability',
        description:
            'Probability of applying crossover, between 0 and 1.',
        min: 0,
        max: 1,
        step: 0.01,
    },
    {
        key: 'eliteCount',
        label: 'Elite count',
        description:
            'Number of elite individuals preserved between generations.',
        min: 0,
        step: 1,
    },
    {
        key: 'randomSeed',
        label: 'Random seed',
        description:
            'Optional seed for reproducible optimization runs.',
        step: 1,
        optional: true,
    },
];

export default function AdvancedOptimizationSettings({
                                                         customized,
                                                         onReset,
                                                     }: AdvancedOptimizationSettingsProps) {
    const {
        control,
        clearErrors,
    } = useFormContext<AcademicWizardValues>();

    return (
        <Box
            sx={{
                display: 'flex',
                flexDirection: 'column',
                gap: 3,
            }}
        >
            <Typography
                variant="body2"
                color="text.secondary"
            >
                Fine-tune the genetic algorithm parameters.
                The selected preset provides the initial values.
            </Typography>

            <Box
                sx={{
                    display: 'grid',
                    gridTemplateColumns: {
                        xs: '1fr',
                        md: 'repeat(2, minmax(0, 1fr))',
                    },
                    gap: 3,
                }}
            >
                {numericFields.map((definition) => {
                    const name =
                        `optimization.configuration.${definition.key}` as const;

                    return (
                        <Controller
                            key={definition.key}
                            name={name}
                            control={control}
                            render={({ field, fieldState }) => (
                                <TextField
                                    name={field.name}
                                    inputRef={field.ref}
                                    onBlur={field.onBlur}
                                    label={definition.label}
                                    type="number"
                                    fullWidth
                                    required={!definition.optional}
                                    value={
                                        field.value === null ||
                                        !Number.isFinite(field.value)
                                            ? ''
                                            : field.value
                                    }
                                    onChange={(event) => {
                                        const rawValue =
                                            event.target.value;

                                        const value =
                                            rawValue.trim() === ''
                                                ? definition.optional
                                                    ? null
                                                    : NaN
                                                : Number(rawValue);

                                        field.onChange(value);

                                        clearErrors(name);

                                        if (
                                            definition.key ===
                                            'populationSize'
                                        ) {
                                            clearErrors(
                                                'optimization.configuration.eliteCount',
                                            );
                                        }
                                    }}
                                    error={Boolean(fieldState.error)}
                                    helperText={
                                        fieldState.error?.message ??
                                        definition.description
                                    }
                                    slotProps={{
                                        htmlInput: {
                                            min: definition.min,
                                            max: definition.max,
                                            step: definition.step,
                                        },
                                        inputLabel: {
                                            shrink: true,
                                        },
                                    }}
                                />
                            )}
                        />
                    );
                })}
            </Box>

            <Box
                sx={{
                    display: 'flex',
                    justifyContent: 'flex-end',
                }}
            >
                <Button
                    type="button"
                    variant="outlined"
                    startIcon={<RestartAltOutlinedIcon />}
                    onClick={onReset}
                    disabled={!customized}
                >
                    Reset to preset defaults
                </Button>
            </Box>
        </Box>
    );
}