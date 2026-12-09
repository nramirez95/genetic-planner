
import { useState } from 'react';
import { useNavigate } from 'react-router';

import {
    Alert,
    Box,
    Button,
    Snackbar,
    Stack,
    Typography,
} from '@mui/material';

import { parseApiError } from '../api/errors/apiError';
import { planningsApi } from '../features/plannings/api/planningsApi';

import { useQueryClient } from '@tanstack/react-query';

import {
    planningQueryKeys,
} from '../features/plannings/hooks/usePlannings';

import {
    resultQueryKeys,
} from '../features/results/hooks/usePlanningResult';

import {
    AddOutlined,
    CalendarMonthOutlined,
} from '@mui/icons-material';

import { PlanningList } from '../features/plannings/components/PlanningList';
import { DeletePlanningDialog } from '../features/plannings/components/DeletePlanningDialog';

import {
    useDeletePlanning,
    usePlannings,
} from '../features/plannings/hooks/usePlannings';

import type { PlanningSummary } from '../features/plannings/types/planning';

import styles from './DashboardPage.module.css';

export default function DashboardPage() {
    const navigate = useNavigate();

    const {
        data: plannings = [],
        isPending,
        isError,
        refetch,
    } = usePlannings();

    const deletePlanning = useDeletePlanning();

    const queryClient = useQueryClient();

    const [isCheckingDeletion, setIsCheckingDeletion] =
        useState(false);

    const [deletionCheckMessage, setDeletionCheckMessage] =
        useState<string | null>(null);

    const deletionFailure = deletePlanning.isError
        ? parseApiError(deletePlanning.error)
        : null;

    const requiresDeletionCheck =
        deletionFailure?.outcomeUnknown ?? false;

    const isDeletionBusy =
        deletePlanning.isPending || isCheckingDeletion;

    const [planningToDelete, setPlanningToDelete] =
        useState<PlanningSummary | null>(null);

    const [notification, setNotification] = useState<string | null>(
        null
    );

    const handleCreate = () => {
        navigate('/planning/new');
    };

    const handleOpen = (id: string) => {
        navigate(`/planning/${encodeURIComponent(id)}`);
    };

    const handleViewResults = (id: string) => {
        navigate(
            `/planning/${encodeURIComponent(id)}/results`,
        );
    };

    const handleDeleteRequest = (planning: PlanningSummary) => {
        deletePlanning.reset();
        setDeletionCheckMessage(null);
        setPlanningToDelete(planning);
    };

    const handleDeleteCancel = () => {
        if (isDeletionBusy) {
            return;
        }

        setPlanningToDelete(null);
        setDeletionCheckMessage(null);
        deletePlanning.reset();

        void refetch();
    };

    const completeDeletion = () => {
        setPlanningToDelete(null);
        setDeletionCheckMessage(null);
        deletePlanning.reset();
        setNotification('Planning deleted successfully.');
    };

    const handleDeleteConfirm = async () => {
        if (
            !planningToDelete ||
            isDeletionBusy ||
            requiresDeletionCheck
        ) {
            return;
        }

        setDeletionCheckMessage(null);

        try {
            await deletePlanning.mutateAsync(planningToDelete.id);
            completeDeletion();
        } catch {
            // The mutation exposes the error to the dialog.
        }
    };

    const handleCheckDeletion = async () => {
        if (!planningToDelete || isDeletionBusy) {
            return;
        }

        const id = planningToDelete.id;

        setIsCheckingDeletion(true);
        setDeletionCheckMessage(null);

        try {
            await planningsApi.getById(id);

            deletePlanning.reset();

            setDeletionCheckMessage(
                'The planning still exists. You can try deleting it again.',
            );
        } catch (error) {
            const failure = parseApiError(error);

            if (failure.status === 404) {
                queryClient.setQueryData<PlanningSummary[]>(
                    planningQueryKeys.all,
                    (current) =>
                        current?.filter(
                            (planning) => planning.id !== id,
                        ),
                );

                queryClient.removeQueries({
                    queryKey: planningQueryKeys.detail(id),
                    exact: true,
                });

                queryClient.removeQueries({
                    queryKey: resultQueryKeys.detail(id),
                    exact: true,
                });

                completeDeletion();

                void queryClient.invalidateQueries({
                    queryKey: planningQueryKeys.all,
                });
            } else {
                setDeletionCheckMessage(
                    'The deletion status could not be confirmed. ' +
                    'Please check your connection and try again.',
                );
            }
        } finally {
            setIsCheckingDeletion(false);
        }
    };

    const handleRetry = () => {
        void refetch();
    };

    const deleteError = deletionFailure
        ? deletionFailure.outcomeUnknown
            ? 'The deletion outcome could not be confirmed. ' +
            'Check whether the planning still exists before trying again.'
            : deletionFailure.status === 409
                ? 'Another operation is in progress for this planning. ' +
                'Please wait and try again.'
                : 'We could not delete this planning. Please try again.'
        : null;

    return (
        <Box className={styles.dashboard}>
            <section className={styles.hero}>
                <Box className={styles.heroContent}>
                    <Box className={styles.heroText}>
                        <Typography
                            variant="h1"
                            component="h1"
                            className={styles.heroTitle}
                        >
                            Plan smarter, not harder.
                        </Typography>

                        <Typography
                            variant="body1"
                            className={styles.heroDescription}
                        >
                            Create, manage and optimize your planning
                            problems with genetic algorithms.
                        </Typography>

                        <Button
                            variant="contained"
                            className={styles.heroButton}
                            startIcon={<AddOutlined />}
                            onClick={handleCreate}
                        >
                            New Planning
                        </Button>
                    </Box>

                    <Box className={styles.heroDecoration} aria-hidden="true">
                        <CalendarMonthOutlined
                            className={styles.heroIcon}
                        />
                    </Box>
                </Box>
            </section>

            <section
                className={styles.planningsSection}
                aria-labelledby="plannings-heading"
            >
                <Box className={styles.sectionHeader}>
                    <Stack spacing={0.5}>
                        <Typography
                            id="plannings-heading"
                            variant="h4"
                            component="h2"
                        >
                            Your Plannings
                        </Typography>

                        <Typography variant="body2" color="text.secondary">
                            View and manage your existing planning problems.
                        </Typography>
                    </Stack>

                    {!isPending && !isError && (
                        <Typography
                            variant="body2"
                            color="text.secondary"
                            className={styles.planningCount}
                        >
                            {plannings.length}{' '}
                            {plannings.length === 1 ? 'planning' : 'plannings'}
                        </Typography>
                    )}
                </Box>

                <PlanningList
                    plannings={plannings}
                    isLoading={isPending}
                    isError={isError}
                    onRetry={handleRetry}
                    onCreate={handleCreate}
                    onOpen={handleOpen}
                    onViewResults={handleViewResults}
                    onDelete={handleDeleteRequest}
                />
            </section>

            <DeletePlanningDialog
                planning={planningToDelete}
                isDeleting={deletePlanning.isPending}
                isChecking={isCheckingDeletion}
                requiresCheck={requiresDeletionCheck}
                error={deleteError}
                statusMessage={deletionCheckMessage}
                onClose={handleDeleteCancel}
                onConfirm={() => {
                    void handleDeleteConfirm();
                }}
                onCheck={() => {
                    void handleCheckDeletion();
                }}
            />

            <Snackbar
                open={Boolean(notification)}
                autoHideDuration={4000}
                onClose={() => setNotification(null)}
                anchorOrigin={{
                    vertical: 'bottom',
                    horizontal: 'center',
                }}
            >
                <Alert
                    severity="success"
                    variant="filled"
                    onClose={() => setNotification(null)}
                >
                    {notification}
                </Alert>
            </Snackbar>
        </Box>
    );
}
