import { useState } from 'react';

import {
    Accordion,
    AccordionDetails,
    AccordionSummary,
    Alert,
    Box,
    Paper,
    Typography,
} from '@mui/material';

import ExpandMoreOutlinedIcon
    from '@mui/icons-material/ExpandMoreOutlined';

import SettingsOutlinedIcon
    from '@mui/icons-material/SettingsOutlined';

import {
    useFormContext,
    useWatch,
} from 'react-hook-form';

import {
    OPTIMIZATION_PRESETS,
    createOptimizationConfiguration,
    isCustomizedOptimizationConfiguration,
} from '../../optimization/constants/optimizationPresets';

import type {
    OptimizationPreset,
} from '../../optimization/types/optimization';

import {
    OptimizationPresetCard,
} from '../../optimization/components/OptimizationPresetCard';

import AdvancedOptimizationSettings
    from '../../optimization/components/AdvancedOptimizationSettings';

import type {
    AcademicWizardValues,
} from '../types/wizard';

import styles from '../components/PlanningWizard.module.css';

export default function OptimizationStep() {
    const [advancedExpanded, setAdvancedExpanded] =
        useState(false);

    const {
        control,
        setValue,
        clearErrors,
        formState: { errors },
    } = useFormContext<AcademicWizardValues>();

    const optimization = useWatch({
        control,
        name: 'optimization',
    });

    const { preset, configuration } = optimization;

    const customized =
        isCustomizedOptimizationConfiguration(
            preset,
            configuration,
        );

    const hasConfigurationErrors = Boolean(
        errors.optimization?.configuration,
    );

    const expanded =
        advancedExpanded || hasConfigurationErrors;

    function applyPreset(nextPreset: OptimizationPreset) {
        setValue(
            'optimization',
            {
                preset: nextPreset,
                configuration: createOptimizationConfiguration(
                    nextPreset,
                    configuration.randomSeed,
                ),
            },
            {
                shouldDirty: true,
                shouldTouch: true,
            },
        );

        clearErrors('optimization');
    }

    function handlePresetSelection(
        nextPreset: OptimizationPreset,
    ) {
        if (nextPreset === preset) {
            return;
        }

        applyPreset(nextPreset);
    }

    function handleReset() {
        applyPreset(preset);
    }

    const summaryItems = [
        {
            label: 'Population size',
            value: configuration.populationSize,
        },
        {
            label: 'Generation limit',
            value: configuration.generationLimit,
        },
        {
            label: 'Mutation probability',
            value: configuration.mutationProbability,
        },
        {
            label: 'Crossover probability',
            value: configuration.crossoverProbability,
        },
        {
            label: 'Elite count',
            value: configuration.eliteCount,
        },
        {
            label: 'Random seed',
            value: configuration.randomSeed ?? 'Random',
        },
    ];

    return (
        <Box className={styles.stepContent}>
            <Box>
                <Typography variant="h5" component="h2">
                    Optimization settings
                </Typography>

                <Typography color="text.secondary">
                    Configure how the genetic algorithm searches
                    for a suitable schedule.
                </Typography>
            </Box>

            <Box
                role="radiogroup"
                aria-label="Optimization preset"
                sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 2,
                }}
            >
                {Object.values(OPTIMIZATION_PRESETS).map(
                    (definition) => (
                        <OptimizationPresetCard
                            key={definition.key}
                            definition={definition}
                            selected={preset === definition.key}
                            onSelect={() =>
                                handlePresetSelection(
                                    definition.key,
                                )
                            }
                        />
                    ),
                )}
            </Box>

            <Paper
                variant="outlined"
                sx={{
                    p: 2.5,
                    bgcolor: 'action.hover',
                }}
            >
                <Box
                    sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 1,
                        mb: 2,
                    }}
                >
                    <Typography
                        variant="subtitle1"
                        sx={{ fontWeight: 600 }}
                    >
                        Current configuration
                    </Typography>

                    <Typography
                        variant="body2"
                        color="text.secondary"
                    >
                        {customized
                            ? 'Customized'
                            : OPTIMIZATION_PRESETS[preset].name}
                    </Typography>
                </Box>

                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: {
                            xs: 'repeat(2, minmax(0, 1fr))',
                            md: 'repeat(3, minmax(0, 1fr))',
                        },
                        gap: 2,
                    }}
                >
                    {summaryItems.map((item) => (
                        <Box key={item.label}>
                            <Typography
                                variant="caption"
                                color="text.secondary"
                                sx={{ display: 'block' }}
                            >
                                {item.label}
                            </Typography>

                            <Typography
                                variant="subtitle1"
                                sx={{ fontWeight: 600 }}
                            >
                                {typeof item.value === 'number' &&
                                !Number.isFinite(item.value)
                                    ? '—'
                                    : item.value}
                            </Typography>
                        </Box>
                    ))}
                </Box>
            </Paper>

            {hasConfigurationErrors && (
                <Alert severity="error">
                    Please correct the invalid optimization
                    parameters before continuing.
                </Alert>
            )}

            <Accordion
                expanded={expanded}
                onChange={(_, nextExpanded) =>
                    setAdvancedExpanded(nextExpanded)
                }
                disableGutters
                elevation={0}
                sx={{
                    border: '1px solid',
                    borderColor: 'divider',
                    borderRadius: '12px !important',
                    '&::before': {
                        display: 'none',
                    },
                }}
            >
                <AccordionSummary
                    id="optimization-advanced-header"
                    aria-controls="optimization-advanced-content"
                    expandIcon={<ExpandMoreOutlinedIcon />}
                >
                    <Box
                        sx={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1.5,
                        }}
                    >
                        <SettingsOutlinedIcon
                            fontSize="small"
                        />

                        <Typography
                            sx={{ fontWeight: 600 }}
                        >
                            Advanced configuration
                        </Typography>
                    </Box>
                </AccordionSummary>

                <AccordionDetails>
                    <AdvancedOptimizationSettings
                        customized={customized}
                        onReset={handleReset}
                    />
                </AccordionDetails>
            </Accordion>
        </Box>
    );
}