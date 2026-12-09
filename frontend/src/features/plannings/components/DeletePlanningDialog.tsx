import {
    Alert,
    Button,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogContentText,
    DialogTitle,
    Stack,
} from '@mui/material';

import type { PlanningSummary } from '../types/planning';

interface DeletePlanningDialogProps {
    planning: PlanningSummary | null;
    isDeleting: boolean;
    isChecking: boolean;
    requiresCheck: boolean;
    error: string | null;
    statusMessage: string | null;
    onClose: () => void;
    onConfirm: () => void;
    onCheck: () => void;
}

export function DeletePlanningDialog({
                                         planning,
                                         isDeleting,
                                         isChecking,
                                         requiresCheck,
                                         error,
                                         statusMessage,
                                         onClose,
                                         onConfirm,
                                         onCheck,
                                     }: DeletePlanningDialogProps) {
    const isBusy = isDeleting || isChecking;

    return (
        <Dialog
            open={Boolean(planning)}
            onClose={isBusy ? undefined : onClose}
            fullWidth
            maxWidth="xs"
            aria-labelledby="delete-planning-title"
            aria-describedby="delete-planning-description"
        >
            <DialogTitle id="delete-planning-title">
                Delete planning?
            </DialogTitle>

            <DialogContent>
                <Stack spacing={2}>
                    <DialogContentText id="delete-planning-description">
                        Are you sure you want to delete{' '}
                        <strong>{planning?.name}</strong>?
                        This action cannot be undone.
                    </DialogContentText>

                    {error && (
                        <Alert
                            severity={
                                requiresCheck ? 'warning' : 'error'
                            }
                        >
                            {error}
                        </Alert>
                    )}

                    {statusMessage && (
                        <Alert severity="info">
                            {statusMessage}
                        </Alert>
                    )}
                </Stack>
            </DialogContent>

            <DialogActions>
                <Button
                    onClick={onClose}
                    disabled={isBusy}
                >
                    {requiresCheck ? 'Close' : 'Cancel'}
                </Button>

                {requiresCheck ? (
                    <Button
                        variant="contained"
                        disabled={isBusy}
                        onClick={onCheck}
                        startIcon={
                            isChecking
                                ? <CircularProgress size={16} color="inherit" />
                                : undefined
                        }
                    >
                        {isChecking
                            ? 'Checking...'
                            : 'Check status'}
                    </Button>
                ) : (
                    <Button
                        variant="contained"
                        color="error"
                        disabled={isBusy}
                        onClick={onConfirm}
                        startIcon={
                            isDeleting
                                ? <CircularProgress size={16} color="inherit" />
                                : undefined
                        }
                    >
                        {isDeleting ? 'Deleting...' : 'Delete'}
                    </Button>
                )}
            </DialogActions>
        </Dialog>
    );
}