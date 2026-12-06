import {
    useEffect,
    useRef,
    useState,
} from 'react';

import { useNavigate } from 'react-router';
import { isAxiosError } from 'axios';

import {
    useCreateAcademicPlanning,
    useUpdateAcademicPlanning,
} from '../../plannings/hooks/usePlannings';

import { planningsApi } from '../../plannings/api/planningsApi';

import type {
    AcademicPlanningRequest,
} from '../../plannings/types/academicPlanning';

import { resultsApi } from '../../results/api/resultsApi';

import { useGenerateSchedule } from './useGenerateSchedule';

import {
    toGenerationFailure,
} from '../utils/generationErrors';

import type {
    GenerationFailure,
    GenerationPhase,
} from '../types/generation';

export function useScheduleGeneration() {
    const navigate = useNavigate();

    const createPlanning = useCreateAcademicPlanning();
    const updatePlanning = useUpdateAcademicPlanning();
    const generateSchedule = useGenerateSchedule();

    const [phase, setPhase] =
        useState<GenerationPhase>('idle');

    const [failure, setFailure] =
        useState<GenerationFailure | null>(null);

    const executionLock = useRef(false);

    const persistedRequest = useRef<string | null>(null);

    const lastRequest =
        useRef<AcademicPlanningRequest | null>(null);

    const persistenceUncertain = useRef(false);

    const isBusy =
        phase === 'saving' ||
        phase === 'generating' ||
        phase === 'recovering';

    useEffect(() => {
        if (!isBusy && !failure?.outcomeUnknown) {
            return;
        }

        function handleBeforeUnload(
            event: BeforeUnloadEvent,
        ) {
            event.preventDefault();
            event.returnValue = '';
        }

        window.addEventListener(
            'beforeunload',
            handleBeforeUnload,
        );

        return () => {
            window.removeEventListener(
                'beforeunload',
                handleBeforeUnload,
            );
        };
    }, [isBusy, failure?.outcomeUnknown]);

    function openResults(planningId: string) {
        setFailure(null);
        setPhase('idle');

        navigate(
            `/planning/${encodeURIComponent(planningId)}/results`,
        );
    }

    async function start(
        request: AcademicPlanningRequest,
    ): Promise<void> {
        if (
            executionLock.current ||
            failure?.outcomeUnknown
        ) {
            return;
        }

        executionLock.current = true;

        const snapshot = structuredClone(request);
        const serializedRequest = JSON.stringify(snapshot);

        lastRequest.current = snapshot;

        setFailure(null);

        let currentPhase: GenerationFailure['phase'] =
            'saving';

        try {
            if (persistedRequest.current === null) {
                setPhase('saving');

                await createPlanning.mutateAsync(snapshot);

                persistedRequest.current =
                    serializedRequest;

            } else if (
                persistedRequest.current !==
                serializedRequest ||
                persistenceUncertain.current
            ) {
                setPhase('saving');

                await updatePlanning.mutateAsync(snapshot);

                persistedRequest.current =
                    serializedRequest;
            }

            persistenceUncertain.current = false;

            currentPhase = 'generating';
            setPhase('generating');

            await generateSchedule.mutateAsync(snapshot.id);

            openResults(snapshot.id);

        } catch (error) {
            const nextFailure =
                toGenerationFailure(error, currentPhase);

            if (
                currentPhase === 'saving' &&
                nextFailure.outcomeUnknown
            ) {
                persistenceUncertain.current = true;
            }

            setFailure(nextFailure);
            setPhase('error');

        } finally {
            executionLock.current = false;
        }
    }

    async function recover(): Promise<void> {
        const request = lastRequest.current;

        if (
            executionLock.current ||
            !request ||
            !failure
        ) {
            return;
        }

        executionLock.current = true;
        setPhase('recovering');

        try {
            if (failure.phase === 'generating') {
                await resultsApi.getByPlanningId(
                    request.id,
                );

                openResults(request.id);
                return;
            }

            await planningsApi.getById(request.id);

            /*
             * The planning exists, but its complete
             * configuration has not been verified.
             * Force an explicit update before generation.
             */
            persistedRequest.current =
                JSON.stringify(request);

            persistenceUncertain.current = true;

            setFailure(null);
            setPhase('idle');

        } catch (error) {
            if (
                isAxiosError(error) &&
                error.response?.status === 404
            ) {
                if (failure.phase === 'saving') {
                    persistedRequest.current = null;
                    persistenceUncertain.current = false;

                    setFailure(null);
                    setPhase('idle');
                } else {
                    setFailure({
                        ...failure,
                        message:
                            'No result is available yet. ' +
                            'The optimization may still be running. ' +
                            'Check again before starting another generation.',
                        outcomeUnknown: true,
                    });

                    setPhase('error');
                }
            } else {
                setFailure({
                    ...failure,
                    message:
                        'The current server state could not be verified. ' +
                        'Please check your connection and try again.',
                    outcomeUnknown: true,
                });

                setPhase('error');
            }
        } finally {
            executionLock.current = false;
        }
    }

    function returnToReview() {
        if (
            executionLock.current ||
            failure?.outcomeUnknown
        ) {
            return;
        }

        setFailure(null);
        setPhase('idle');
    }

    return {
        phase,
        failure,
        isBusy,
        start,
        recover,
        returnToReview,
    };
}