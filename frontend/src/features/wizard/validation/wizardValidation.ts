import type { FieldPath } from 'react-hook-form';

import { basicsSchema } from '../schemas/basicsSchema';

import {
    resourcesSchema,
} from '../../resources/schemas/resourcesSchema';

import {
    validateActivities,
} from '../../activities/schemas/activitiesSchema';

import {
    validateTeachingPeriods,
} from '../../scheduling/schemas/teachingPeriodsSchema';

import {
    classroomsSchema,
} from '../../scheduling/schemas/classroomsSchema';

import {
    validateConstraints,
} from '../../constraints/schemas/constraintsSchema';

import {
    optimizationFormSchema,
} from '../../optimization/schemas/optimizationSchema';

import {
    WIZARD_STEPS,
    type AcademicWizardValues,
} from '../types/wizard';

import type {
    ConfigurableWizardStepId,
    WizardValidationIssue,
    WizardValidationResult,
} from '../types/wizardValidation';

type WizardFieldPath = FieldPath<AcademicWizardValues>;

interface SchemaIssue {
    path: readonly PropertyKey[];
    message: string;
}

interface IndexedIssue {
    index: number;
    field: string;
    message: string;
}

export const CONFIGURABLE_WIZARD_STEPS =
    WIZARD_STEPS
        .filter(
            (step) => step.id !== 'review',
        )
        .map(
            (step) => step.id as ConfigurableWizardStepId,
        );

export const STEP_FIELDS = {
    basics: [
        'name',
        'horizonStart',
        'horizonEnd',
    ],
    resources: [
        'teachers',
        'studentGroups',
    ],
    activities: [
        'lessons',
    ],
    timeSlotsLocations: [
        'teachingPeriods',
        'classrooms',
    ],
    constraints: [
        'constraints',
    ],
    optimization: [
        'optimization',
    ],
} satisfies Record<
    ConfigurableWizardStepId,
    WizardFieldPath[]
>;

function createResult(
    issues: WizardValidationIssue[],
): WizardValidationResult {
    return {
        valid: issues.length === 0,
        issues,
    };
}

function mapSchemaIssues(
    stepId: ConfigurableWizardStepId,
    issues: readonly SchemaIssue[],
    prefix?: WizardFieldPath,
    maxDepth?: number,
): WizardValidationIssue[] {
    return issues.map((issue) => {
        const segments = [
            ...(prefix ? [prefix] : []),
            ...issue.path.map(String),
        ];

        const path = segments
            .slice(0, maxDepth ?? segments.length)
            .join('.');

        return {
            stepId,
            path: (
                path || STEP_FIELDS[stepId][0]
            ) as WizardFieldPath,
            message: issue.message,
        };
    });
}

function mapIndexedIssues(
    stepId: ConfigurableWizardStepId,
    prefix: WizardFieldPath,
    issues: readonly IndexedIssue[],
): WizardValidationIssue[] {
    return issues.map((issue) => ({
        stepId,
        path:
            `${prefix}.${issue.index}.${issue.field}` as
                WizardFieldPath,
        message: issue.message,
    }));
}

export function validateWizardStep(
    stepId: ConfigurableWizardStepId,
    values: AcademicWizardValues,
): WizardValidationResult {
    switch (stepId) {
        case 'basics': {
            const result = basicsSchema.safeParse({
                name: values.name,
                horizonStart: values.horizonStart,
                horizonEnd: values.horizonEnd,
            });

            return createResult(
                result.success
                    ? []
                    : mapSchemaIssues(
                        stepId,
                        result.error.issues,
                    ),
            );
        }

        case 'resources': {
            const result = resourcesSchema.safeParse({
                teachers: values.teachers,
                studentGroups: values.studentGroups,
            });

            return createResult(
                result.success
                    ? []
                    : mapSchemaIssues(
                        stepId,
                        result.error.issues,
                    ),
            );
        }

        case 'activities': {
            const result = validateActivities(values);

            if (!result.success) {
                return createResult(
                    mapSchemaIssues(
                        stepId,
                        result.error.issues,
                        'lessons',
                        3,
                    ),
                );
            }

            return createResult(
                mapIndexedIssues(
                    stepId,
                    'lessons',
                    result.issues,
                ),
            );
        }

        case 'timeSlotsLocations': {
            const issues: WizardValidationIssue[] = [];

            if (values.teachingPeriods.length === 0) {
                issues.push({
                    stepId,
                    path: 'teachingPeriods',
                    message: 'Add at least one teaching period.',
                });
            }

            const periodsResult =
                validateTeachingPeriods(
                    values.teachingPeriods,
                    values.horizonStart,
                    values.horizonEnd,
                );

            if (!periodsResult.success) {
                issues.push(
                    ...mapSchemaIssues(
                        stepId,
                        periodsResult.error.issues,
                        'teachingPeriods',
                    ),
                );
            } else {
                issues.push(
                    ...mapIndexedIssues(
                        stepId,
                        'teachingPeriods',
                        periodsResult.issues,
                    ),
                );
            }

            const classroomsResult =
                classroomsSchema.safeParse(
                    values.classrooms,
                );

            if (!classroomsResult.success) {
                issues.push(
                    ...mapSchemaIssues(
                        stepId,
                        classroomsResult.error.issues,
                        'classrooms',
                    ),
                );
            }

            return createResult(issues);
        }

        case 'constraints': {
            const result = validateConstraints(values);

            if ('error' in result) {
                return createResult(
                    mapSchemaIssues(
                        stepId,
                        result.error.issues,
                        'constraints',
                        3,
                    ),
                );
            }

            return createResult(
                mapIndexedIssues(
                    stepId,
                    'constraints',
                    result.issues,
                ),
            );
        }

        case 'optimization': {
            const result =
                optimizationFormSchema.safeParse(
                    values.optimization,
                );

            return createResult(
                result.success
                    ? []
                    : mapSchemaIssues(
                        stepId,
                        result.error.issues,
                        'optimization',
                    ),
            );
        }
    }
}

export function validateWizard(
    values: AcademicWizardValues,
): WizardValidationResult {
    const issues = CONFIGURABLE_WIZARD_STEPS.flatMap(
        (stepId) =>
            validateWizardStep(stepId, values).issues,
    );

    return createResult(issues);
}