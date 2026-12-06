import { describe, expect, it } from 'vitest';

import {
    createAcademicWizardFixture,
} from '../../../test/fixtures/academicWizardFixture';

import {
    createDefaultConstraint,
    CONSTRAINT_DEFINITIONS,
} from '../../constraints/constants/constraintDefinitions';

import {
    CONFIGURABLE_WIZARD_STEPS,
    validateWizardStep,
    validateWizard,
} from './wizardValidation';

import type {
    AcademicWizardValues,
} from '../types/wizard';

import type {
    ConfigurableWizardStepId,
} from '../types/wizardValidation';

describe('validateWizardStep', () => {
    it.each(CONFIGURABLE_WIZARD_STEPS)(
        'accepts valid %s configuration',
        (stepId) => {
            const result = validateWizardStep(
                stepId,
                createAcademicWizardFixture(),
            );

            expect(result.valid).toBe(true);
            expect(result.issues).toEqual([]);
        },
    );

    const invalidCases: Array<{
        stepId: ConfigurableWizardStepId;
        path: string;
        modify: (values: AcademicWizardValues) => void;
    }> = [
        {
            stepId: 'basics',
            path: 'name',
            modify: (values) => {
                values.name = '';
            },
        },
        {
            stepId: 'resources',
            path: 'teachers.0.name',
            modify: (values) => {
                values.teachers[0].name = '';
            },
        },
        {
            stepId: 'resources',
            path: 'studentGroups.0.size',
            modify: (values) => {
                values.studentGroups[0].size = -1;
            },
        },
        {
            stepId: 'activities',
            path: 'lessons.0.name',
            modify: (values) => {
                values.lessons[0].name = '';
            },
        },
        {
            stepId: 'timeSlotsLocations',
            path: 'teachingPeriods.0.end',
            modify: (values) => {
                values.teachingPeriods[0].end =
                    values.teachingPeriods[0].start;
            },
        },
        {
            stepId: 'timeSlotsLocations',
            path: 'classrooms.0.capacity',
            modify: (values) => {
                values.classrooms[0].capacity = -1;
            },
        },
        {
            stepId: 'constraints',
            path: 'constraints.0.weight',
            modify: (values) => {
                values.constraints[0].weight = 0;
            },
        },
        {
            stepId: 'optimization',
            path: 'optimization.configuration.populationSize',
            modify: (values) => {
                values.optimization.configuration.populationSize = 0;
            },
        },
        {
            stepId: 'optimization',
            path: 'optimization.configuration.eliteCount',
            modify: (values) => {
                values.optimization.configuration.eliteCount =
                    values.optimization.configuration.populationSize;
            },
        },
    ];

    it.each(invalidCases)(
        'detects invalid $path in $stepId',
        ({ stepId, path, modify }) => {
            const values = createAcademicWizardFixture();

            modify(values);

            const result = validateWizardStep(
                stepId,
                values,
            );

            expect(result.valid).toBe(false);

            expect(result.issues).toEqual(
                expect.arrayContaining([
                    expect.objectContaining({
                        stepId,
                        path,
                        message: expect.any(String),
                    }),
                ]),
            );
        },
    );

    it('preserves collection-level resource errors', () => {
        const values = createAcademicWizardFixture();

        values.teachers[1].id = values.teachers[0].id;

        const result = validateWizardStep(
            'resources',
            values,
        );

        expect(result.valid).toBe(false);

        expect(result.issues).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    stepId: 'resources',
                    path: 'teachers',
                }),
            ]),
        );
    });

    it('collects period and classroom errors together', () => {
        const values = createAcademicWizardFixture();

        values.teachingPeriods[0].end =
            values.teachingPeriods[0].start;

        values.classrooms[0].capacity = -1;

        const result = validateWizardStep(
            'timeSlotsLocations',
            values,
        );

        expect(result.valid).toBe(false);

        expect(result.issues.map((issue) => issue.path))
            .toEqual(
                expect.arrayContaining([
                    'teachingPeriods.0.end',
                    'classrooms.0.capacity',
                ]),
            );
    });

    it('only validates the requested step', () => {
        const values = createAcademicWizardFixture({
            name: '',
        });

        const result = validateWizardStep(
            'resources',
            values,
        );

        expect(result.valid).toBe(true);
        expect(result.issues).toEqual([]);
    });
});

describe('validateWizard', () => {
    it('accepts a complete valid planning', () => {
        expect(
            validateWizard(
                createAcademicWizardFixture(),
            ),
        ).toEqual({
            valid: true,
            issues: [],
        });
    });

    it('collects errors from multiple steps', () => {
        const values = createAcademicWizardFixture();

        values.name = '';
        values.teachers[0].name = '';
        values.lessons[0].name = '';
        values.classrooms[0].capacity = -1;
        values.constraints[0].weight = 0;
        values.optimization.configuration.generationLimit = 0;

        const result = validateWizard(values);

        expect(result.valid).toBe(false);

        expect(
            [...new Set(
                result.issues.map(
                    (issue) => issue.stepId,
                ),
            )],
        ).toEqual(CONFIGURABLE_WIZARD_STEPS);
    });

    it('does not modify wizard values', () => {
        const values = createAcademicWizardFixture();

        values.name = '  Academic planning  ';
        values.teachers[0].name = '  Teacher A  ';

        const original = structuredClone(values);

        validateWizard(values);

        expect(values).toEqual(original);
    });

    it('returns no issues after correcting invalid values', () => {
        const values = createAcademicWizardFixture();

        values.name = '';

        expect(validateWizard(values).valid).toBe(false);

        values.name = 'Corrected planning';

        expect(validateWizard(values)).toEqual({
            valid: true,
            issues: [],
        });
    });
});

describe('cross-step validation', () => {
    it('detects a removed teacher referenced by a lesson', () => {
        const values = createAcademicWizardFixture();

        values.teachers = values.teachers.filter(
            (teacher) => teacher.id !== 'teacher-1',
        );

        expect(validateWizard(values).issues).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    stepId: 'activities',
                    path: 'lessons.0.teacherIds',
                }),
            ]),
        );
    });

    it('detects a removed student group', () => {
        const values = createAcademicWizardFixture({
            studentGroups: [],
        });

        expect(validateWizard(values).issues).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    stepId: 'activities',
                    path: 'lessons.0.studentGroupIds',
                }),
            ]),
        );
    });

    it('detects a removed classroom', () => {
        const values = createAcademicWizardFixture();

        values.lessons[0].allowedClassroomIds = [
            'classroom-1',
        ];

        values.classrooms = [];

        expect(validateWizard(values).issues).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    stepId: 'activities',
                    path: 'lessons.0.allowedClassroomIds',
                }),
            ]),
        );
    });

    it('detects a removed teaching period', () => {
        const values = createAcademicWizardFixture();

        values.lessons[0].allowedTeachingPeriodIds = [
            'period-1',
        ];

        values.teachingPeriods =
            values.teachingPeriods.filter(
                (period) => period.id !== 'period-1',
            );

        expect(validateWizard(values).issues).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    stepId: 'activities',
                    path: 'lessons.0.allowedTeachingPeriodIds',
                }),
            ]),
        );
    });

    it('detects periods outside a modified horizon', () => {
        const values = createAcademicWizardFixture({
            horizonStart: '2026-12-07T12:00',
        });

        expect(validateWizard(values).issues).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    stepId: 'timeSlotsLocations',
                    path: 'teachingPeriods.0.start',
                }),
            ]),
        );
    });

    it('detects a removed resource referenced by availability', () => {
        const values = createAcademicWizardFixture();

        const definition = CONSTRAINT_DEFINITIONS.find(
            (item) => item.key === 'AVAILABILITY',
        )!;

        const constraint = createDefaultConstraint(
            definition,
        );

        constraint.availableTimeSlotIdsByResourceId = {
            'teacher-1': ['period-1'],
        };

        values.constraints.push(constraint);

        expect(validateWizard(values).valid).toBe(true);

        values.teachers = values.teachers.filter(
            (teacher) => teacher.id !== 'teacher-1',
        );

        expect(validateWizard(values).issues).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    stepId: 'constraints',
                    path: 'constraints.3.availableTimeSlotIdsByResourceId',
                }),
            ]),
        );
    });

    it('detects a removed lesson referenced by preferences', () => {
        const values = createAcademicWizardFixture();

        const definition = CONSTRAINT_DEFINITIONS.find(
            (item) => item.key === 'PREFERRED_TIME_SLOT',
        )!;

        const constraint = createDefaultConstraint(
            definition,
        );

        constraint.preferredTimeSlotIdsByActivityId = {
            'lesson-1': ['period-1'],
        };

        values.constraints.push(constraint);

        expect(validateWizard(values).valid).toBe(true);

        values.lessons = values.lessons.filter(
            (lesson) => lesson.id !== 'lesson-1',
        );

        expect(validateWizard(values).issues).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    stepId: 'constraints',
                    path: 'constraints.3.preferredTimeSlotIdsByActivityId',
                }),
            ]),
        );
    });

    it('preserves unrestricted and empty selections', () => {
        const values = createAcademicWizardFixture();

        values.lessons[0].allowedTeachingPeriodIds = null;
        values.lessons[0].allowedClassroomIds = [];

        expect(validateWizard(values).valid).toBe(true);
    });
});