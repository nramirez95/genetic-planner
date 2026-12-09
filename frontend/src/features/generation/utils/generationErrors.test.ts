import {
    describe,
    expect,
    it,
} from 'vitest';

import {
    toGenerationFailure,
} from './generationErrors';

function createHttpError(
    status: number,
    data: unknown,
) {
    return {
        isAxiosError: true,
        response: {
            status,
            data,
        },
    };
}

describe('Generation error handling', () => {
    it('preserves backend validation messages', () => {
        const issue = {
            code: 'NO_POSSIBLE_TIME_SLOT',
            message: 'Activity has no possible time slot.',
            entityType: 'Activity',
            entityId: 'lesson-1',
            field: 'allowedTimeSlotIds',
        };

        const failure = toGenerationFailure(
            createHttpError(400, {
                message: 'Invalid planning problem.',
                errors: [issue],
            }),
            'generating',
        );

        expect(failure).toEqual({
            phase: 'generating',
            message: 'Invalid planning problem.',
            status: 400,
            issues: [issue],
            outcomeUnknown: false,
        });
    });

    it('identifies an unknown outcome after a network error', () => {
        const failure = toGenerationFailure(
            {
                isAxiosError: true,
                message: 'Network Error',
            },
            'saving',
        );

        expect(failure.status).toBeNull();
        expect(failure.outcomeUnknown).toBe(true);
        expect(failure.phase).toBe('saving');
    });

    it('treats server errors as potentially ambiguous', () => {
        const failure = toGenerationFailure(
            createHttpError(500, {
                message: 'Internal server error',
            }),
            'generating',
        );

        expect(failure.status).toBe(500);
        expect(failure.outcomeUnknown).toBe(true);
    });

    it('preserves conflict responses', () => {
        const failure = toGenerationFailure(
            createHttpError(409, {
                message: 'Planning already exists.',
            }),
            'saving',
        );

        expect(failure.status).toBe(409);
        expect(failure.outcomeUnknown).toBe(false);
    });

    it('handles unexpected errors', () => {
        const failure = toGenerationFailure(
            new Error('Unexpected error'),
            'generating',
        );

        expect(failure.message).toBe(
            'The schedule could not be generated.',
        );

        expect(failure.issues).toEqual([]);
        expect(failure.outcomeUnknown).toBe(true);
    });

    it('handles missing backend error messages', () => {
        const failure = toGenerationFailure(
            createHttpError(400, {}),
            'saving',
        );

        expect(failure.message).toBe(
            'The planning configuration could not be saved.',
        );
    });

    it.each([
        'ECONNABORTED',
        'ETIMEDOUT',
    ])(
        'treats timeout %s as an unknown outcome',
        (code) => {
            const failure = toGenerationFailure(
                {
                    isAxiosError: true,
                    code,
                    message: 'Request timeout',
                },
                'generating',
            );

            expect(failure.status).toBeNull();

            expect(failure.outcomeUnknown).toBe(true);

            expect(failure.phase).toBe('generating');

            expect(failure.message).toBe(
                'The server did not respond within the expected time. ' +
                'The operation may still be running.',
            );
        },
    );

    it('does not expose internal server error details', () => {
        const failure = toGenerationFailure(
            createHttpError(500, {
                message: 'org.postgresql.util.PSQLException',
                errors: [{
                    code: 'INTERNAL',
                    message: 'Database connection details',
                }],
            }),
            'saving',
        );

        expect(failure.message).not.toContain('postgresql');
        expect(failure.issues).toEqual([]);
        expect(failure.outcomeUnknown).toBe(true);
    });

    it('ignores malformed backend validation issues', () => {
        const failure = toGenerationFailure(
            createHttpError(400, {
                message: 'Invalid configuration.',
                errors: [null, {}, 'Unexpected value'],
            }),
            'saving',
        );

        expect(failure.message).toBe('Invalid configuration.');
        expect(failure.issues).toEqual([]);
        expect(failure.outcomeUnknown).toBe(false);
    });
});