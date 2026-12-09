
import {
    useMutation,
    useQuery,
    useQueryClient,
} from '@tanstack/react-query';

import {
    resultQueryKeys,
} from '../../results/hooks/usePlanningResult';

import { planningsApi } from '../api/planningsApi';
import {parseApiError} from "../../../api/errors/apiError.ts";
import type {PlanningSummary} from "../types/planning.ts";

export const planningQueryKeys = {
    all: ['plannings'] as const,
    detail: (id: string) => ['plannings', id] as const,
};

export function usePlannings() {
    return useQuery({
        queryKey: planningQueryKeys.all,
        queryFn: planningsApi.getAll,
    });
}

export function usePlanning(id: string) {
    return useQuery({
        queryKey: planningQueryKeys.detail(id),
        queryFn: () => planningsApi.getById(id),
        enabled: Boolean(id),
    });
}

export function useCreateAcademicPlanning() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: planningsApi.createAcademic,

        networkMode: 'always',
        retry: false,

        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: planningQueryKeys.all,
            });
        },
    });
}

export function useDeletePlanning() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (id: string) => {
            try {
                await planningsApi.delete(id);
            } catch (error) {
                const failure = parseApiError(error);

                if (failure.status === 404) {
                    // The planning no longer exists.
                    return;
                }

                throw error;
            }
        },

        networkMode: 'always',
        retry: false,

        onSuccess: (_data, id) => {
            queryClient.setQueryData<PlanningSummary[]>(
                planningQueryKeys.all,
                (current) =>
                    current?.filter(
                        (planning) => planning.id !== id,
                    ),
            );

            queryClient.removeQueries({
                queryKey: planningQueryKeys.detail(id),
                exact: true,
            });

            queryClient.removeQueries({
                queryKey: resultQueryKeys.detail(id),
                exact: true,
            });

            void queryClient.invalidateQueries({
                queryKey: planningQueryKeys.all,
            });
        },
    });
}

export function useUpdateAcademicPlanning() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: planningsApi.updateAcademic,

        networkMode: 'always',
        retry: false,

        onSuccess: async (_data, request) => {
            queryClient.removeQueries({
                queryKey:
                    resultQueryKeys.detail(request.id),
                exact: true,
            });

            await queryClient.invalidateQueries({
                queryKey: planningQueryKeys.all,
            });
        },
    });
}
