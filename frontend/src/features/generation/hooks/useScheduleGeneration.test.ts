// @vitest-environment jsdom

import {
    act,
    renderHook,
} from '@testing-library/react';

import {
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import type {
    AcademicPlanningRequest,
} from '../../plannings/types/academicPlanning';

import { useScheduleGeneration } from './useScheduleGeneration';

const mocks = vi.hoisted(() => ({
    navigate: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    generate: vi.fn(),
    getStatus: vi.fn(),
    getResult: vi.fn(),
    setQueryData: vi.fn(),
    invalidateQueries: vi.fn(),
}));

vi.mock('react-router', () => ({
    useNavigate: () => mocks.navigate,
}));

vi.mock('@tanstack/react-query', () => ({
    useQueryClient: () => ({
        setQueryData: mocks.setQueryData,
        invalidateQueries: mocks.invalidateQueries,
    }),
}));

vi.mock(
    '../../plannings/hooks/usePlannings',
    () => ({
        planningQueryKeys: {
            all: ['plannings'],
            detail: (id: string) => ['plannings', id],
        },

        useCreateAcademicPlanning: () => ({
            mutateAsync: mocks.create,
        }),

        useUpdateAcademicPlanning: () => ({
            mutateAsync: mocks.update,
        }),
    }),
);

vi.mock('./useGenerateSchedule', () => ({
    useGenerateSchedule: () => ({
        mutateAsync: mocks.generate,
    }),
}));

vi.mock('../api/generationApi', () => ({
    generationApi: {
        getStatus: mocks.getStatus,
    },
}));

vi.mock('../../results/api/resultsApi', () => ({
    resultsApi: {
        getByPlanningId: mocks.getResult,
    },
}));

vi.mock(
    '../../results/hooks/usePlanningResult',
    () => ({
        resultQueryKeys: {
            detail: (id: string) => [
                'planning-results',
                id,
            ],
        },
    }),
);

const PLANNING_ID = 'recovery-test-planning';

function createRequest(
    name = 'Recovery test planning',
): AcademicPlanningRequest {
    return {
        id: PLANNING_ID,
        name,
    } as AcademicPlanningRequest;
}

function networkError() {
    return {
        isAxiosError: true,
        code: 'ERR_NETWORK',
        message: 'Network Error',
    };
}

function timeoutError() {
    return {
        isAxiosError: true,
        code: 'ECONNABORTED',
        message: 'Request timeout',
    };
}

function conflictError() {
    return {
        isAxiosError: true,
        response: {
            status: 409,
            data: {
                message: 'Planning operation conflict.',
            },
        },
    };
}

function serverStatus(status: string) {
    return {
        planningId: PLANNING_ID,
        status,
    };
}

beforeEach(() => {
    vi.resetAllMocks();

    mocks.create.mockResolvedValue(undefined);
    mocks.update.mockResolvedValue(undefined);
    mocks.generate.mockResolvedValue(undefined);
    mocks.invalidateQueries.mockResolvedValue(undefined);
});

describe('Schedule generation workflow', () => {
    it('saves and generates a new planning', async () => {
        const { result } = renderHook(
            () => useScheduleGeneration(),
        );

        const request = createRequest();

        await act(async () => {
            await result.current.start(request);
        });

        expect(mocks.create).toHaveBeenCalledTimes(1);

        expect(mocks.create).toHaveBeenCalledWith(
            request,
        );

        expect(mocks.update).not.toHaveBeenCalled();

        expect(mocks.generate).toHaveBeenCalledTimes(1);

        expect(mocks.generate).toHaveBeenCalledWith(
            PLANNING_ID,
        );

        expect(mocks.navigate).toHaveBeenCalledWith(
            `/planning/${PLANNING_ID}/results`,
        );

        expect(result.current.phase).toBe('idle');
        expect(result.current.failure).toBeNull();
    });

    it('prevents duplicate execution while saving', async () => {
        const { result } = renderHook(
            () => useScheduleGeneration(),
        );

        let resolveCreate!: () => void;

        mocks.create.mockImplementationOnce(
            () => new Promise<void>((resolve) => {
                resolveCreate = resolve;
            }),
        );

        const request = createRequest();

        let firstExecution!: Promise<void>;

        await act(async () => {
            firstExecution =
                result.current.start(request);
        });

        expect(result.current.phase).toBe('saving');

        await act(async () => {
            await result.current.start(request);
        });

        expect(mocks.create).toHaveBeenCalledTimes(1);

        expect(mocks.generate).not.toHaveBeenCalled();

        await act(async () => {
            resolveCreate();
            await firstExecution;
        });

        expect(mocks.generate).toHaveBeenCalledTimes(1);
        expect(mocks.navigate).toHaveBeenCalledTimes(1);
    });
});

describe('Planning persistence recovery', () => {
    it('preserves the request after a network error', async () => {
        mocks.create.mockRejectedValueOnce(
            networkError(),
        );

        const { result } = renderHook(
            () => useScheduleGeneration(),
        );

        await act(async () => {
            await result.current.start(
                createRequest(),
            );
        });

        expect(result.current.phase).toBe('error');

        expect(result.current.failure).toMatchObject({
            phase: 'saving',
            outcomeUnknown: true,
        });

        expect(mocks.generate).not.toHaveBeenCalled();
        expect(mocks.navigate).not.toHaveBeenCalled();
    });

    it('allows explicit retry when planning was not saved', async () => {
        mocks.create.mockRejectedValueOnce(
            networkError(),
        );

        mocks.getStatus.mockResolvedValueOnce(
            serverStatus('NOT_FOUND'),
        );

        const { result } = renderHook(
            () => useScheduleGeneration(),
        );

        const request = createRequest();

        await act(async () => {
            await result.current.start(request);
        });

        await act(async () => {
            await result.current.recover();
        });

        expect(result.current.phase).toBe('idle');
        expect(result.current.failure).toBeNull();

        expect(mocks.create).toHaveBeenCalledTimes(1);
        expect(mocks.generate).not.toHaveBeenCalled();

        await act(async () => {
            await result.current.start(request);
        });

        expect(mocks.create).toHaveBeenCalledTimes(2);
        expect(mocks.update).not.toHaveBeenCalled();
        expect(mocks.generate).toHaveBeenCalledTimes(1);
    });

    it('treats a save timeout as an unknown outcome', async () => {
        mocks.create.mockRejectedValueOnce(
            timeoutError(),
        );

        const { result } = renderHook(
            () => useScheduleGeneration(),
        );

        await act(async () => {
            await result.current.start(
                createRequest(),
            );
        });

        expect(result.current.phase).toBe('error');

        expect(result.current.failure).toMatchObject({
            phase: 'saving',
            outcomeUnknown: true,
        });

        expect(mocks.generate).not.toHaveBeenCalled();
    });

    it('does not overwrite an existing planning after a conflict', async () => {
        mocks.create.mockRejectedValueOnce(
            conflictError(),
        );

        mocks.getStatus.mockResolvedValueOnce(
            serverStatus('NOT_STARTED'),
        );

        const { result } = renderHook(
            () => useScheduleGeneration(),
        );

        const request = createRequest();

        await act(async () => {
            await result.current.start(request);
        });

        await act(async () => {
            await result.current.recover();
        });

        expect(result.current.phase).toBe('error');

        expect(result.current.failure).toMatchObject({
            status: 409,
            outcomeUnknown: true,
        });

        await act(async () => {
            await result.current.start(request);
        });

        expect(mocks.create).toHaveBeenCalledTimes(1);
        expect(mocks.update).not.toHaveBeenCalled();
        expect(mocks.generate).not.toHaveBeenCalled();
    });
});

describe('Optimization recovery', () => {
    it('preserves the saved planning after a generation error', async () => {
        mocks.generate.mockRejectedValueOnce(
            networkError(),
        );

        const { result } = renderHook(
            () => useScheduleGeneration(),
        );

        await act(async () => {
            await result.current.start(
                createRequest(),
            );
        });

        expect(result.current.phase).toBe('error');

        expect(result.current.failure).toMatchObject({
            phase: 'generating',
            outcomeUnknown: true,
        });

        expect(mocks.create).toHaveBeenCalledTimes(1);
        expect(mocks.navigate).not.toHaveBeenCalled();
    });

    it('treats a generation timeout as an unknown outcome', async () => {
        mocks.generate.mockRejectedValueOnce(
            timeoutError(),
        );

        const { result } = renderHook(
            () => useScheduleGeneration(),
        );

        await act(async () => {
            await result.current.start(
                createRequest(),
            );
        });

        expect(result.current.phase).toBe('error');

        expect(result.current.failure).toMatchObject({
            phase: 'generating',
            outcomeUnknown: true,
        });
    });

    it.each([
        'RUNNING',
        'BUSY',
    ])(
        'does not repeat generation while status is %s',
        async (status) => {
            mocks.generate.mockRejectedValueOnce(
                networkError(),
            );

            mocks.getStatus.mockResolvedValueOnce(
                serverStatus(status),
            );

            const { result } = renderHook(
                () => useScheduleGeneration(),
            );

            const request = createRequest();

            await act(async () => {
                await result.current.start(request);
            });

            await act(async () => {
                await result.current.recover();
            });

            expect(result.current.phase).toBe('error');

            expect(
                result.current.failure?.outcomeUnknown,
            ).toBe(true);

            await act(async () => {
                await result.current.start(request);
            });

            expect(mocks.create)
                .toHaveBeenCalledTimes(1);

            expect(mocks.generate)
                .toHaveBeenCalledTimes(1);

            expect(mocks.navigate)
                .not.toHaveBeenCalled();
        },
    );

    it('recovers a completed result without regenerating', async () => {
        mocks.generate.mockRejectedValueOnce(
            networkError(),
        );

        mocks.getStatus.mockResolvedValueOnce(
            serverStatus('COMPLETED'),
        );

        const storedResult = {
            planningId: PLANNING_ID,
            feasible: true,
        };

        mocks.getResult.mockResolvedValueOnce(
            storedResult,
        );

        const { result } = renderHook(
            () => useScheduleGeneration(),
        );

        await act(async () => {
            await result.current.start(
                createRequest(),
            );
        });

        await act(async () => {
            await result.current.recover();
        });

        expect(mocks.getResult).toHaveBeenCalledWith(
            PLANNING_ID,
        );

        expect(mocks.setQueryData).toHaveBeenCalledWith(
            ['planning-results', PLANNING_ID],
            storedResult,
        );

        expect(mocks.generate).toHaveBeenCalledTimes(1);
        expect(mocks.create).toHaveBeenCalledTimes(1);

        expect(mocks.navigate).toHaveBeenCalledWith(
            `/planning/${PLANNING_ID}/results`,
        );

        expect(result.current.phase).toBe('idle');

        expect(mocks.invalidateQueries).toHaveBeenCalledWith({
            queryKey: ['plannings'],
        });
    });

    it('allows generation retry without saving again', async () => {
        mocks.generate.mockRejectedValueOnce(
            networkError(),
        );

        mocks.getStatus.mockResolvedValueOnce(
            serverStatus('NOT_STARTED'),
        );

        const { result } = renderHook(
            () => useScheduleGeneration(),
        );

        const request = createRequest();

        await act(async () => {
            await result.current.start(request);
        });

        await act(async () => {
            await result.current.recover();
        });

        expect(result.current.phase).toBe('idle');

        expect(mocks.generate).toHaveBeenCalledTimes(1);

        await act(async () => {
            await result.current.start(request);
        });

        expect(mocks.create).toHaveBeenCalledTimes(1);
        expect(mocks.update).not.toHaveBeenCalled();
        expect(mocks.generate).toHaveBeenCalledTimes(2);
        expect(mocks.navigate).toHaveBeenCalledTimes(1);
    });

    it('allows recreation when the saved planning no longer exists', async () => {
        mocks.generate.mockRejectedValueOnce(
            networkError(),
        );

        mocks.getStatus.mockResolvedValueOnce(
            serverStatus('NOT_FOUND'),
        );

        const { result } = renderHook(
            () => useScheduleGeneration(),
        );

        const request = createRequest();

        await act(async () => {
            await result.current.start(request);
        });

        await act(async () => {
            await result.current.recover();
        });

        expect(result.current.phase).toBe('idle');

        await act(async () => {
            await result.current.start(request);
        });

        expect(mocks.create).toHaveBeenCalledTimes(2);
        expect(mocks.update).not.toHaveBeenCalled();
        expect(mocks.generate).toHaveBeenCalledTimes(2);
    });
});

describe('Recovery and wizard lifecycle', () => {
    it('updates the saved planning when configuration changes', async () => {
        mocks.generate.mockRejectedValueOnce({
            isAxiosError: true,
            response: {
                status: 400,
                data: {
                    message: 'Invalid planning.',
                },
            },
        });

        const { result } = renderHook(
            () => useScheduleGeneration(),
        );

        await act(async () => {
            await result.current.start(
                createRequest(),
            );
        });

        act(() => {
            result.current.returnToReview();
        });

        const updatedRequest =
            createRequest('Updated planning');

        await act(async () => {
            await result.current.start(
                updatedRequest,
            );
        });

        expect(mocks.create).toHaveBeenCalledTimes(1);

        expect(mocks.update).toHaveBeenCalledTimes(1);

        expect(mocks.update).toHaveBeenCalledWith(
            updatedRequest,
        );

        expect(mocks.generate).toHaveBeenCalledTimes(2);
    });

    it('allows another status check after a recovery error', async () => {
        mocks.generate.mockRejectedValueOnce(
            networkError(),
        );

        mocks.getStatus
            .mockRejectedValueOnce(networkError())
            .mockResolvedValueOnce(
                serverStatus('NOT_STARTED'),
            );

        const { result } = renderHook(
            () => useScheduleGeneration(),
        );

        await act(async () => {
            await result.current.start(
                createRequest(),
            );
        });

        await act(async () => {
            await result.current.recover();
        });

        expect(result.current.phase).toBe('error');

        expect(
            result.current.failure?.outcomeUnknown,
        ).toBe(true);

        await act(async () => {
            await result.current.recover();
        });

        expect(result.current.phase).toBe('idle');

        expect(mocks.getStatus).toHaveBeenCalledTimes(2);
        expect(mocks.generate).toHaveBeenCalledTimes(1);
    });

    it('prevents returning to review while outcome is unknown', async () => {
        mocks.generate.mockRejectedValueOnce(
            networkError(),
        );

        const { result } = renderHook(
            () => useScheduleGeneration(),
        );

        await act(async () => {
            await result.current.start(
                createRequest(),
            );
        });

        act(() => {
            result.current.returnToReview();
        });

        expect(result.current.phase).toBe('error');
    });

    it.each([
        false,
        true,
    ])(
        'handles dashboard exit confirmation: %s',
        async (confirmed) => {
            const confirmSpy = vi.spyOn(
                window,
                'confirm',
            ).mockReturnValue(confirmed);

            try {
                mocks.create.mockRejectedValueOnce(
                    networkError(),
                );

                const { result } = renderHook(
                    () => useScheduleGeneration(),
                );

                await act(async () => {
                    await result.current.start(
                        createRequest(),
                    );
                });

                act(() => {
                    result.current.exitToDashboard();
                });

                expect(confirmSpy)
                    .toHaveBeenCalledTimes(1);

                if (confirmed) {
                    expect(mocks.navigate)
                        .toHaveBeenCalledWith('/');
                } else {
                    expect(mocks.navigate)
                        .not.toHaveBeenCalled();

                    expect(result.current.phase)
                        .toBe('error');
                }

                expect(mocks.generate)
                    .not.toHaveBeenCalled();

            } finally {
                confirmSpy.mockRestore();
            }
        },
    );
});