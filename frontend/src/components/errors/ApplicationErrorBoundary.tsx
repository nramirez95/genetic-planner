import {
    Component,
    type ErrorInfo,
    type ReactNode,
} from 'react';

import {
    Box,
    Button,
    Paper,
    Stack,
    Typography,
} from '@mui/material';

import {
    Error,
    HomeOutlined,
    RefreshOutlined,
} from '@mui/icons-material';

import styles from './ApplicationErrorBoundary.module.css';

interface ApplicationErrorBoundaryProps {
    children: ReactNode;
}

interface ApplicationErrorBoundaryState {
    hasError: boolean;
}

export class ApplicationErrorBoundary extends Component<
    ApplicationErrorBoundaryProps,
    ApplicationErrorBoundaryState
> {
    state: ApplicationErrorBoundaryState = {
        hasError: false,
    };

    static getDerivedStateFromError():
        ApplicationErrorBoundaryState {
        return {
            hasError: true,
        };
    }

    componentDidCatch(
        error: Error,
        errorInfo: ErrorInfo,
    ): void {
        if (import.meta.env.DEV) {
            console.error(
                'Unexpected application rendering error',
                error,
                errorInfo,
            );
        }
    }

    render(): ReactNode {
        if (!this.state.hasError) {
            return this.props.children;
        }

        return (
            <Box className={styles.container}>
                <Paper
                    variant="outlined"
                    className={styles.content}
                    role="alert"
                >
                    <Stack spacing={3}>
                        <Box className={styles.icon}>
                            <Error fontSize="large" />
                        </Box>

                        <Typography variant="h4" component="h1">
                            Something went wrong
                        </Typography>

                        <Typography color="text.secondary">
                            An unexpected error occurred while
                            displaying this page.
                        </Typography>

                        <Typography color="text.secondary">
                            Please reload the application or
                            return to the dashboard.
                            Unsaved changes may be lost.
                        </Typography>

                        <Stack
                            direction={{ xs: 'column', sm: 'row' }}
                            spacing={2}
                        >
                            <Button
                                variant="outlined"
                                startIcon={<HomeOutlined />}
                                onClick={() => {
                                    window.location.assign('/');
                                }}
                            >
                                Back to Dashboard
                            </Button>

                            <Button
                                variant="contained"
                                startIcon={<RefreshOutlined />}
                                onClick={() => {
                                    window.location.reload();
                                }}
                            >
                                Reload application
                            </Button>
                        </Stack>
                    </Stack>
                </Paper>
            </Box>
        );
    }
}