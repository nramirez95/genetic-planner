import {
    Alert,
    AlertTitle,
    Box,
    Button,
    CircularProgress,
    Paper,
    Stack,
    Typography,
} from '@mui/material';

import {
    useNavigate,
    useParams,
} from 'react-router';

import { isAxiosError } from 'axios';

import {
    usePlanning,
} from '../features/plannings/hooks/usePlannings';

import {
    usePlanningResult,
} from '../features/results/hooks/usePlanningResult';
import {ScheduleVisualization} from "../features/results/components/ScheduleVisualization.tsx";

interface MetricProps {
    label: string;
    value: string | number;
}

function Metric({ label, value }: MetricProps) {
    return (
        <Paper
            variant="outlined"
            sx={{ p: 3, borderRadius: 3 }}
        >
            <Typography
                variant="body2"
                color="text.secondary"
            >
                {label}
            </Typography>

            <Typography variant="h4" sx={{ mt: 1 }}>
                {value}
            </Typography>
        </Paper>
    );
}

export default function ResultsPage() {
    const { id = '' } = useParams();
    const navigate = useNavigate();

    const planning = usePlanning(id);
    const resultQuery = usePlanningResult(id);

    function backToDashboard() {
        navigate('/');
    }

    if (!id) {
        return (
            <Alert severity="error">
                Missing planning identifier.
            </Alert>
        );
    }

    if (resultQuery.isPending) {
        return (
            <Stack
                spacing={2}
                sx={{
                    alignItems: 'center',
                    py: 8,
                }}
                role="status"
            >
                <CircularProgress />

                <Typography color="text.secondary">
                    Loading planning results...
                </Typography>
            </Stack>
        );
    }

    if (resultQuery.isError) {
        const notFound =
            isAxiosError(resultQuery.error) &&
            resultQuery.error.response?.status === 404;

        return (
            <Stack spacing={3}>
                <Alert
                    severity={
                        notFound ? 'info' : 'error'
                    }
                >
                    <AlertTitle>
                        {notFound
                            ? 'No result available'
                            : 'Results could not be loaded'}
                    </AlertTitle>

                    {notFound
                        ? 'This planning has no available optimization result.'
                        : 'Please check your connection and try again.'}
                </Alert>

                <Stack direction="row" spacing={2}>
                    <Button
                        variant="outlined"
                        onClick={backToDashboard}
                    >
                        Back to Dashboard
                    </Button>

                    <Button
                        variant="contained"
                        disabled={resultQuery.isFetching}
                        onClick={() => {
                            void resultQuery.refetch();
                        }}
                    >
                        Try again
                    </Button>
                </Stack>
            </Stack>
        );
    }

    const result = resultQuery.data;

    const hardViolations = result.constraintResults
        .filter((constraint) => constraint.type === 'HARD')
        .reduce(
            (total, constraint) =>
                total + constraint.violations,
            0,
        );

    const softViolations = result.constraintResults
        .filter((constraint) => constraint.type === 'SOFT')
        .reduce(
            (total, constraint) =>
                total + constraint.violations,
            0,
        );

    return (
        <Stack spacing={3}>
            <Box>
                <Typography variant="h4">
                    {planning.data?.name ?? 'Planning results'}
                </Typography>

                <Typography color="text.secondary">
                    Optimization results
                </Typography>
            </Box>

            <Alert
                severity={
                    result.feasible ? 'success' : 'warning'
                }
            >
                <AlertTitle>
                    {result.feasible
                        ? 'Feasible schedule'
                        : 'Infeasible schedule'}
                </AlertTitle>

                {result.feasible
                    ? 'The generated schedule satisfies all enabled hard constraints.'
                    : 'No feasible schedule was found. The best solution obtained is available for review.'}
            </Alert>

            <Box
                sx={{
                    display: 'grid',
                    gridTemplateColumns: {
                        xs: '1fr',
                        sm: 'repeat(2, 1fr)',
                        lg: 'repeat(3, 1fr)',
                    },
                    gap: 2,
                }}
            >
                <Metric
                    label="Fitness"
                    value={result.fitness}
                />

                <Metric
                    label="Execution time"
                    value={
                        `${(result.executionTimeMillis / 1000).toFixed(2)} s`
                    }
                />

                <Metric
                    label="HARD violations"
                    value={hardViolations}
                />

                <Metric
                    label="SOFT violations"
                    value={softViolations}
                />

                <Metric
                    label="Soft penalty"
                    value={result.softPenalty}
                />

                <Metric
                    label="Generations executed"
                    value={result.generationsExecuted}
                />

                <Metric
                    label="Assignments"
                    value={result.assignments.length}
                />
            </Box>

            <Typography color="text.secondary">
                The optimization result has been saved.
            </Typography>

            <ScheduleVisualization
                assignments={result.assignments}
                constraintResults={result.constraintResults}
                constraints={planning.data?.constraints}
            />

            <Box>
                <Button
                    variant="outlined"
                    onClick={backToDashboard}
                >
                    Back to Dashboard
                </Button>
            </Box>
        </Stack>
    );
}