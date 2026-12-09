import { useMemo } from 'react';

import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';

import type {
    EventContentArg,
} from '@fullcalendar/core';

import type {
    ResultAssignmentResponse,
} from '../types/optimizationResult';

import {
    getInitialScheduleDate,
    getScheduleTimeRange,
    toScheduleEvents,
} from '../utils/scheduleEvents';

import styles from './ScheduleCalendar.module.css';

interface ScheduleCalendarProps {
    assignments: readonly ResultAssignmentResponse[];
    onSelectAssignment: (
        assignment: ResultAssignmentResponse,
    ) => void;
}

const calendarPlugins = [
    dayGridPlugin,
    timeGridPlugin,
];

function renderEventContent(info: EventContentArg) {
    const assignment = info.event.extendedProps
        .assignment as ResultAssignmentResponse;

    const resourceNames = assignment.resources
        .map((resource) => resource.name)
        .join(', ');

    const locationName = assignment.location?.name;

    const description = [
        info.event.title,
        info.timeText,
        resourceNames
            ? `Resources: ${resourceNames}`
            : null,
        locationName
            ? `Location: ${locationName}`
            : null,
    ]
        .filter(Boolean)
        .join('\n');

    const isMonthView =
        info.view.type === 'dayGridMonth';

    return (
        <div
            className={styles.eventContent}
            title={description}
        >
            <strong className={styles.eventTitle}>
                {info.event.title}
            </strong>

            {!isMonthView && (
                <>
                    {resourceNames && (
                        <span
                            className={styles.eventResources}
                        >
                            {resourceNames}
                        </span>
                    )}

                    {locationName && (
                        <span
                            className={styles.eventLocation}
                        >
                            {locationName}
                        </span>
                    )}
                </>
            )}

            <span className={styles.eventTime}>
                {info.timeText}
            </span>
        </div>
    );
}

export function ScheduleCalendar({
                                     assignments,
                                     onSelectAssignment,
                                 }: ScheduleCalendarProps) {

    const events = useMemo(
        () => toScheduleEvents(assignments),
        [assignments],
    );

    const initialDate = useMemo(
        () => getInitialScheduleDate(assignments),
        [assignments],
    );

    const timeRange = useMemo(
        () => getScheduleTimeRange(assignments),
        [assignments],
    );

    return (
        <div className={styles.container}>
            <FullCalendar
                plugins={calendarPlugins}
                initialView="timeGridWeek"
                initialDate={initialDate}
                events={events}
                eventContent={renderEventContent}
                timeZone="local"
                locale="en-gb"
                firstDay={1}
                weekends={true}
                allDaySlot={false}
                editable={false}
                selectable={false}
                nowIndicator={false}
                slotEventOverlap={false}
                displayEventEnd={true}
                height="auto"
                slotMinTime={timeRange.slotMinTime}
                slotMaxTime={timeRange.slotMaxTime}
                slotDuration="00:30:00"
                slotLabelInterval="01:00:00"
                dayMaxEvents={4}
                headerToolbar={{
                    left: 'prev,next',
                    center: 'title',
                    right: 'dayGridMonth,timeGridWeek,timeGridDay',
                }}
                buttonText={{
                    month: 'Month',
                    week: 'Week',
                    day: 'Day',
                }}
                slotLabelFormat={{
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: false,
                }}
                eventTimeFormat={{
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: false,
                }}
                eventDisplay="block"
                eventInteractive={true}
                eventClick={({ event }) => {
                    onSelectAssignment(
                        event.extendedProps
                            .assignment as ResultAssignmentResponse,
                    );
                }}
            />
        </div>
    );
}