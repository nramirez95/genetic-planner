// @vitest-environment jsdom

import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import {
    cleanup,
    fireEvent,
    render,
    screen,
    waitFor,
    within,
} from '@testing-library/react';

import {
    QueryClient,
    QueryClientProvider,
} from '@tanstack/react-query';

import { MemoryRouter } from 'react-router';

import DashboardPage from './DashboardPage';

import {
    planningsApi,
} from '../features/plannings/api/planningsApi';

import {
    planningQueryKeys,
} from '../features/plannings/hooks/usePlannings';

import {
    resultQueryKeys,
} from '../features/results/hooks/usePlanningResult';

import type {
    PlanningSummary,
} from '../features/plannings/types/planning';

vi.mock('../features/plannings/api/planningsApi', () => ({
    planningsApi: {
        getAll: vi.fn(),
        getById: vi.fn(),
        delete: vi.fn(),
    },
}));

vi.mock(
    '../features/plannings/components/PlanningList',
    () => ({
        PlanningList: ({
                           plannings,
                           onDelete,
                       }: {
            plannings: PlanningSummary[];
            onDelete: (planning: PlanningSummary) => void;
        }) => (
            <div>
                {plannings.map((planning) => (
                    <div key={planning.id}>
                        <span>{planning.name}</span>

                        <button
                            onClick={() => onDelete(planning)}
                        >
                            Delete {planning.name}
                        </button>
                    </div>
                ))}
            </div>
        ),
    }),
);

const planning: PlanningSummary = {
    id: 'planning-1',
    name: 'Academic planning',
    templateType: 'ACADEMIC',
    hasResult: true,
    horizonStart: '2026-09-21T08:00:00',
    horizonEnd: '2026-09-25T18:00:00',
    resources: [],
    activities: [],
    timeSlots: [],
    constraints: [],
};

function httpError(status: number) {
    return {
        isAxiosError: true,
        response: {
            status,
            data: {
                message: 'Simulated API error',
            },
        },
    };
}

function networkError() {
    return {
        isAxiosError: true,
        code: 'ERR_NETWORK',
    };
}

function timeoutError() {
    return {
        isAxiosError: true,
        code: 'ECONNABORTED',
    };
}

describe('Dashboard deletion recovery', () => {
    let queryClient: QueryClient;

    beforeEach(() => {
        vi.resetAllMocks();

        queryClient = new QueryClient({
            defaultOptions: {
                queries: {
                    retry: false,
                    networkMode: 'always',
                    gcTime: Infinity,
                },
                mutations: {
                    retry: false,
                },
            },
        });

        vi.mocked(planningsApi.getAll)
            .mockResolvedValue([planning]);

        vi.mocked(planningsApi.getById)
            .mockResolvedValue(planning);

        queryClient.setQueryData(
            planningQueryKeys.detail(planning.id),
            planning,
        );

        queryClient.setQueryData(
            resultQueryKeys.detail(planning.id),
            { planningId: planning.id },
        );
    });

    afterEach(() => {
        cleanup();
        queryClient.clear();
    });

    async function openDeleteDialog() {
        render(
            <QueryClientProvider client={queryClient}>
                <MemoryRouter>
                    <DashboardPage />
                </MemoryRouter>
            </QueryClientProvider>,
        );

        fireEvent.click(
            await screen.findByRole('button', {
                name: `Delete ${planning.name}`,
            }),
        );

        return screen.findByRole('dialog');
    }

    async function startUncertainDeletion(
        error: unknown = networkError(),
    ) {
        vi.mocked(planningsApi.delete)
            .mockRejectedValueOnce(error);

        const dialog = await openDeleteDialog();

        fireEvent.click(
            within(dialog).getByRole('button', {
                name: 'Delete',
            }),
        );

        await within(dialog).findByRole('button', {
            name: 'Check status',
        });

        return dialog;
    }

    it('completes successful deletion', async () => {
        vi.mocked(planningsApi.delete)
            .mockImplementationOnce(async () => {
                vi.mocked(planningsApi.getAll)
                    .mockResolvedValue([]);
            });

        const dialog = await openDeleteDialog();

        fireEvent.click(
            within(dialog).getByRole('button', {
                name: 'Delete',
            }),
        );

        await screen.findByText(
            'Planning deleted successfully.',
        );

        expect(planningsApi.delete)
            .toHaveBeenCalledExactlyOnceWith(planning.id);

        await waitFor(() => {
            expect(
                queryClient.getQueryData(
                    planningQueryKeys.all,
                ),
            ).toEqual([]);
        });

        expect(
            queryClient.getQueryData(
                planningQueryKeys.detail(planning.id),
            ),
        ).toBeUndefined();

        expect(
            queryClient.getQueryData(
                resultQueryKeys.detail(planning.id),
            ),
        ).toBeUndefined();
    });

    it('treats deletion HTTP 404 as completed', async () => {
        vi.mocked(planningsApi.delete)
            .mockImplementationOnce(async () => {
                vi.mocked(planningsApi.getAll)
                    .mockResolvedValue([]);

                throw httpError(404);
            });

        const dialog = await openDeleteDialog();

        fireEvent.click(
            within(dialog).getByRole('button', {
                name: 'Delete',
            }),
        );

        await screen.findByText(
            'Planning deleted successfully.',
        );

        expect(planningsApi.delete)
            .toHaveBeenCalledTimes(1);

        expect(planningsApi.getById)
            .not.toHaveBeenCalled();
    });

    it.each([
        ['network failure', networkError()],
        ['timeout', timeoutError()],
        ['server failure', httpError(500)],
    ])(
        'requires status check after %s',
        async (_description, error) => {
            const dialog =
                await startUncertainDeletion(error);

            expect(
                within(dialog).queryByRole('button', {
                    name: 'Delete',
                }),
            ).toBeNull();

            expect(
                within(dialog).getByRole('button', {
                    name: 'Check status',
                }),
            ).toBeTruthy();

            expect(planningsApi.delete)
                .toHaveBeenCalledTimes(1);

            expect(planningsApi.getById)
                .not.toHaveBeenCalled();
        },
    );

    it('allows retry when status check confirms planning exists', async () => {
        const dialog = await startUncertainDeletion();

        fireEvent.click(
            within(dialog).getByRole('button', {
                name: 'Check status',
            }),
        );

        await within(dialog).findByText(
            'The planning still exists. You can try deleting it again.',
        );

        expect(planningsApi.getById)
            .toHaveBeenCalledExactlyOnceWith(planning.id);

        expect(planningsApi.delete)
            .toHaveBeenCalledTimes(1);

        vi.mocked(planningsApi.delete)
            .mockImplementationOnce(async () => {
                vi.mocked(planningsApi.getAll)
                    .mockResolvedValue([]);
            });

        fireEvent.click(
            within(dialog).getByRole('button', {
                name: 'Delete',
            }),
        );

        await screen.findByText(
            'Planning deleted successfully.',
        );

        expect(planningsApi.delete)
            .toHaveBeenCalledTimes(2);
    });

    it('completes deletion when status check returns HTTP 404', async () => {
        const dialog = await startUncertainDeletion();

        vi.mocked(planningsApi.getById)
            .mockImplementationOnce(async () => {
                vi.mocked(planningsApi.getAll)
                    .mockResolvedValue([]);

                throw httpError(404);
            });

        fireEvent.click(
            within(dialog).getByRole('button', {
                name: 'Check status',
            }),
        );

        await screen.findByText(
            'Planning deleted successfully.',
        );

        expect(planningsApi.delete)
            .toHaveBeenCalledTimes(1);

        await waitFor(() => {
            expect(
                queryClient.getQueryData(
                    planningQueryKeys.all,
                ),
            ).toEqual([]);
        });

        expect(
            queryClient.getQueryData(
                planningQueryKeys.detail(planning.id),
            ),
        ).toBeUndefined();

        expect(
            queryClient.getQueryData(
                resultQueryKeys.detail(planning.id),
            ),
        ).toBeUndefined();
    });

    it('keeps recovery available when status check fails', async () => {
        const dialog = await startUncertainDeletion();

        vi.mocked(planningsApi.getById)
            .mockRejectedValueOnce(networkError());

        fireEvent.click(
            within(dialog).getByRole('button', {
                name: 'Check status',
            }),
        );

        await within(dialog).findByText(
            /The deletion status could not be confirmed/,
        );

        expect(
            within(dialog).getByRole('button', {
                name: 'Check status',
            }),
        ).toBeTruthy();

        expect(
            within(dialog).queryByRole('button', {
                name: 'Delete',
            }),
        ).toBeNull();

        expect(planningsApi.delete)
            .toHaveBeenCalledTimes(1);
    });

    it('allows retry after a confirmed operation conflict', async () => {
        vi.mocked(planningsApi.delete)
            .mockRejectedValueOnce(httpError(409));

        const dialog = await openDeleteDialog();

        fireEvent.click(
            within(dialog).getByRole('button', {
                name: 'Delete',
            }),
        );

        await within(dialog).findByText(
            /Another operation is in progress/,
        );

        expect(
            within(dialog).getByRole('button', {
                name: 'Delete',
            }),
        ).toBeTruthy();

        expect(
            within(dialog).queryByRole('button', {
                name: 'Check status',
            }),
        ).toBeNull();

        expect(planningsApi.getById)
            .not.toHaveBeenCalled();
    });

    it('cancels deletion without sending a request', async () => {
        const dialog = await openDeleteDialog();

        fireEvent.click(
            within(dialog).getByRole('button', {
                name: 'Cancel',
            }),
        );

        await waitFor(() => {
            expect(
                screen.queryByRole('dialog'),
            ).toBeNull();
        });

        expect(planningsApi.delete)
            .not.toHaveBeenCalled();
    });
});