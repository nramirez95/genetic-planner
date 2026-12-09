import { describe, expect, it } from 'vitest';

import { parseApiError } from './apiError';

function httpError(status: number, data: unknown) {
    return {
        isAxiosError: true,
        response: { status, data },
    };
}

describe('parseApiError', () => {
    it('preserves functional validation messages', () => {
        const failure = parseApiError(
            httpError(400, {
                message: 'Invalid planning.',
            }),
        );

        expect(failure.message).toBe('Invalid planning.');
        expect(failure.status).toBe(400);
        expect(failure.outcomeUnknown).toBe(false);
    });

    it('discards internal server error messages', () => {
        const failure = parseApiError(
            httpError(500, {
                message: 'org.hibernate.exception.DatabaseError',
                errors: [{
                    code: 'INTERNAL',
                    message: 'SQL connection details',
                }],
            }),
        );

        expect(failure.message).toBeNull();
        expect(failure.issues).toEqual([]);
        expect(failure.outcomeUnknown).toBe(true);
    });

    it('preserves valid structured issues', () => {
        const issue = {
            code: 'UNKNOWN_RESOURCE',
            message: 'Unknown resource.',
            entityType: 'Constraint',
            entityId: 'constraint-1',
            field: 'resourceIds',
        };

        const failure = parseApiError(
            httpError(400, { errors: [issue] }),
        );

        expect(failure.issues).toEqual([issue]);
    });

    it('discards malformed validation issues', () => {
        const failure = parseApiError(
            httpError(400, {
                errors: [
                    null,
                    'Invalid',
                    {},
                    { code: 123, message: 'Invalid' },
                    { code: 'ERROR', message: {} },
                ],
            }),
        );

        expect(failure.issues).toEqual([]);
    });

    it('normalizes optional issue fields', () => {
        const failure = parseApiError(
            httpError(400, {
                errors: [{
                    code: 'ERROR',
                    message: 'Invalid configuration.',
                }],
            }),
        );

        expect(failure.issues).toEqual([{
            code: 'ERROR',
            message: 'Invalid configuration.',
            entityType: null,
            entityId: null,
            field: null,
        }]);
    });

    it('handles non-object response bodies', () => {
        const failure = parseApiError(
            httpError(400, '<html>Error</html>'),
        );

        expect(failure.message).toBeNull();
        expect(failure.issues).toEqual([]);
    });

    it('handles unexpected JavaScript errors', () => {
        const failure = parseApiError(
            new Error('Technical information'),
        );

        expect(failure.message).toBeNull();
        expect(failure.status).toBeNull();
        expect(failure.outcomeUnknown).toBe(true);
    });

    it('detects network errors', () => {
        const failure = parseApiError({
            isAxiosError: true,
        });

        expect(failure.status).toBeNull();
        expect(failure.outcomeUnknown).toBe(true);
    });

    it.each(['ECONNABORTED', 'ETIMEDOUT'])(
        'detects timeout %s',
        (code) => {
            const failure = parseApiError({
                isAxiosError: true,
                code,
            });

            expect(failure.isTimeout).toBe(true);
            expect(failure.outcomeUnknown).toBe(true);
        },
    );

    it('preserves conflict status', () => {
        const failure = parseApiError(
            httpError(409, {
                message: 'Another operation is in progress.',
            }),
        );

        expect(failure.status).toBe(409);
        expect(failure.outcomeUnknown).toBe(false);
    });

    it('treats HTTP 408 as an uncertain outcome', () => {
        const failure = parseApiError(
            httpError(408, {
                message: 'Request timeout',
            }),
        );

        expect(failure.outcomeUnknown).toBe(true);
        expect(failure.message).toBeNull();
    });
});