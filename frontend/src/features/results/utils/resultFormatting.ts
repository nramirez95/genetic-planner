import type {
    ResultAssignmentResponse,
    ResultTimeSlotResponse,
} from '../types/optimizationResult';

const dateFormatter = new Intl.DateTimeFormat(
    'en-GB',
    {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
    },
);

export function formatScheduleDate(
    dateTime: string,
): string {
    const date = new Date(
        `${dateTime.slice(0, 10)}T00:00:00Z`,
    );

    return dateFormatter.format(date);
}

export function formatScheduleTime(
    dateTime: string,
): string {
    return dateTime.slice(11, 16);
}

export function formatScheduleDateTime(
    dateTime: string,
): string {
    return (
        `${formatScheduleDate(dateTime)}, ` +
        formatScheduleTime(dateTime)
    );
}

export function formatScheduleTimeRange(
    timeSlot: ResultTimeSlotResponse,
): string {
    const sameDay =
        timeSlot.start.slice(0, 10) ===
        timeSlot.end.slice(0, 10);

    if (sameDay) {
        return (
            `${formatScheduleTime(timeSlot.start)} – ` +
            formatScheduleTime(timeSlot.end)
        );
    }

    return (
        `${formatScheduleTime(timeSlot.start)} – ` +
        formatScheduleDateTime(timeSlot.end)
    );
}

export function sortAssignments(
    assignments: readonly ResultAssignmentResponse[],
): ResultAssignmentResponse[] {
    return [...assignments].sort(
        (first, second) =>
            first.timeSlot.start.localeCompare(
                second.timeSlot.start,
            ) ||
            first.timeSlot.end.localeCompare(
                second.timeSlot.end,
            ) ||
            first.activity.name.localeCompare(
                second.activity.name,
            ) ||
            first.activity.id.localeCompare(
                second.activity.id,
            ),
    );
}

export function formatEntityType(
    value: string,
): string {
    const normalized = value
        .replace(/[_-]+/g, ' ')
        .trim()
        .toLowerCase();

    return normalized.charAt(0).toUpperCase()
        + normalized.slice(1);
}

export function formatLongScheduleDate(
    dateTime: string,
): string {
    return new Intl.DateTimeFormat('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
    }).format(
        new Date(
            `${dateTime.slice(0, 10)}T00:00:00Z`,
        ),
    );
}

export function formatAssignmentDuration(
    timeSlot: ResultTimeSlotResponse,
): string {
    const start = Date.parse(`${timeSlot.start}Z`);
    const end = Date.parse(`${timeSlot.end}Z`);

    const minutes = Math.round(
        (end - start) / 60_000,
    );

    if (!Number.isFinite(minutes) || minutes < 0) {
        return '—';
    }

    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    return [
        hours > 0 ? `${hours} h` : '',
        remainingMinutes > 0
            ? `${remainingMinutes} min`
            : '',
    ].filter(Boolean).join(' ') || '0 min';
}