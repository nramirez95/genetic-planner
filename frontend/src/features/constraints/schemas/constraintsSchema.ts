import { z } from 'zod';

import type { AcademicWizardValues } from '../../wizard/types/wizard';
import { CONSTRAINT_KEYS } from '../types/constraints';

const constraintSchema = z.object({
    id: z.string().trim().min(1, 'Constraint ID is required.'),
    name: z.string().trim().min(1, 'Constraint name is required.'),
    key: z.enum(CONSTRAINT_KEYS),
    weight: z.number()
        .finite('Weight must be a finite number.')
        .positive('Weight must be greater than zero.'),

    availableTimeSlotIdsByResourceId:
        z.record(z.string(), z.array(z.string())).optional(),

    preferredTimeSlotIdsByActivityId:
        z.record(z.string(), z.array(z.string())).optional(),

    maxConsecutive: z.number().int().min(1).optional(),
    resourceIds: z.array(z.string()).optional(),
    allowedDifference: z.number().int().min(0).optional(),
});

export const constraintsSchema = z.array(constraintSchema)
    .superRefine((constraints, ctx) => {
        const seenIds = new Set<string>();
        const seenKeys = new Set<string>();

        constraints.forEach((constraint, index) => {
            if (seenIds.has(constraint.id)) {
                ctx.addIssue({
                    code: 'custom',
                    path: [index, 'id'],
                    message: 'Duplicate constraint ID.',
                });
            }
            seenIds.add(constraint.id);

            if (seenKeys.has(constraint.key)) {
                ctx.addIssue({
                    code: 'custom',
                    path: [index, 'key'],
                    message: 'This constraint is already configured.',
                });
            }
            seenKeys.add(constraint.key);

            switch (constraint.key) {
                case 'AVAILABILITY':
                    if (!constraint.availableTimeSlotIdsByResourceId) {
                        ctx.addIssue({
                            code: 'custom',
                            path: [index, 'availableTimeSlotIdsByResourceId'],
                            message: 'Availability configuration is required.',
                        });
                    }
                    break;

                case 'PREFERRED_TIME_SLOT':
                    if (!constraint.preferredTimeSlotIdsByActivityId) {
                        ctx.addIssue({
                            code: 'custom',
                            path: [index, 'preferredTimeSlotIdsByActivityId'],
                            message: 'Preferred periods configuration is required.',
                        });
                    }
                    break;

                case 'MAX_CONSECUTIVE':
                    if (constraint.maxConsecutive === undefined) {
                        ctx.addIssue({
                            code: 'custom',
                            path: [index, 'maxConsecutive'],
                            message: 'Maximum consecutive lessons is required.',
                        });
                    }
                    break;

                case 'BALANCED_WORKLOAD':
                    if (!constraint.resourceIds ||
                        constraint.resourceIds.length < 2) {
                        ctx.addIssue({
                            code: 'custom',
                            path: [index, 'resourceIds'],
                            message: 'Select at least two teachers.',
                        });
                    }

                    if (constraint.allowedDifference === undefined) {
                        ctx.addIssue({
                            code: 'custom',
                            path: [index, 'allowedDifference'],
                            message: 'Allowed difference is required.',
                        });
                    }
                    break;
            }
        });
    });

export function validateConstraints(values: AcademicWizardValues) {
    const result = constraintsSchema.safeParse(values.constraints);

    if (!result.success) {
        return result;
    }

    const issues: Array<{
        index: number;
        field: string;
        message: string;
    }> = [];

    const resourceIds = new Set([
        ...values.teachers.map((teacher) => teacher.id),
        ...values.studentGroups.map((group) => group.id),
    ]);

    const teacherIds = new Set(
        values.teachers.map((teacher) => teacher.id),
    );

    const lessonIds = new Set(
        values.lessons.map((lesson) => lesson.id),
    );

    const periodIds = new Set(
        values.teachingPeriods.map((period) => period.id),
    );

    result.data.forEach((constraint, index) => {
        if (constraint.key === 'AVAILABILITY') {
            Object.entries(
                constraint.availableTimeSlotIdsByResourceId ?? {},
            ).forEach(([resourceId, availablePeriods]) => {
                if (!resourceIds.has(resourceId)) {
                    issues.push({
                        index,
                        field: 'availableTimeSlotIdsByResourceId',
                        message: `Unknown resource: ${resourceId}.`,
                    });
                }

                availablePeriods.forEach((periodId) => {
                    if (!periodIds.has(periodId)) {
                        issues.push({
                            index,
                            field: 'availableTimeSlotIdsByResourceId',
                            message: `Unknown teaching period: ${periodId}.`,
                        });
                    }
                });
            });
        }

        if (constraint.key === 'PREFERRED_TIME_SLOT') {
            Object.entries(
                constraint.preferredTimeSlotIdsByActivityId ?? {},
            ).forEach(([lessonId, preferredPeriods]) => {
                if (!lessonIds.has(lessonId)) {
                    issues.push({
                        index,
                        field: 'preferredTimeSlotIdsByActivityId',
                        message: `Unknown lesson: ${lessonId}.`,
                    });
                }

                preferredPeriods.forEach((periodId) => {
                    if (!periodIds.has(periodId)) {
                        issues.push({
                            index,
                            field: 'preferredTimeSlotIdsByActivityId',
                            message: `Unknown teaching period: ${periodId}.`,
                        });
                    }
                });
            });
        }

        if (constraint.key === 'BALANCED_WORKLOAD') {
            (constraint.resourceIds ?? []).forEach((resourceId) => {
                if (!teacherIds.has(resourceId)) {
                    issues.push({
                        index,
                        field: 'resourceIds',
                        message: `Unknown teacher: ${resourceId}.`,
                    });
                }
            });
        }
    });

    return {
        success: issues.length === 0,
        issues,
    };
}