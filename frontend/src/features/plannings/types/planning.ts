/**
 * Minimal representation of a planning configuration
 * used by the Dashboard and planning details.
 *
 * The backend returns additional configuration fields.
 * They will be modeled when the corresponding features
 * require them.
 */
export interface PlanningSummary {
    id: string;
    name: string;
    templateType: string | null;
    hasResult: boolean;
    horizonStart: string;
    horizonEnd: string;
    resources: { id: string }[];
    activities: { id: string }[];
    timeSlots: { id: string }[];
    constraints: PlanningConstraintSummary[];
}

export interface PlanningConstraintSummary {
    id: string;
    name?: string | null;
    key?: string | null;
}