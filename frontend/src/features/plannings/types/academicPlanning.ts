
import type { ConstraintKey } from '../../constraints/types/constraints';
import type {
    OptimizationConfiguration,
} from '../../optimization/types/optimization';

export interface AcademicTeacherRequest {
    id: string;
    name: string;
}

export interface AcademicStudentGroupRequest {
    id: string;
    name: string;
    size: number | null;
}

export interface AcademicLessonRequest {
    id: string;
    name: string;
    teacherIds: string[];
    studentGroupIds: string[];
    allowedTeachingPeriodIds: string[] | null;
    allowedClassroomIds: string[] | null;
    requiredCapacity: number | null;
}

export interface AcademicClassroomRequest {
    id: string;
    name: string;
    capacity: number | null;
}

export interface AcademicTeachingPeriodRequest {
    id: string;
    start: string;
    end: string;
    label: string | null;
}

export interface ConstraintRequest {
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

export interface AcademicPlanningRequest {
    id: string;
    name: string;
    horizonStart: string;
    horizonEnd: string;

    teachers: AcademicTeacherRequest[];
    studentGroups: AcademicStudentGroupRequest[];
    lessons: AcademicLessonRequest[];
    classrooms: AcademicClassroomRequest[];
    teachingPeriods: AcademicTeachingPeriodRequest[];

    constraints: ConstraintRequest[];

    optimizationConfiguration: OptimizationConfiguration;
}
