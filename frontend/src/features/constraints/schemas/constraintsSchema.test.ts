import {describe, expect, it} from 'vitest';

import {constraintsSchema, validateConstraints,} from './constraintsSchema';

import {
    CONSTRAINT_DEFINITIONS,
    createDefaultConstraint,
    createDefaultConstraints,
} from '../constants/constraintDefinitions';

import type {ConstraintKey, ConstraintValues,} from '../types/constraints';
import {createAcademicWizardFixture} from "../../../test/fixtures/academicWizardFixture.ts";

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


describe('Constraint schema', () => {
    it('accepts default academic constraints', () => {
        const result = constraintsSchema.safeParse(
            createDefaultConstraints(),
        );

        expect(result.success).toBe(true);
    });

    it('accepts an empty constraint configuration', () => {
        const result = constraintsSchema.safeParse([]);

        expect(result.success).toBe(true);
    });

    it.each([0, -1, Infinity, NaN])(
        'rejects invalid constraint weight: %s',
        (weight) => {
            const constraint = createConstraint(
                'NO_OVERLAP',
                { weight },
            );

            const result = constraintsSchema.safeParse([
                constraint,
            ]);

            expect(result.success).toBe(false);
        },
    );

    it('accepts positive decimal weights', () => {
        const constraint = createConstraint(
            'PREFERRED_TIME_SLOT',
            { weight: 0.5 },
        );

        expect(
            constraintsSchema.safeParse([constraint]).success,
        ).toBe(true);
    });

    it('rejects duplicate constraint IDs', () => {
        const first = createConstraint('NO_OVERLAP');

        const second = createConstraint(
            'REQUIRED_RESOURCE',
            { id: first.id },
        );

        const result = constraintsSchema.safeParse([
            first,
            second,
        ]);

        expect(result.success).toBe(false);
    });

    it('rejects duplicate constraint keys', () => {
        const first = createConstraint('NO_OVERLAP');

        const second = createConstraint(
            'NO_OVERLAP',
            { id: 'different-id' },
        );

        const result = constraintsSchema.safeParse([
            first,
            second,
        ]);

        expect(result.success).toBe(false);
    });

    it('rejects missing availability configuration', () => {
        const constraint = createConstraint(
            'AVAILABILITY',
            {
                availableTimeSlotIdsByResourceId: undefined,
            },
        );

        expect(
            constraintsSchema.safeParse([constraint]).success,
        ).toBe(false);
    });

    it('rejects missing preferred periods configuration', () => {
        const constraint = createConstraint(
            'PREFERRED_TIME_SLOT',
            {
                preferredTimeSlotIdsByActivityId: undefined,
            },
        );

        expect(
            constraintsSchema.safeParse([constraint]).success,
        ).toBe(false);
    });

    it.each([0, -1, 1.5, undefined])(
        'rejects invalid maximum consecutive lessons: %s',
        (maxConsecutive) => {
            const constraint = createConstraint(
                'MAX_CONSECUTIVE',
                { maxConsecutive },
            );

            expect(
                constraintsSchema.safeParse([constraint]).success,
            ).toBe(false);
        },
    );

    it('accepts a valid maximum consecutive lessons value', () => {
        const constraint = createConstraint(
            'MAX_CONSECUTIVE',
            { maxConsecutive: 3 },
        );

        expect(
            constraintsSchema.safeParse([constraint]).success,
        ).toBe(true);
    });

    it('rejects balanced workload with only one teacher', () => {
        const constraint = createConstraint(
            'BALANCED_WORKLOAD',
            {
                resourceIds: ['teacher-1'],
                allowedDifference: 1,
            },
        );

        expect(
            constraintsSchema.safeParse([constraint]).success,
        ).toBe(false);
    });

    it.each([-1, 1.5, undefined])(
        'rejects invalid allowed workload difference: %s',
        (allowedDifference) => {
            const constraint = createConstraint(
                'BALANCED_WORKLOAD',
                {
                    resourceIds: ['teacher-1', 'teacher-2'],
                    allowedDifference,
                },
            );

            expect(
                constraintsSchema.safeParse([constraint]).success,
            ).toBe(false);
        },
    );

    it('accepts balanced workload with zero allowed difference', () => {
        const constraint = createConstraint(
            'BALANCED_WORKLOAD',
            {
                resourceIds: ['teacher-1', 'teacher-2'],
                allowedDifference: 0,
            },
        );

        expect(
            constraintsSchema.safeParse([constraint]).success,
        ).toBe(true);
    });
});


describe('Constraint cross-reference validation', () => {
    it('accepts default constraints', () => {
        const values = createAcademicWizardFixture();

        expect(validateConstraints(values).success).toBe(true);
    });

    it('accepts valid resource availability', () => {
        const values = createAcademicWizardFixture({
            constraints: [
                createConstraint('AVAILABILITY', {
                    availableTimeSlotIdsByResourceId: {
                        'teacher-1': ['period-1'],
                        'group-1': ['period-2'],
                    },
                }),
            ],
        });

        expect(validateConstraints(values).success).toBe(true);
    });

    it('accepts a resource with no available periods', () => {
        const values = createAcademicWizardFixture({
            constraints: [
                createConstraint('AVAILABILITY', {
                    availableTimeSlotIdsByResourceId: {
                        'teacher-1': [],
                    },
                }),
            ],
        });

        expect(validateConstraints(values).success).toBe(true);
    });

    it('rejects availability for an unknown resource', () => {
        const values = createAcademicWizardFixture({
            constraints: [
                createConstraint('AVAILABILITY', {
                    availableTimeSlotIdsByResourceId: {
                        'unknown-resource': ['period-1'],
                    },
                }),
            ],
        });

        expect(validateConstraints(values).success).toBe(false);
    });

    it('rejects availability for an unknown period', () => {
        const values = createAcademicWizardFixture({
            constraints: [
                createConstraint('AVAILABILITY', {
                    availableTimeSlotIdsByResourceId: {
                        'teacher-1': ['unknown-period'],
                    },
                }),
            ],
        });

        expect(validateConstraints(values).success).toBe(false);
    });

    it('accepts valid preferred teaching periods', () => {
        const values = createAcademicWizardFixture({
            constraints: [
                createConstraint('PREFERRED_TIME_SLOT', {
                    preferredTimeSlotIdsByActivityId: {
                        'lesson-1': ['period-1'],
                    },
                }),
            ],
        });

        expect(validateConstraints(values).success).toBe(true);
    });

    it('rejects preferred periods for an unknown lesson', () => {
        const values = createAcademicWizardFixture({
            constraints: [
                createConstraint('PREFERRED_TIME_SLOT', {
                    preferredTimeSlotIdsByActivityId: {
                        'unknown-lesson': ['period-1'],
                    },
                }),
            ],
        });

        expect(validateConstraints(values).success).toBe(false);
    });

    it('rejects an unknown preferred teaching period', () => {
        const values = createAcademicWizardFixture({
            constraints: [
                createConstraint('PREFERRED_TIME_SLOT', {
                    preferredTimeSlotIdsByActivityId: {
                        'lesson-1': ['unknown-period'],
                    },
                }),
            ],
        });

        expect(validateConstraints(values).success).toBe(false);
    });

    it('accepts balanced workload for two valid teachers', () => {
        const values = createAcademicWizardFixture({
            constraints: [
                createConstraint('BALANCED_WORKLOAD', {
                    resourceIds: ['teacher-1', 'teacher-2'],
                    allowedDifference: 1,
                }),
            ],
        });

        expect(validateConstraints(values).success).toBe(true);
    });

    it('rejects balanced workload for an unknown teacher', () => {
        const values = createAcademicWizardFixture({
            constraints: [
                createConstraint('BALANCED_WORKLOAD', {
                    resourceIds: [
                        'teacher-1',
                        'unknown-teacher',
                    ],
                    allowedDifference: 1,
                }),
            ],
        });

        expect(validateConstraints(values).success).toBe(false);
    });

    it('rejects student groups in balanced teacher workload', () => {
        const values = createAcademicWizardFixture({
            constraints: [
                createConstraint('BALANCED_WORKLOAD', {
                    resourceIds: ['teacher-1', 'group-1'],
                    allowedDifference: 1,
                }),
            ],
        });

        expect(validateConstraints(values).success).toBe(false);
    });

    it('rejects references to a deleted teaching period', () => {
        const values = createAcademicWizardFixture({
            constraints: [
                createConstraint('AVAILABILITY', {
                    availableTimeSlotIdsByResourceId: {
                        'teacher-1': ['period-1'],
                    },
                }),
            ],
        });

        expect(validateConstraints(values).success).toBe(true);

        values.teachingPeriods = values.teachingPeriods.filter(
            (period) => period.id !== 'period-1',
        );

        expect(validateConstraints(values).success).toBe(false);
    });
});
