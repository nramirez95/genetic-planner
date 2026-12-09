import React from 'react';
import ReactDOM from 'react-dom/client';

import { BrowserRouter } from 'react-router';
import {
    QueryClient,
    QueryClientProvider,
} from '@tanstack/react-query';

import {
    CssBaseline,
    ThemeProvider,
} from '@mui/material';

import App from './App';
import theme from './theme/theme';
import {parseApiError} from "./api/errors/apiError.ts";
import {ApplicationErrorBoundary} from "./components/errors/ApplicationErrorBoundary.tsx";

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            networkMode: 'always',

            retry: (failureCount, error) => {
                const { status } = parseApiError(error);

                if (
                    status !== null &&
                    status >= 400 &&
                    status < 500 &&
                    status !== 408 &&
                    status !== 429
                ) {
                    return false;
                }

                return failureCount < 1;
            },

            refetchOnWindowFocus: false,
        },

        mutations: {
            networkMode: 'always',
            retry: false,
        },
    },
});

ReactDOM.createRoot(
    document.getElementById('root')!,
).render(
    <React.StrictMode>
        <QueryClientProvider client={queryClient}>
            <ThemeProvider theme={theme}>
                <CssBaseline />

                <ApplicationErrorBoundary>
                    <BrowserRouter>
                        <App />
                    </BrowserRouter>
                </ApplicationErrorBoundary>

            </ThemeProvider>
        </QueryClientProvider>
    </React.StrictMode>,
);