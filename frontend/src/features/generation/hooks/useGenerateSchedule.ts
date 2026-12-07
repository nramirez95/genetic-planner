import {
    useMutation,
    useQueryClient,
} from '@tanstack/react-query';

import { generationApi } from '../api/generationApi';

import {
    resultQueryKeys,
} from '../../results/hooks/usePlanningResult';

export function useGenerateSchedule() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: generationApi.generateInitial,

        networkMode: 'always',
        retry: false,

        onSuccess: async (_result, planningId) => {
            await queryClient.invalidateQueries({
                queryKey:
                    resultQueryKeys.detail(planningId),
                exact: true,
            });
        },
    });
}