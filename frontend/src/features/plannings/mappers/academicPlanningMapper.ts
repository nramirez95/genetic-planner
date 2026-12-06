
import type { AcademicWizardValues } from '../../wizard/types/wizard';
import type { ConstraintValues } from '../../constraints/types/constraints';

import type {
    AcademicPlanningRequest,
    ConstraintRequest,
} from '../types/academicPlanning';

function toConstraintRequest(
    constraint: ConstraintValues,
): ConstraintRequest {
    const base: ConstraintRequest = {
        id: constraint.id,
        name: constraint.name,
        key: constraint.key,
        weight: constraint.weight,
    };

    switch (constraint.key) {
        case 'AVAILABILITY':
            return {
                ...base,
                availableTimeSlotIdsByResourceId:
                constraint.availableTimeSlotIdsByResourceId,
            };

        case 'PREFERRED_TIME_SLOT':
            return {
                ...base,
                preferredTimeSlotIdsByActivityId:
                constraint.preferredTimeSlotIdsByActivityId,
            };

        case 'MAX_CONSECUTIVE':
            return {
                ...base,
                maxConsecutive: constraint.maxConsecutive,
            };

        case 'BALANCED_WORKLOAD':
            return {
                ...base,
                resourceIds: constraint.resourceIds,
                allowedDifference: constraint.allowedDifference,
            };

        case 'NO_OVERLAP':
        case 'REQUIRED_RESOURCE':
        case 'LOCATION_CAPACITY':
            return base;
    }
}

export function toAcademicPlanningRequest(
    values: AcademicWizardValues,
): AcademicPlanningRequest {
    return {
        id: values.id,
        name: values.name.trim(),

        horizonStart: values.horizonStart,
        horizonEnd: values.horizonEnd,

        teachers: values.teachers.map((teacher) => ({
            id: teacher.id,
            name: teacher.name.trim(),
        })),

        studentGroups: values.studentGroups.map((group) => ({
            id: group.id,
            name: group.name.trim(),
            size: group.size,
        })),

        lessons: values.lessons.map((lesson) => ({
            id: lesson.id,
            name: lesson.name.trim(),
            teacherIds: lesson.teacherIds,
            studentGroupIds: lesson.studentGroupIds,
            allowedTeachingPeriodIds:
            lesson.allowedTeachingPeriodIds,
            allowedClassroomIds:
            lesson.allowedClassroomIds,
            requiredCapacity: lesson.requiredCapacity,
        })),

        classrooms: values.classrooms.map((classroom) => ({
            id: classroom.id,
            name: classroom.name.trim(),
            capacity: classroom.capacity,
        })),

        teachingPeriods: values.teachingPeriods.map((period) => ({
            id: period.id,
            start: period.start,
            end: period.end,
            label: period.label,
        })),

        constraints: values.constraints.map(toConstraintRequest),

        optimizationConfiguration: {
            populationSize:
            values.optimization.configuration.populationSize,
            generationLimit:
            values.optimization.configuration.generationLimit,
            mutationProbability:
            values.optimization.configuration.mutationProbability,
            crossoverProbability:
            values.optimization.configuration.crossoverProbability,
            eliteCount:
            values.optimization.configuration.eliteCount,
            randomSeed:
            values.optimization.configuration.randomSeed,
        },
    };
}
