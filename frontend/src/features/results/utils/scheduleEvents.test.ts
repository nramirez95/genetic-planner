import { describe, expect, it } from 'vitest';

import type {
    ResultAssignmentResponse,
} from '../types/optimizationResult';

import {
    getActivityColor,
    getInitialScheduleDate, getScheduleTimeRange,
    toScheduleEvents,
} from './scheduleEvents';

const assignment: ResultAssignmentResponse = {
    activity: {
        id: 'lesson-1',
        name: 'Mathematics',
        type: null,
    },
    timeSlot: {
        id: 'period-1',
        start: '2026-12-07T09:00',
        end: '2026-12-07T10:00',
        label: null,
    },
    resources: [
        {
            id: 'teacher-1',
            name: 'Teacher A',
            typeId: 'TEACHER',
        },
    ],
    location: {
        id: 'classroom-1',
        name: 'Classroom A',
        type: null,
    },
};

describe('toScheduleEvents', () => {
    it('maps an assignment to a calendar event', () => {
        const color = getActivityColor(
            assignment.activity.id,
        );

        expect(toScheduleEvents([assignment])).toEqual([
            {
                id: 'lesson-1',
                title: 'Mathematics',
                start: '2026-12-07T09:00',
                end: '2026-12-07T10:00',
                allDay: false,
                editable: false,
                backgroundColor: color.background,
                borderColor: color.foreground,
                textColor: color.foreground,
                extendedProps: {
                    assignment,
                },
            },
        ]);
    });

    it('supports assignments without a location', () => {
        const withoutLocation = {
            ...assignment,
            location: null,
        };

        expect(
            toScheduleEvents([withoutLocation])[0]
                .extendedProps?.assignment,
        ).toEqual(withoutLocation);
    });

    it('returns no events for an empty schedule', () => {
        expect(toScheduleEvents([])).toEqual([]);
    });

    it('preserves simultaneous assignments', () => {
        const simultaneousAssignment = {
            ...assignment,
            activity: {
                ...assignment.activity,
                id: 'lesson-2',
            },
        };

        expect(
            toScheduleEvents([
                assignment,
                simultaneousAssignment,
            ]),
        ).toHaveLength(2);
    });
});

describe('getInitialScheduleDate', () => {
    it('returns the earliest assignment date', () => {
        const earlierAssignment = {
            ...assignment,
            timeSlot: {
                ...assignment.timeSlot,
                start: '2026-12-01T10:00',
                end: '2026-12-01T11:00',
            },
        };

        expect(
            getInitialScheduleDate([
                assignment,
                earlierAssignment,
            ]),
        ).toBe('2026-12-01');
    });

    it('returns undefined for an empty schedule', () => {
        expect(getInitialScheduleDate([]))
            .toBeUndefined();
    });
});

describe('getActivityColor', () => {
    it('returns a consistent color for the same activity', () => {
        expect(getActivityColor('lesson-1'))
            .toEqual(getActivityColor('lesson-1'));
    });

    it('provides multiple colors for different activities', () => {
        const colors = new Set(
            Array.from({ length: 20 }, (_, index) =>
                getActivityColor(`lesson-${index}`)
                    .background,
            ),
        );

        expect(colors.size).toBeGreaterThan(1);
    });

    it('returns valid hexadecimal colors', () => {
        const color = getActivityColor('lesson-1');

        expect(color.background)
            .toMatch(/^#[0-9A-Fa-f]{6}$/);

        expect(color.foreground)
            .toMatch(/^#[0-9A-Fa-f]{6}$/);
    });
});

describe('getScheduleTimeRange', () => {
    it('includes one hour of padding', () => {
        expect(getScheduleTimeRange([assignment]))
            .toEqual({
                slotMinTime: '08:00:00',
                slotMaxTime: '11:00:00',
            });
    });

    it('includes assignments at different times', () => {
        const afternoonAssignment = {
            ...assignment,
            timeSlot: {
                ...assignment.timeSlot,
                start: '2026-12-07T16:00',
                end: '2026-12-07T18:00',
            },
        };

        expect(
            getScheduleTimeRange([
                assignment,
                afternoonAssignment,
            ]),
        ).toEqual({
            slotMinTime: '08:00:00',
            slotMaxTime: '19:00:00',
        });
    });

    it('rounds partial hours outwards', () => {
        const partialHourAssignment = {
            ...assignment,
            timeSlot: {
                ...assignment.timeSlot,
                start: '2026-12-07T09:30',
                end: '2026-12-07T10:30',
            },
        };

        expect(
            getScheduleTimeRange([partialHourAssignment]),
        ).toEqual({
            slotMinTime: '08:00:00',
            slotMaxTime: '12:00:00',
        });
    });

    it('does not exceed the boundaries of a day', () => {
        const fullDayAssignment = {
            ...assignment,
            timeSlot: {
                ...assignment.timeSlot,
                start: '2026-12-07T00:00',
                end: '2026-12-07T23:59',
            },
        };

        expect(
            getScheduleTimeRange([fullDayAssignment]),
        ).toEqual({
            slotMinTime: '00:00:00',
            slotMaxTime: '24:00:00',
        });
    });

    it('preserves the full day for overnight assignments', () => {
        const overnightAssignment = {
            ...assignment,
            timeSlot: {
                ...assignment.timeSlot,
                start: '2026-12-07T22:00',
                end: '2026-12-08T06:00',
            },
        };

        expect(
            getScheduleTimeRange([overnightAssignment]),
        ).toEqual({
            slotMinTime: '00:00:00',
            slotMaxTime: '24:00:00',
        });
    });

    it('returns the full day for an empty schedule', () => {
        expect(getScheduleTimeRange([]))
            .toEqual({
                slotMinTime: '00:00:00',
                slotMaxTime: '24:00:00',
            });
    });
});