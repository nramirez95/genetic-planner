import type {
    ConstraintKey,
    ConstraintType,
    ConstraintValues,
} from '../types/constraints';

export interface ConstraintDefinition {
    key: ConstraintKey;
    name: string;
    description: string;
    type: ConstraintType;
    defaultWeight: number;
    defaultEnabled: boolean;
}

export const CONSTRAINT_DEFINITIONS: ConstraintDefinition[] = [
    {
        key: 'NO_OVERLAP',
        name: 'No overlapping assignments',
        description:
            'Prevent teachers and student groups from being assigned to overlapping lessons.',
        type: 'HARD',
        defaultWeight: 1000,
        defaultEnabled: true,
    },
    {
        key: 'REQUIRED_RESOURCE',
        name: 'Required academic resources',
        description:
            'Ensure lessons receive their required teachers and student groups.',
        type: 'HARD',
        defaultWeight: 1000,
        defaultEnabled: true,
    },
    {
        key: 'LOCATION_CAPACITY',
        name: 'Classroom capacity',
        description:
            'Ensure classrooms have enough capacity for their assigned lessons.',
        type: 'HARD',
        defaultWeight: 1000,
        defaultEnabled: true,
    },
    {
        key: 'AVAILABILITY',
        name: 'Resource availability',
        description:
            'Restrict teachers or student groups to their available teaching periods.',
        type: 'HARD',
        defaultWeight: 1000,
        defaultEnabled: false,
    },
    {
        key: 'PREFERRED_TIME_SLOT',
        name: 'Preferred teaching periods',
        description:
            'Prefer selected teaching periods for individual lessons.',
        type: 'SOFT',
        defaultWeight: 10,
        defaultEnabled: false,
    },
    {
        key: 'MAX_CONSECUTIVE',
        name: 'Maximum consecutive lessons',
        description:
            'Discourage scheduling more than the configured number of consecutive lessons.',
        type: 'SOFT',
        defaultWeight: 10,
        defaultEnabled: false,
    },
    {
        key: 'BALANCED_WORKLOAD',
        name: 'Balanced teacher workload',
        description:
            'Encourage an even distribution of lesson assignments among selected teachers.',
        type: 'SOFT',
        defaultWeight: 10,
        defaultEnabled: false,
    },
];

export function createDefaultConstraint(
    definition: ConstraintDefinition,
): ConstraintValues {
    const constraint: ConstraintValues = {
        id: `academic-${definition.key.toLowerCase().replaceAll('_', '-')}`,
        name: definition.name,
        key: definition.key,
        weight: definition.defaultWeight,
    };

    switch (definition.key) {
        case 'AVAILABILITY':
            constraint.availableTimeSlotIdsByResourceId = {};
            break;

        case 'PREFERRED_TIME_SLOT':
            constraint.preferredTimeSlotIdsByActivityId = {};
            break;

        case 'MAX_CONSECUTIVE':
            constraint.maxConsecutive = 3;
            break;

        case 'BALANCED_WORKLOAD':
            constraint.resourceIds = [];
            constraint.allowedDifference = 1;
            break;
    }

    return constraint;
}

export function createDefaultConstraints(): ConstraintValues[] {
    return CONSTRAINT_DEFINITIONS
        .filter((definition) => definition.defaultEnabled)
        .map(createDefaultConstraint);
}