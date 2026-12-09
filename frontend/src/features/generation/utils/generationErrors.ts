import { isAxiosError } from 'axios';

import { parseApiError } from '../../../api/errors/apiError';

import type {
    GenerationFailure,
} from '../types/generation';

export function toGenerationFailure(
    error: unknown,
    phase: GenerationFailure['phase'],
): GenerationFailure {
    const fallbackMessage =
        phase === 'saving'
            ? 'The planning configuration could not be saved.'
            : 'The schedule could not be generated.';

    const failure = parseApiError(error);

    let message = failure.message ?? fallbackMessage;

    if (failure.isTimeout) {
        message =
            'The server did not respond within the expected time. ' +
            'The operation may still be running.';
    } else if (
        isAxiosError(error) &&
        failure.status === null
    ) {
        message =
            'The server response could not be received. ' +
            'The operation may still be running.';
    } else if (failure.outcomeUnknown && failure.status !== null) {
        message =
            fallbackMessage +
            ' The operation status could not be confirmed.';
    }

    return {
        phase,
        message,
        status: failure.status,
        issues: failure.issues,
        outcomeUnknown: failure.outcomeUnknown,
    };
}