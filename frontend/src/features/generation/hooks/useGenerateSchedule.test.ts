// @vitest-environment jsdom

import {
    act,
    cleanup,
    renderHook,
} from '@testing-library/react';

import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import {
    createElement,
    type PropsWithChildren,
} from 'react';

import {
    QueryClient,
    QueryClientProvider,
} from '@tanstack/react-query';

import { generationApi } from '../api/generationApi';
import { useGenerateSchedule } from './useGenerateSchedule';

import {
    planningQueryKeys,
} from '../../plannings/hooks/usePlannings';

import {
    resultQueryKeys,
} from '../../results/hooks/usePlanningResult';

vi.mock('../api/generationApi', () => ({
    generationApi: {
        generateInitial: vi.fn(),
    },
}));

let queryClient: QueryClient;

beforeEach(() => {
    vi.resetAllMocks();

    queryClient = new QueryClient({
        defaultOptions: {
            queries: { retry: false },
            mutations: { retry: false },
        },
    });
});

afterEach(() => {
    cleanup();
    queryClient.clear();
    vi.restoreAllMocks();
});

function wrapper({ children }: PropsWithChildren) {
    return createElement(
        QueryClientProvider,
        { client: queryClient },
        children,
    );
}

describe('Schedule generation cache synchronization', () => {
    it('invalidates planning and result queries after generation', async () => {
        const planningId = 'planning-1';

        vi.mocked(
            generationApi.generateInitial,
        ).mockResolvedValue(undefined);

        queryClient.setQueryData(
            planningQueryKeys.all,
            [{ id: planningId, hasResult: false }],
        );

        queryClient.setQueryData(
            planningQueryKeys.detail(planningId),
            { id: planningId, hasResult: false },
        );

        queryClient.setQueryData(
            resultQueryKeys.detail(planningId),
            { planningId },
        );

        const { result } = renderHook(
            () => useGenerateSchedule(),
            { wrapper },
        );

        await act(async () => {
            await result.current.mutateAsync(planningId);
        });

        expect(
            generationApi.generateInitial,
        ).toHaveBeenCalledTimes(1);

        expect(
            queryClient.getQueryState(
                planningQueryKeys.all,
            )?.isInvalidated,
        ).toBe(true);

        expect(
            queryClient.getQueryState(
                planningQueryKeys.detail(planningId),
            )?.isInvalidated,
        ).toBe(true);

        expect(
            queryClient.getQueryState(
                resultQueryKeys.detail(planningId),
            )?.isInvalidated,
        ).toBe(true);
    });

    it('does not invalidate queries after failed generation', async () => {
        const planningId = 'planning-1';

        vi.mocked(
            generationApi.generateInitial,
        ).mockRejectedValue(new Error('Network error'));

        const invalidateSpy = vi.spyOn(
            queryClient,
            'invalidateQueries',
        );

        const { result } = renderHook(
            () => useGenerateSchedule(),
            { wrapper },
        );

        await act(async () => {
            await expect(
                result.current.mutateAsync(planningId),
            ).rejects.toThrow('Network error');
        });

        expect(invalidateSpy).not.toHaveBeenCalled();

        expect(
            generationApi.generateInitial,
        ).toHaveBeenCalledTimes(1);
    });
});