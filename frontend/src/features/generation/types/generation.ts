import type {
    ConstraintEvaluationResponse,
    OptimizationMetrics,
} from '../../results/types/optimizationResult';

export interface AssignmentResponse {
    activityId: string;
    timeSlotId: string;
    resourceAssignments: Record<string, string[]>;
    locationId: string | null;
}

export interface ScheduleGenerationResponse
    extends OptimizationMetrics {
    assignments: AssignmentResponse[];
    constraintResults: ConstraintEvaluationResponse[];
}

export type GenerationPhase =
    | 'idle'
    | 'saving'
    | 'generating'
    | 'recovering'
    | 'error';

export interface PlanningValidationIssueResponse {
    code: string;
    message: string;
    entityType: string | null;
    entityId: string | null;
    field: string | null;
}

export interface GenerationFailure {
    phase: 'saving' | 'generating';
    message: string;
    status: number | null;
    issues: PlanningValidationIssueResponse[];
    outcomeUnknown: boolean;
}

export type GenerationStatus =
    | 'NOT_STARTED'
    | 'RUNNING'
    | 'BUSY'
    | 'COMPLETED'
    | 'NOT_FOUND';

export interface GenerationStatusResponse {
    planningId: string;
    status: GenerationStatus;
}