import type { EventInput } from '@fullcalendar/core';

import type {
    ResultAssignmentResponse,
} from '../types/optimizationResult';

const ACTIVITY_COLORS = [
    { background: '#FCE6D7', foreground: '#943500' },
    { background: '#DCEFEB', foreground: '#105E60' },
    { background: '#EDE6F5', foreground: '#65458B' },
    { background: '#E0EAF5', foreground: '#345B88' },
    { background: '#F5EACF', foreground: '#76520A' },
    { background: '#E5EDDE', foreground: '#456238' },
    { background: '#F5E1E5', foreground: '#873D50' },
    { background: '#EDE8E1', foreground: '#625344' },
    { background: '#DEF1F2', foreground: '#225E6C' },
] as const;

export function getActivityColor(activityId: string) {
    let hash = 0;

    for (let index = 0; index < activityId.length; index++) {
        hash = (
            Math.imul(31, hash) +
            activityId.charCodeAt(index)
        ) | 0;
    }

    return ACTIVITY_COLORS[
    (hash >>> 0) % ACTIVITY_COLORS.length
        ];
}

export function toScheduleEvents(
    assignments: readonly ResultAssignmentResponse[],
): EventInput[] {
    return assignments.map((assignment) => {
        const color = getActivityColor(
            assignment.activity.id,
        );

        return {
            id: assignment.activity.id,
            title: assignment.activity.name,
            start: assignment.timeSlot.start,
            end: assignment.timeSlot.end,
            allDay: false,
            editable: false,

            backgroundColor: color.background,
            borderColor: color.foreground,
            textColor: color.foreground,

            extendedProps: {
                assignment,
            },
        };
    });
}

export function getInitialScheduleDate(
    assignments: readonly ResultAssignmentResponse[],
): string | undefined {
    return assignments
        .map((assignment) => assignment.timeSlot.start)
        .sort()[0]
        ?.slice(0, 10);
}

interface ScheduleTimeRange {
    slotMinTime: string;
    slotMaxTime: string;
}

const FULL_DAY_RANGE: ScheduleTimeRange = {
    slotMinTime: '00:00:00',
    slotMaxTime: '24:00:00',
};

function getMinutesOfDay(dateTime: string): number {
    const hours = Number(dateTime.slice(11, 13));
    const minutes = Number(dateTime.slice(14, 16));

    return hours * 60 + minutes;
}

function formatSlotHour(hour: number): string {
    return `${String(hour).padStart(2, '0')}:00:00`;
}

export function getScheduleTimeRange(
    assignments: readonly ResultAssignmentResponse[],
): ScheduleTimeRange {
    if (assignments.length === 0) {
        return FULL_DAY_RANGE;
    }

    const containsOvernightAssignment = assignments.some(
        ({ timeSlot }) =>
            timeSlot.start.slice(0, 10) !==
            timeSlot.end.slice(0, 10),
    );

    if (containsOvernightAssignment) {
        return FULL_DAY_RANGE;
    }

    const earliestStart = Math.min(
        ...assignments.map(({ timeSlot }) =>
            getMinutesOfDay(timeSlot.start),
        ),
    );

    const latestEnd = Math.max(
        ...assignments.map(({ timeSlot }) =>
            getMinutesOfDay(timeSlot.end),
        ),
    );

    const startHour = Math.max(
        0,
        Math.floor(earliestStart / 60) - 1,
    );

    const endHour = Math.min(
        24,
        Math.ceil(latestEnd / 60) + 1,
    );

    return {
        slotMinTime: formatSlotHour(startHour),
        slotMaxTime: formatSlotHour(endHour),
    };
}