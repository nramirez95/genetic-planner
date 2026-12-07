import { isAxiosError } from 'axios';

import type {
    GenerationFailure,
    PlanningValidationIssueResponse,
} from '../types/generation';

interface ApiErrorBody {
    message?: string;
    errors?: PlanningValidationIssueResponse[];
}

export function toGenerationFailure(
    error: unknown,
    phase: GenerationFailure['phase'],
): GenerationFailure {
    const fallbackMessage =
        phase === 'saving'
            ? 'The planning configuration could not be saved.'
            : 'The schedule could not be generated.';

    if (!isAxiosError<ApiErrorBody>(error)) {
        return {
            phase,
            message: fallbackMessage,
            status: null,
            issues: [],
            outcomeUnknown: true,
        };
    }

    const status = error.response?.status ?? null;
    const data = error.response?.data;
    const isTimeout =
        error.code === 'ECONNABORTED' ||
        error.code === 'ETIMEDOUT';

    return {
        phase,

        message:
            isTimeout
                ? 'The server did not respond within the expected time. ' +
                'The operation may still be running.'
                : status === null
                    ? 'The server response could not be received. ' +
                    'The operation may still be running.'
                    : typeof data?.message === 'string'
                        ? data.message
                        : fallbackMessage,

        status,

        issues: Array.isArray(data?.errors)
            ? data.errors
            : [],

        outcomeUnknown:
            isTimeout ||
            status === null ||
            status >= 500 ||
            status === 408,
    };
}
