import {
    describe,
    expect,
    it,
} from 'vitest';

import {
    createResultFixture,
} from '../../../test/fixtures/optimizationResultFixture';

import {
    formatAssignmentDuration, formatEntityType, formatLongScheduleDate,
    formatScheduleDate,
    formatScheduleDateTime,
    formatScheduleTime,
    formatScheduleTimeRange,
    sortAssignments,
} from './resultFormatting';

describe('Result formatting', () => {
    it('formats the original schedule date', () => {
        expect(
            formatScheduleDate('2026-12-07T09:00:00'),
        ).toBe('07 Dec 2026');
    });

    it('preserves local schedule time', () => {
        expect(
            formatScheduleTime('2026-12-07T09:30:00'),
        ).toBe('09:30');
    });

    it('formats a complete date and time', () => {
        expect(
            formatScheduleDateTime(
                '2026-12-07T09:00:00',
            ),
        ).toBe('07 Dec 2026, 09:00');
    });

    it('formats a same-day time range', () => {
        const assignment =
            createResultFixture().assignments[0];

        expect(
            formatScheduleTimeRange(
                assignment.timeSlot,
            ),
        ).toBe('09:00 – 10:00');
    });

    it('includes the end date for overnight assignments', () => {
        expect(
            formatScheduleTimeRange({
                id: 'night-shift',
                start: '2026-12-07T22:00:00',
                end: '2026-12-08T06:00:00',
                label: null,
            }),
        ).toBe('22:00 – 08 Dec 2026, 06:00');
    });

    it('sorts assignments without mutating the input', () => {
        const first =
            createResultFixture().assignments[0];

        const second = {
            ...first,
            activity: {
                ...first.activity,
                id: 'lesson-2',
                name: 'Programming',
            },
            timeSlot: {
                ...first.timeSlot,
                start: '2026-12-07T11:00',
                end: '2026-12-07T12:00',
            },
        };

        const assignments = [second, first];

        expect(
            sortAssignments(assignments),
        ).toEqual([first, second]);

        expect(assignments).toEqual([second, first]);
    });

    it('sorts simultaneous assignments by activity name', () => {
        const first =
            createResultFixture().assignments[0];

        const second = {
            ...first,
            activity: {
                ...first.activity,
                id: 'lesson-2',
                name: 'Databases',
            },
        };

        expect(
            sortAssignments([first, second]),
        ).toEqual([second, first]);
    });

    it('handles an empty assignment collection', () => {
        expect(sortAssignments([])).toEqual([]);
    });

    it('formats technical entity types', () => {
        expect(
            formatEntityType('STUDENT_GROUP'),
        ).toBe('Student group');

        expect(
            formatEntityType('TEACHER'),
        ).toBe('Teacher');
    });

    it('formats the complete schedule date', () => {
        expect(
            formatLongScheduleDate('2026-09-15T10:00:00'),
        ).toBe('Tuesday, 15 September 2026');
    });

    it('formats an assignment lasting one hour', () => {
        expect(
            formatAssignmentDuration({
                id: 'slot',
                start: '2026-09-15T10:00:00',
                end: '2026-09-15T11:00:00',
                label: null,
            }),
        ).toBe('1 h');
    });

    it('formats assignments with partial hours', () => {
        expect(
            formatAssignmentDuration({
                id: 'slot',
                start: '2026-09-15T10:00:00',
                end: '2026-09-15T11:30:00',
                label: null,
            }),
        ).toBe('1 h 30 min');
    });

    it('formats assignments shorter than one hour', () => {
        expect(
            formatAssignmentDuration({
                id: 'slot',
                start: '2026-09-15T10:00:00',
                end: '2026-09-15T10:30:00',
                label: null,
            }),
        ).toBe('30 min');
    });

    it('formats overnight assignment duration', () => {
        expect(
            formatAssignmentDuration({
                id: 'slot',
                start: '2026-09-15T22:00:00',
                end: '2026-09-16T06:00:00',
                label: null,
            }),
        ).toBe('8 h');
    });});