
import type { AcademicWizardValues } from '../../features/wizard/types/wizard';
import {
    createDefaultOptimizationFormValues,
} from '../../features/optimization/constants/optimizationPresets';

import {
    createDefaultConstraints,
} from '../../features/constraints/constants/constraintDefinitions';

export function createAcademicWizardFixture(
    overrides: Partial<AcademicWizardValues> = {},
): AcademicWizardValues {
    return {
        id: 'planning-1',
        name: 'Academic test planning',

        horizonStart: '2026-12-07T08:00',
        horizonEnd: '2026-12-11T18:00',

        teachers: [
            {
                id: 'teacher-1',
                name: 'Teacher A',
            },
            {
                id: 'teacher-2',
                name: 'Teacher B',
            },
        ],

        studentGroups: [
            {
                id: 'group-1',
                name: 'Group A',
                size: 25,
            },
        ],

        lessons: [
            {
                id: 'lesson-1',
                name: 'Mathematics',
                teacherIds: ['teacher-1'],
                studentGroupIds: ['group-1'],
                allowedTeachingPeriodIds: null,
                allowedClassroomIds: null,
                requiredCapacity: 25,
            },
            {
                id: 'lesson-2',
                name: 'Physics',
                teacherIds: ['teacher-2'],
                studentGroupIds: ['group-1'],
                allowedTeachingPeriodIds: null,
                allowedClassroomIds: null,
                requiredCapacity: 25,
            },
        ],

        classrooms: [
            {
                id: 'classroom-1',
                name: 'Classroom A',
                capacity: 30,
            },
        ],

        teachingPeriods: [
            {
                id: 'period-1',
                start: '2026-12-07T09:00',
                end: '2026-12-07T10:00',
                label: 'Monday morning',
            },
            {
                id: 'period-2',
                start: '2026-12-07T10:00',
                end: '2026-12-07T11:00',
                label: 'Monday late morning',
            },
        ],

        constraints: createDefaultConstraints(),

        optimization: createDefaultOptimizationFormValues(),

        ...overrides,
    };
}
