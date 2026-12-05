export const CONSTRAINT_KEYS = [
    'NO_OVERLAP',
    'AVAILABILITY',
    'REQUIRED_RESOURCE',
    'LOCATION_CAPACITY',
    'PREFERRED_TIME_SLOT',
    'MAX_CONSECUTIVE',
    'BALANCED_WORKLOAD',
] as const;

export type ConstraintKey = (typeof CONSTRAINT_KEYS)[number];

export type ConstraintType = 'HARD' | 'SOFT';

export interface ConstraintValues {
    id: string;
    name: string;
    key: ConstraintKey;
    weight: number;

    availableTimeSlotIdsByResourceId?: Record<string, string[]>;
    preferredTimeSlotIdsByActivityId?: Record<string, string[]>;
    maxConsecutive?: number;
    resourceIds?: string[];
    allowedDifference?: number;
}