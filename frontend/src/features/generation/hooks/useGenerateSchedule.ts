import {
    useMutation,
    useQueryClient,
} from '@tanstack/react-query';

import { generationApi } from '../api/generationApi';

import {
    resultQueryKeys,
} from '../../results/hooks/usePlanningResult';

import {
    planningQueryKeys,
} from '../../plannings/hooks/usePlannings';

export function useGenerateSchedule() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: generationApi.generateInitial,

        networkMode: 'always',
        retry: false,

        onSuccess: async (_result, planningId) => {
            await Promise.all([
                queryClient.invalidateQueries({
                    queryKey:
                        resultQueryKeys.detail(planningId),
                    exact: true,
                }),

                queryClient.invalidateQueries({
                    queryKey: planningQueryKeys.all,
                }),
            ]);
        },
    });
}