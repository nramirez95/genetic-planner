// @vitest-environment jsdom

import {
    cleanup,
    fireEvent,
    render,
    screen,
} from '@testing-library/react';

import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import { PlanningCard } from './PlanningCard';

import type {
    PlanningSummary,
} from '../types/planning';

afterEach(cleanup);

function createPlanning(
    hasResult: boolean,
): PlanningSummary {
    return {
        id: 'planning-1',
        name: 'Academic planning',
        templateType: 'ACADEMIC',
        hasResult,
        horizonStart: '2026-09-14T08:00:00',
        horizonEnd: '2026-09-18T18:00:00',
        resources: [{ id: 'teacher-1' }],
        activities: [{ id: 'lesson-1' }],
        timeSlots: [{ id: 'period-1' }],
        constraints: [],
    };
}

function renderCard(hasResult: boolean) {
    const planning = createPlanning(hasResult);

    const onOpen = vi.fn();
    const onViewResults = vi.fn();
    const onDelete = vi.fn();

    render(
        <PlanningCard
            planning={planning}
            onOpen={onOpen}
            onViewResults={onViewResults}
            onDelete={onDelete}
        />,
    );

    return {
        planning,
        onOpen,
        onViewResults,
        onDelete,
    };
}

describe('PlanningCard result access', () => {
    it('enables result access when a result exists', () => {
        const { onViewResults } = renderCard(true);

        expect(
            screen.getByText('Results available'),
        ).toBeTruthy();

        const button = screen.getByRole('button', {
            name: 'View results',
        }) as HTMLButtonElement;

        expect(button.disabled).toBe(false);

        fireEvent.click(button);

        expect(onViewResults).toHaveBeenCalledTimes(1);

        expect(onViewResults).toHaveBeenCalledWith(
            'planning-1',
        );
    });

    it('disables result access when no result exists', () => {
        const { onViewResults } = renderCard(false);

        expect(
            screen.getByText('No results yet'),
        ).toBeTruthy();

        const button = screen.getByRole('button', {
            name: 'View results',
        }) as HTMLButtonElement;

        expect(button.disabled).toBe(true);

        fireEvent.click(button);

        expect(onViewResults).not.toHaveBeenCalled();
    });

    it.each([true, false])(
        'preserves existing actions when hasResult is %s',
        (hasResult) => {
            const {
                planning,
                onOpen,
                onDelete,
                onViewResults,
            } = renderCard(hasResult);

            fireEvent.click(
                screen.getByRole('button', {
                    name: 'Open',
                }),
            );

            expect(onOpen).toHaveBeenCalledWith(
                planning.id,
            );

            fireEvent.click(
                screen.getByRole('button', {
                    name: `Delete ${planning.name}`,
                }),
            );

            expect(onDelete).toHaveBeenCalledWith(
                planning,
            );

            expect(onViewResults).not.toHaveBeenCalled();
        },
    );
});