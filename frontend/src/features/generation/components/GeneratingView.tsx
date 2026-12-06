import {
    Box,
    Chip,
    CircularProgress,
    Paper,
    Stack,
    Typography,
} from '@mui/material';

import type {
    OptimizationFormValues,
} from '../../optimization/types/optimization';

import {
    isCustomizedOptimizationConfiguration,
} from '../../optimization/constants/optimizationPresets';

import type {
    GenerationPhase,
} from '../types/generation';

interface GeneratingViewProps {
    phase: GenerationPhase;
    optimization: OptimizationFormValues;
}

export default function GeneratingView({
                                           phase,
                                           optimization,
                                       }: GeneratingViewProps) {
    const { preset, configuration } = optimization;

    const customized =
        isCustomizedOptimizationConfiguration(
            preset,
            configuration,
        );

    const description =
        phase === 'saving'
            ? 'Saving your planning configuration...'
            : phase === 'recovering'
                ? 'Checking the current server state...'
                : 'Optimising your schedule...';

    return (
        <Stack
            spacing={3}
            sx={{
                alignItems: 'center',
                textAlign: 'center',
                py: 3,
            }}
            role="status"
            aria-live="polite"
            aria-busy="true"
        >
            <CircularProgress
                size={64}
                thickness={4}
                aria-label={description}
            />

            <Typography
                variant="h4"
                component="h2"
            >
                Generating Schedule
            </Typography>

            <Typography sx={{ fontWeight: 600 }}>
                {description}
            </Typography>

            <Typography color="text.secondary">
                {phase === 'generating'
                    ? 'Genetic Planner is evaluating candidate schedules and searching for the best solution.'
                    : 'Genetic Planner is communicating with the server.'}
            </Typography>

            <Paper
                variant="outlined"
                sx={{
                    p: 3,
                    width: '100%',
                    borderRadius: 3,
                }}
            >
                <Stack spacing={2}>
                    <Typography
                        variant="body2"
                        color="text.secondary"
                    >
                        Optimization mode
                    </Typography>

                    <Stack
                        direction="row"
                        spacing={1}
                        sx={{
                            justifyContent: 'center',
                            alignItems: 'center',
                        }}
                    >
                        <Typography
                            variant="h5"
                            color="info.main"
                        >
                            {preset}
                        </Typography>

                        {customized && (
                            <Chip
                                label="Customized"
                                size="small"
                            />
                        )}
                    </Stack>

                    <Box
                        sx={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 1fr',
                            gap: 2,
                        }}
                    >
                        <Box>
                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                Population size
                            </Typography>

                            <Typography variant="h5">
                                {configuration.populationSize}
                            </Typography>
                        </Box>

                        <Box>
                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                Generation limit
                            </Typography>

                            <Typography variant="h5">
                                {configuration.generationLimit}
                            </Typography>
                        </Box>
                    </Box>
                </Stack>
            </Paper>

            <Typography
                variant="body2"
                color="text.secondary"
            >
                Please keep this page open.
            </Typography>
        </Stack>
    );
}