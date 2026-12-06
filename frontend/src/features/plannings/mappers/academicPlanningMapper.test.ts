
import { describe, expect, it } from 'vitest';

import { toAcademicPlanningRequest } from './academicPlanningMapper';

import {
    createAcademicWizardFixture,
} from '../../../test/fixtures/academicWizardFixture';

import {
    CONSTRAINT_DEFINITIONS,
    createDefaultConstraint,
} from '../../constraints/constants/constraintDefinitions';

import type {
    ConstraintKey,
    ConstraintValues,
} from '../../constraints/types/constraints';
import {
    createOptimizationConfiguration,
    OPTIMIZATION_PRESETS
} from "../../optimization/constants/optimizationPresets.ts";

function createConstraint(
    key: ConstraintKey,
    overrides: Partial<ConstraintValues> = {},
): ConstraintValues {
    const definition = CONSTRAINT_DEFINITIONS.find(
        (item) => item.key === key,
    );

    if (!definition) {
        throw new Error(`Unknown constraint: ${key}`);
    }

    return {
        ...createDefaultConstraint(definition),
        ...overrides,
    };
}


describe('Academic planning mapper', () => {
    it('maps basic planning information', () => {
        const values = createAcademicWizardFixture();

        const request = toAcademicPlanningRequest(values);

        expect(request.id).toBe(values.id);
        expect(request.name).toBe(values.name);
        expect(request.horizonStart).toBe(values.horizonStart);
        expect(request.horizonEnd).toBe(values.horizonEnd);
    });

    it('maps teachers and student groups', () => {
        const values = createAcademicWizardFixture();

        const request = toAcademicPlanningRequest(values);

        expect(request.teachers).toEqual(values.teachers);
        expect(request.studentGroups).toEqual(values.studentGroups);
    });

    it('maps lessons and their resource references', () => {
        const values = createAcademicWizardFixture();

        const request = toAcademicPlanningRequest(values);

        expect(request.lessons).toEqual(values.lessons);
    });

    it('maps classrooms', () => {
        const values = createAcademicWizardFixture();

        const request = toAcademicPlanningRequest(values);

        expect(request.classrooms).toEqual(values.classrooms);
    });

    it('maps teaching periods', () => {
        const values = createAcademicWizardFixture();

        const request = toAcademicPlanningRequest(values);

        expect(request.teachingPeriods).toEqual(
            values.teachingPeriods,
        );
    });

    it('preserves local date and time values', () => {
        const values = createAcademicWizardFixture();

        const request = toAcademicPlanningRequest(values);

        expect(request.horizonStart).toBe('2026-12-07T08:00');
        expect(request.horizonEnd).toBe('2026-12-11T18:00');

        expect(request.teachingPeriods[0].start).toBe(
            '2026-12-07T09:00',
        );

        expect(request.teachingPeriods[0].end).toBe(
            '2026-12-07T10:00',
        );
    });

    it('trims names before creating the request', () => {
        const values = createAcademicWizardFixture({
            name: '  Academic planning  ',
        });

        values.teachers[0].name = '  Teacher A  ';
        values.studentGroups[0].name = '  Group A  ';
        values.lessons[0].name = '  Mathematics  ';
        values.classrooms[0].name = '  Classroom A  ';

        const request = toAcademicPlanningRequest(values);

        expect(request.name).toBe('Academic planning');
        expect(request.teachers[0].name).toBe('Teacher A');
        expect(request.studentGroups[0].name).toBe('Group A');
        expect(request.lessons[0].name).toBe('Mathematics');
        expect(request.classrooms[0].name).toBe('Classroom A');
    });

    it('preserves null allowed periods and classrooms', () => {
        const values = createAcademicWizardFixture();

        values.lessons[0].allowedTeachingPeriodIds = null;
        values.lessons[0].allowedClassroomIds = null;

        const request = toAcademicPlanningRequest(values);

        expect(
            request.lessons[0].allowedTeachingPeriodIds,
        ).toBeNull();

        expect(
            request.lessons[0].allowedClassroomIds,
        ).toBeNull();
    });

    it('preserves empty allowed periods and classrooms', () => {
        const values = createAcademicWizardFixture();

        values.lessons[0].allowedTeachingPeriodIds = [];
        values.lessons[0].allowedClassroomIds = [];

        const request = toAcademicPlanningRequest(values);

        expect(
            request.lessons[0].allowedTeachingPeriodIds,
        ).toEqual([]);

        expect(
            request.lessons[0].allowedClassroomIds,
        ).toEqual([]);
    });

    it('preserves explicitly allowed periods and classrooms', () => {
        const values = createAcademicWizardFixture();

        values.lessons[0].allowedTeachingPeriodIds = ['period-1'];
        values.lessons[0].allowedClassroomIds = ['classroom-1'];

        const request = toAcademicPlanningRequest(values);

        expect(
            request.lessons[0].allowedTeachingPeriodIds,
        ).toEqual(['period-1']);

        expect(
            request.lessons[0].allowedClassroomIds,
        ).toEqual(['classroom-1']);
    });

    it('preserves nullable capacities and labels', () => {
        const values = createAcademicWizardFixture();

        values.studentGroups[0].size = null;
        values.lessons[0].requiredCapacity = null;
        values.classrooms[0].capacity = null;
        values.teachingPeriods[0].label = null;

        const request = toAcademicPlanningRequest(values);

        expect(request.studentGroups[0].size).toBeNull();
        expect(request.lessons[0].requiredCapacity).toBeNull();
        expect(request.classrooms[0].capacity).toBeNull();
        expect(request.teachingPeriods[0].label).toBeNull();
    });

    it('does not modify the original wizard values', () => {
        const values = createAcademicWizardFixture({
            name: '  Academic planning  ',
        });

        const originalValues = structuredClone(values);

        toAcademicPlanningRequest(values);

        expect(values).toEqual(originalValues);
    });
});


describe('Academic constraint mapper', () => {
    it('maps default academic constraints', () => {
        const values = createAcademicWizardFixture();

        const request = toAcademicPlanningRequest(values);

        expect(request.constraints).toStrictEqual([
            {
                id: 'academic-no-overlap',
                name: 'No overlapping assignments',
                key: 'NO_OVERLAP',
                weight: 1000,
            },
            {
                id: 'academic-required-resource',
                name: 'Required academic resources',
                key: 'REQUIRED_RESOURCE',
                weight: 1000,
            },
            {
                id: 'academic-location-capacity',
                name: 'Classroom capacity',
                key: 'LOCATION_CAPACITY',
                weight: 1000,
            },
        ]);
    });

    it('includes an empty array when all constraints are disabled', () => {
        const values = createAcademicWizardFixture({
            constraints: [],
        });

        const request = toAcademicPlanningRequest(values);

        expect(request).toHaveProperty('constraints');
        expect(request.constraints).toStrictEqual([]);
    });

    it.each([
        'NO_OVERLAP',
        'REQUIRED_RESOURCE',
        'LOCATION_CAPACITY',
    ] as const)(
        'maps %s without additional parameters',
        (key) => {
            const constraint = createConstraint(key);

            const values = createAcademicWizardFixture({
                constraints: [constraint],
            });

            const request = toAcademicPlanningRequest(values);

            expect(request.constraints[0]).toStrictEqual({
                id: constraint.id,
                name: constraint.name,
                key,
                weight: constraint.weight,
            });
        },
    );

    it('maps resource availability', () => {
        const constraint = createConstraint('AVAILABILITY', {
            availableTimeSlotIdsByResourceId: {
                'teacher-1': ['period-1'],
                'group-1': ['period-2'],
            },
        });

        const values = createAcademicWizardFixture({
            constraints: [constraint],
        });

        const request = toAcademicPlanningRequest(values);

        expect(request.constraints[0]).toStrictEqual({
            id: constraint.id,
            name: constraint.name,
            key: 'AVAILABILITY',
            weight: constraint.weight,
            availableTimeSlotIdsByResourceId: {
                'teacher-1': ['period-1'],
                'group-1': ['period-2'],
            },
        });
    });

    it('preserves a resource with no available periods', () => {
        const constraint = createConstraint('AVAILABILITY', {
            availableTimeSlotIdsByResourceId: {
                'teacher-1': [],
            },
        });

        const values = createAcademicWizardFixture({
            constraints: [constraint],
        });

        const request = toAcademicPlanningRequest(values);

        expect(
            request.constraints[0]
                .availableTimeSlotIdsByResourceId,
        ).toStrictEqual({
            'teacher-1': [],
        });
    });

    it('preserves an empty availability configuration', () => {
        const constraint = createConstraint('AVAILABILITY');

        const values = createAcademicWizardFixture({
            constraints: [constraint],
        });

        const request = toAcademicPlanningRequest(values);

        expect(
            request.constraints[0]
                .availableTimeSlotIdsByResourceId,
        ).toStrictEqual({});
    });

    it('maps preferred teaching periods', () => {
        const constraint = createConstraint(
            'PREFERRED_TIME_SLOT',
            {
                preferredTimeSlotIdsByActivityId: {
                    'lesson-1': ['period-1'],
                    'lesson-2': ['period-2'],
                },
            },
        );

        const values = createAcademicWizardFixture({
            constraints: [constraint],
        });

        const request = toAcademicPlanningRequest(values);

        expect(request.constraints[0]).toStrictEqual({
            id: constraint.id,
            name: constraint.name,
            key: 'PREFERRED_TIME_SLOT',
            weight: constraint.weight,
            preferredTimeSlotIdsByActivityId: {
                'lesson-1': ['period-1'],
                'lesson-2': ['period-2'],
            },
        });
    });

    it('maps maximum consecutive lessons', () => {
        const constraint = createConstraint(
            'MAX_CONSECUTIVE',
            {
                maxConsecutive: 4,
            },
        );

        const values = createAcademicWizardFixture({
            constraints: [constraint],
        });

        const request = toAcademicPlanningRequest(values);

        expect(request.constraints[0]).toStrictEqual({
            id: constraint.id,
            name: constraint.name,
            key: 'MAX_CONSECUTIVE',
            weight: constraint.weight,
            maxConsecutive: 4,
        });
    });

    it('maps balanced teacher workload', () => {
        const constraint = createConstraint(
            'BALANCED_WORKLOAD',
            {
                resourceIds: ['teacher-1', 'teacher-2'],
                allowedDifference: 2,
            },
        );

        const values = createAcademicWizardFixture({
            constraints: [constraint],
        });

        const request = toAcademicPlanningRequest(values);

        expect(request.constraints[0]).toStrictEqual({
            id: constraint.id,
            name: constraint.name,
            key: 'BALANCED_WORKLOAD',
            weight: constraint.weight,
            resourceIds: ['teacher-1', 'teacher-2'],
            allowedDifference: 2,
        });
    });

    it('preserves zero allowed workload difference', () => {
        const constraint = createConstraint(
            'BALANCED_WORKLOAD',
            {
                resourceIds: ['teacher-1', 'teacher-2'],
                allowedDifference: 0,
            },
        );

        const values = createAcademicWizardFixture({
            constraints: [constraint],
        });

        const request = toAcademicPlanningRequest(values);

        expect(
            request.constraints[0].allowedDifference,
        ).toBe(0);
    });

    it.each([0.5, 10, 1000, 2500])(
        'preserves the configured weight: %s',
        (weight) => {
            const constraint = createConstraint(
                'NO_OVERLAP',
                { weight },
            );

            const values = createAcademicWizardFixture({
                constraints: [constraint],
            });

            const request = toAcademicPlanningRequest(values);

            expect(request.constraints[0].weight).toBe(weight);
        },
    );

    it('excludes parameters unrelated to the constraint key', () => {
        const constraint = createConstraint('NO_OVERLAP', {
            maxConsecutive: 3,
            resourceIds: ['teacher-1'],
            allowedDifference: 1,
            availableTimeSlotIdsByResourceId: {
                'teacher-1': ['period-1'],
            },
            preferredTimeSlotIdsByActivityId: {
                'lesson-1': ['period-1'],
            },
        });

        const values = createAcademicWizardFixture({
            constraints: [constraint],
        });

        const request = toAcademicPlanningRequest(values);

        expect(request.constraints[0]).toStrictEqual({
            id: constraint.id,
            name: constraint.name,
            key: 'NO_OVERLAP',
            weight: constraint.weight,
        });
    });

    it('maps all seven constraints together', () => {
        const constraints = CONSTRAINT_DEFINITIONS.map(
            createDefaultConstraint,
        );

        const balancedWorkload = constraints.find(
            (constraint) =>
                constraint.key === 'BALANCED_WORKLOAD',
        );

        if (!balancedWorkload) {
            throw new Error('Missing balanced workload constraint');
        }

        balancedWorkload.resourceIds = [
            'teacher-1',
            'teacher-2',
        ];

        const values = createAcademicWizardFixture({
            constraints,
        });

        const request = toAcademicPlanningRequest(values);

        expect(request.constraints).toHaveLength(7);

        expect(
            request.constraints.map((constraint) => constraint.key),
        ).toEqual(
            constraints.map((constraint) => constraint.key),
        );
    });
});


describe('Academic planning request serialization', () => {
    it('serializes an empty constraint array explicitly', () => {
        const values = createAcademicWizardFixture({
            constraints: [],
        });

        const request = toAcademicPlanningRequest(values);

        const payload = JSON.parse(JSON.stringify(request));

        expect(payload).toHaveProperty('constraints', []);
    });

    it('serializes null and empty arrays differently', () => {
        const values = createAcademicWizardFixture();

        values.lessons[0].allowedTeachingPeriodIds = null;
        values.lessons[0].allowedClassroomIds = [];

        const request = toAcademicPlanningRequest(values);

        const payload = JSON.parse(JSON.stringify(request));

        expect(
            payload.lessons[0].allowedTeachingPeriodIds,
        ).toBeNull();

        expect(
            payload.lessons[0].allowedClassroomIds,
        ).toEqual([]);
    });

    it('serializes local dates without adding a timezone', () => {
        const values = createAcademicWizardFixture();

        const request = toAcademicPlanningRequest(values);

        const payload = JSON.parse(JSON.stringify(request));

        expect(payload.horizonStart).toBe(
            '2026-12-07T08:00',
        );

        expect(payload.teachingPeriods[0].start).toBe(
            '2026-12-07T09:00',
        );
    });

    it('serializes constraint maps and zero values correctly', () => {
        const values = createAcademicWizardFixture({
            constraints: [
                createConstraint('AVAILABILITY', {
                    availableTimeSlotIdsByResourceId: {
                        'teacher-1': [],
                    },
                }),
                createConstraint('BALANCED_WORKLOAD', {
                    resourceIds: ['teacher-1', 'teacher-2'],
                    allowedDifference: 0,
                }),
            ],
        });

        const request = toAcademicPlanningRequest(values);

        const payload = JSON.parse(JSON.stringify(request));

        expect(
            payload.constraints[0]
                .availableTimeSlotIdsByResourceId,
        ).toEqual({
            'teacher-1': [],
        });

        expect(
            payload.constraints[1].allowedDifference,
        ).toBe(0);
    });
});

describe('Academic optimization mapper', () => {
    it('maps the default BALANCED configuration', () => {
        const values = createAcademicWizardFixture();

        const request = toAcademicPlanningRequest(values);

        expect(
            request.optimizationConfiguration,
        ).toStrictEqual({
            populationSize: 100,
            generationLimit: 300,
            mutationProbability: 0.15,
            crossoverProbability: 0.80,
            eliteCount: 5,
            randomSeed: null,
        });
    });

    it.each([
        'FAST',
        'BALANCED',
        'EXHAUSTIVE',
    ] as const)(
        'maps the %s preset configuration',
        (preset) => {
            const values = createAcademicWizardFixture({
                optimization: {
                    preset,
                    configuration:
                        createOptimizationConfiguration(preset),
                },
            });

            const request = toAcademicPlanningRequest(values);

            expect(
                request.optimizationConfiguration,
            ).toStrictEqual(
                OPTIMIZATION_PRESETS[preset].configuration,
            );
        },
    );

    it('maps customized optimization parameters', () => {
        const values = createAcademicWizardFixture({
            optimization: {
                preset: 'BALANCED',
                configuration: {
                    populationSize: 200,
                    generationLimit: 500,
                    mutationProbability: 0.25,
                    crossoverProbability: 0.90,
                    eliteCount: 8,
                    randomSeed: 42,
                },
            },
        });

        const request = toAcademicPlanningRequest(values);

        expect(
            request.optimizationConfiguration,
        ).toStrictEqual(
            values.optimization.configuration,
        );
    });

    it.each([null, 0, 42, -42])(
        'preserves random seed: %s',
        (randomSeed) => {
            const values = createAcademicWizardFixture({
                optimization: {
                    preset: 'BALANCED',
                    configuration:
                        createOptimizationConfiguration(
                            'BALANCED',
                            randomSeed,
                        ),
                },
            });

            const request = toAcademicPlanningRequest(values);

            expect(
                request.optimizationConfiguration.randomSeed,
            ).toBe(randomSeed);
        },
    );

    it('preserves valid zero optimization parameters', () => {
        const values = createAcademicWizardFixture({
            optimization: {
                preset: 'BALANCED',
                configuration: {
                    ...createOptimizationConfiguration(),
                    mutationProbability: 0,
                    crossoverProbability: 0,
                    eliteCount: 0,
                    randomSeed: 0,
                },
            },
        });

        const request = toAcademicPlanningRequest(values);

        expect(
            request.optimizationConfiguration,
        ).toStrictEqual({
            populationSize: 100,
            generationLimit: 300,
            mutationProbability: 0,
            crossoverProbability: 0,
            eliteCount: 0,
            randomSeed: 0,
        });
    });

    it('does not expose wizard-specific optimization metadata', () => {
        const values = createAcademicWizardFixture();

        const request = toAcademicPlanningRequest(values);

        expect(request).not.toHaveProperty('optimization');

        expect(
            request.optimizationConfiguration,
        ).not.toHaveProperty('preset');
    });

    it('creates an independent optimization request object', () => {
        const values = createAcademicWizardFixture();

        const request = toAcademicPlanningRequest(values);

        request.optimizationConfiguration.populationSize = 200;

        expect(
            values.optimization.configuration.populationSize,
        ).toBe(100);
    });

    it('serializes optimization configuration correctly', () => {
        const values = createAcademicWizardFixture();

        const request = toAcademicPlanningRequest(values);

        const payload = JSON.parse(JSON.stringify(request));

        expect(
            payload.optimizationConfiguration,
        ).toStrictEqual({
            populationSize: 100,
            generationLimit: 300,
            mutationProbability: 0.15,
            crossoverProbability: 0.80,
            eliteCount: 5,
            randomSeed: null,
        });
    });
});
