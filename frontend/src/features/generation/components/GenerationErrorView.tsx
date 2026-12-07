import {
    Alert,
    AlertTitle,
    Box,
    Button,
    Stack,
    Typography,
} from '@mui/material';

import type {
    GenerationFailure,
} from '../types/generation';

interface GenerationErrorViewProps {
    failure: GenerationFailure;
    onRetry: () => void;
    onRecover: () => void;
    onReturnToReview: () => void;
    onExit: () => void;
}

export default function GenerationErrorView({
                                                failure,
                                                onRetry,
                                                onRecover,
                                                onReturnToReview,
                                                onExit,
                                            }: GenerationErrorViewProps) {
    const requiresRecovery =
        failure.outcomeUnknown ||
        failure.status === 409;

    return (
        <Stack spacing={3}>
            <Alert
                severity={
                    failure.outcomeUnknown
                        ? 'warning'
                        : 'error'
                }
            >
                <AlertTitle>
                    {failure.phase === 'saving'
                        ? 'Configuration could not be saved'
                        : 'Schedule generation failed'}
                </AlertTitle>

                {failure.message}
            </Alert>

            {failure.issues.length > 0 && (
                <Box component="ul" sx={{ pl: 3, m: 0 }}>
                    {failure.issues.map((issue, index) => (
                        <Typography
                            component="li"
                            variant="body2"
                            key={`${issue.code}-${index}`}
                        >
                            {issue.message}
                        </Typography>
                    ))}
                </Box>
            )}

            <Typography color="text.secondary">
                Your planning configuration has been
                preserved in the wizard.
            </Typography>

            {requiresRecovery && (
                <Alert severity="info" variant="outlined">
                    Check the server state before repeating
                    the operation.
                </Alert>
            )}

            <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={2}
                sx={{ justifyContent: 'flex-end' }}
            >
                {!requiresRecovery && (
                    <Button
                        variant="outlined"
                        onClick={onReturnToReview}
                    >
                        Back to review
                    </Button>
                )}

                {requiresRecovery && (
                    <Button
                        variant="outlined"
                        color="inherit"
                        onClick={onExit}
                    >
                        Exit to dashboard
                    </Button>
                )}

                {requiresRecovery ? (
                    <Button
                        variant="contained"
                        onClick={onRecover}
                    >
                        Check server status
                    </Button>
                ) : (
                    <Button
                        variant="contained"
                        onClick={onRetry}
                    >
                        Try again
                    </Button>
                )}
            </Stack>
        </Stack>
    );
}