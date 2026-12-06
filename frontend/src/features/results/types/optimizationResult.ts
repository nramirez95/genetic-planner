export interface OptimizationMetrics {
    planningId: string;
    feasible: boolean;
    fitness: number;
    hardPenalty: number;
    softPenalty: number;
    generationsExecuted: number;
    executionTimeMillis: number;
    randomSeed: number;
}

export interface ConstraintViolationResponse {
    message: string;
    penalty: number;
    relatedEntityIds: string[];
}

export interface ConstraintEvaluationResponse {
    constraintId: string;
    type: string;
    violations: number;
    rawPenalty: number;
    weight: number;
    weightedPenalty: number;
    violationDetails: ConstraintViolationResponse[];
}

export interface ResultActivityResponse {
    id: string;
    name: string;
    type: string | null;
}

export interface ResultTimeSlotResponse {
    id: string;
    start: string;
    end: string;
    label: string | null;
}

export interface ResultResourceResponse {
    id: string;
    name: string;
    typeId: string;
}

export interface ResultLocationResponse {
    id: string;
    name: string;
    type: string | null;
}

export interface ResultAssignmentResponse {
    activity: ResultActivityResponse;
    timeSlot: ResultTimeSlotResponse;
    resources: ResultResourceResponse[];
    location: ResultLocationResponse | null;
}

export interface OptimizationResultResponse
    extends OptimizationMetrics {
    assignments: ResultAssignmentResponse[];
    constraintResults: ConstraintEvaluationResponse[];
}