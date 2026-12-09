import {useEffect, useRef, useState,} from 'react';

import {useNavigate} from 'react-router';

import {
    planningQueryKeys,
    useCreateAcademicPlanning,
    useUpdateAcademicPlanning,
} from '../../plannings/hooks/usePlannings';

import type {AcademicPlanningRequest,} from '../../plannings/types/academicPlanning';

import {resultsApi} from '../../results/api/resultsApi';

import {useGenerateSchedule} from './useGenerateSchedule';

import {toGenerationFailure,} from '../utils/generationErrors';

import type {GenerationFailure, GenerationPhase,} from '../types/generation';
import {useQueryClient} from '@tanstack/react-query';

import {generationApi} from '../api/generationApi';

import {resultQueryKeys,} from '../../results/hooks/usePlanningResult';

export function useScheduleGeneration() {
    const navigate = useNavigate();
    const queryClient = useQueryClient();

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

    function exitToDashboard() {
        if (executionLock.current) {
            return;
        }

        const confirmed = window.confirm(
            'The server operation may still be running. ' +
            'Leaving will discard the current wizard state. ' +
            'Any successfully saved planning will remain available ' +
            'from the dashboard. Do you want to continue?',
        );

        if (confirmed) {
            navigate('/');
        }
    }

    async function start(
        request: AcademicPlanningRequest,
    ): Promise<void> {
        if (
            executionLock.current ||
            failure?.outcomeUnknown ||
            failure?.status === 409
        ) {
            return;
        }

        executionLock.current = true;

        let currentPhase: GenerationFailure['phase'] =
            'saving';

        try {
            const snapshot = structuredClone(request);
            const serializedRequest = JSON.stringify(snapshot);

            lastRequest.current = snapshot;

            setFailure(null);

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
            const { status } =
                await generationApi.getStatus(request.id);

            if (
                status === 'RUNNING' ||
                status === 'BUSY'
            ) {
                setFailure({
                    ...failure,
                    message:
                        'A planning operation is still in progress. ' +
                        'Please check the server status again.',
                    outcomeUnknown: true,
                });

                setPhase('error');
                return;
            }

            if (status === 'NOT_FOUND') {
                persistedRequest.current = null;
                persistenceUncertain.current = false;

                setFailure(null);
                setPhase('idle');
                return;
            }

            if (failure.phase === 'saving') {
                if (persistedRequest.current === null) {
                    setFailure({
                        ...failure,
                        message:
                            'A planning with this identifier already exists. ' +
                            'Its configuration could not be verified. ' +
                            'Open the dashboard to inspect the existing planning.',
                        status: 409,
                        outcomeUnknown: true,
                    });

                    setPhase('error');
                    return;
                }

                persistenceUncertain.current = true;

                setFailure(null);
                setPhase('idle');
                return;
            }

            if (status === 'COMPLETED') {
                const result =
                    await resultsApi.getByPlanningId(
                        request.id,
                    );

                queryClient.setQueryData(
                    resultQueryKeys.detail(request.id),
                    result,
                );

                await queryClient.invalidateQueries({
                    queryKey: planningQueryKeys.all,
                });

                openResults(request.id);
                return;
            }

            // NOT_STARTED: no active operation or stored result.
            setFailure(null);
            setPhase('idle');

        } catch {
            setFailure({
                ...failure,
                message:
                    'The current server state could not be verified. ' +
                    'Please check your connection and try again.',
                outcomeUnknown: true,
            });

            setPhase('error');

        } finally {
            executionLock.current = false;
        }
    }

    function returnToReview() {
        if (
            executionLock.current ||
            failure?.outcomeUnknown ||
            failure?.status === 409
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
        exitToDashboard,
    };
}