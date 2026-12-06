import type {
    ScheduleGenerationResponse,
} from '../../features/generation/types/generation';

import type {
    OptimizationResultResponse,
} from '../../features/results/types/optimizationResult';

export function createGenerationFixture(
    overrides: Partial<ScheduleGenerationResponse> = {},
): ScheduleGenerationResponse {
    return {
        planningId: 'planning-1',
        feasible: true,
        fitness: 0,
        hardPenalty: 0,
        softPenalty: 0,
        generationsExecuted: 100,
        executionTimeMillis: 250,
        randomSeed: 42,

        assignments: [
            {
                activityId: 'lesson-1',
                timeSlotId: 'period-1',
                resourceAssignments: {
                    'teacher-requirement': ['teacher-1'],
                },
                locationId: 'classroom-1',
            },
        ],

        constraintResults: [],

        ...overrides,
    };
}

export function createResultFixture(
    overrides: Partial<OptimizationResultResponse> = {},
): OptimizationResultResponse {
    return {
        ...createGenerationFixture(),

        assignments: [
            {
                activity: {
                    id: 'lesson-1',
                    name: 'Mathematics',
                    type: null,
                },
                timeSlot: {
                    id: 'period-1',
                    start: '2026-12-07T09:00',
                    end: '2026-12-07T10:00',
                    label: 'Monday morning',
                },
                resources: [
                    {
                        id: 'teacher-1',
                        name: 'Teacher A',
                        typeId: 'TEACHER',
                    },
                ],
                location: {
                    id: 'classroom-1',
                    name: 'Classroom A',
                    type: null,
                },
            },
        ],

        ...overrides,
    };
}