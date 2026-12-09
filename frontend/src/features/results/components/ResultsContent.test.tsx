// @vitest-environment jsdom

import {
    cleanup,
    fireEvent,
    render,
    screen,
    within,
} from '@testing-library/react';

import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import {
    createResultFixture,
} from '../../../test/fixtures/optimizationResultFixture';

import type {
    ConstraintEvaluationResponse,
    ResultAssignmentResponse,
} from '../types/optimizationResult';

import { AssignmentsTable } from './AssignmentsTable';
import { AssignmentDetailsDialog } from './AssignmentDetailsDialog';
import { ConstraintBreakdown } from './ConstraintBreakdown';
import { ScheduleVisualization } from './ScheduleVisualization';

vi.mock('./ScheduleCalendar', () => ({
    ScheduleCalendar: ({
                           assignments,
                           onSelectAssignment,
                       }: {
        assignments: ResultAssignmentResponse[];
        onSelectAssignment: (
            assignment: ResultAssignmentResponse,
        ) => void;
    }) => (
        <button
            onClick={() =>
                onSelectAssignment(assignments[0])
            }
        >
            Select calendar assignment
        </button>
    ),
}));

afterEach(cleanup);

function createEvaluation(
    overrides: Partial<ConstraintEvaluationResponse> = {},
): ConstraintEvaluationResponse {
    return {
        constraintId: 'no-overlap',
        type: 'HARD',
        violations: 0,
        rawPenalty: 0,
        weight: 1000,
        weightedPenalty: 0,
        violationDetails: [],
        ...overrides,
    };
}

describe('AssignmentsTable', () => {
    it('displays the assigned activity, time, resources and location', () => {
        const { assignments } = createResultFixture();

        render(
            <AssignmentsTable
                assignments={assignments}
                onSelectAssignment={vi.fn()}
            />,
        );

        expect(
            screen.getByRole('table', {
                name: 'Schedule assignments',
            }),
        ).toBeTruthy();

        expect(
            screen.getByText('Mathematics'),
        ).toBeTruthy();

        expect(
            screen.getByText('07 Dec 2026'),
        ).toBeTruthy();

        expect(
            screen.getByText('09:00 – 10:00'),
        ).toBeTruthy();

        expect(
            screen.getByText('Teacher A'),
        ).toBeTruthy();

        expect(
            screen.getByText('Classroom A'),
        ).toBeTruthy();
    });

    it('selects an assignment from the table', () => {
        const { assignments } = createResultFixture();
        const onSelectAssignment = vi.fn();

        render(
            <AssignmentsTable
                assignments={assignments}
                onSelectAssignment={onSelectAssignment}
            />,
        );

        fireEvent.click(
            screen.getByRole('button', {
                name: 'View details for Mathematics',
            }),
        );

        expect(
            onSelectAssignment,
        ).toHaveBeenCalledWith(assignments[0]);
    });

    it('handles missing resources and location', () => {
        const assignment =
            createResultFixture().assignments[0];

        render(
            <AssignmentsTable
                assignments={[
                    {
                        ...assignment,
                        resources: [],
                        location: null,
                    },
                ]}
                onSelectAssignment={vi.fn()}
            />,
        );

        expect(
            screen.getByText('None assigned'),
        ).toBeTruthy();

        expect(
            screen.getByText('Not assigned'),
        ).toBeTruthy();
    });

    it('handles an empty schedule', () => {
        render(
            <AssignmentsTable
                assignments={[]}
                onSelectAssignment={vi.fn()}
            />,
        );

        expect(
            screen.getByRole('alert').textContent,
        ).toContain('No assignments are available');
    });
});

describe('AssignmentDetailsDialog', () => {
    it('displays the complete assignment', () => {
        const assignment =
            createResultFixture().assignments[0];

        render(
            <AssignmentDetailsDialog
                assignment={assignment}
                onClose={vi.fn()}
            />,
        );

        const dialog = screen.getByRole('dialog');

        expect(
            within(dialog).getByText('Mathematics'),
        ).toBeTruthy();

        expect(
            within(dialog).getByText('Teacher A'),
        ).toBeTruthy();

        expect(
            within(dialog).getByText('Teacher')
        ).toBeTruthy();


        expect(
            within(dialog).getByText('Classroom A'),
        ).toBeTruthy();

        expect(
            within(dialog).getByText('Monday morning'),
        ).toBeTruthy();
    });

    it('requests closure when Close is selected', () => {
        const onClose = vi.fn();

        render(
            <AssignmentDetailsDialog
                assignment={
                    createResultFixture().assignments[0]
                }
                onClose={onClose}
            />,
        );

        fireEvent.click(
            screen.getByRole('button', {
                name: 'Close',
            }),
        );

        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('does not open without a selected assignment', () => {
        render(
            <AssignmentDetailsDialog
                assignment={null}
                onClose={vi.fn()}
            />,
        );

        expect(
            screen.queryByRole('dialog'),
        ).toBeNull();
    });
});

describe('ConstraintBreakdown', () => {
    it('groups hard and soft constraint evaluations', () => {
        render(
            <ConstraintBreakdown
                evaluations={[
                    createEvaluation(),
                    createEvaluation({
                        constraintId: 'preferred-time',
                        type: 'SOFT',
                        weight: 10,
                    }),
                ]}
                assignments={createResultFixture().assignments}
            />,
        );

        expect(
            screen.getByText('Hard constraints'),
        ).toBeTruthy();

        expect(
            screen.getByText('Soft constraints'),
        ).toBeTruthy();

        expect(
            screen.getAllByText('Satisfied'),
        ).toHaveLength(2);
    });

    it('resolves descriptive constraint names', () => {
        render(
            <ConstraintBreakdown
                evaluations={[createEvaluation()]}
                constraints={[
                    {
                        id: 'no-overlap',
                        key: 'NO_OVERLAP',
                    },
                ]}
                assignments={createResultFixture().assignments}
            />,
        );

        expect(
            screen.getByText('No Overlap'),
        ).toBeTruthy();
    });

    it('displays persisted penalties and readable entity names', () => {
        const assignment =
            createResultFixture().assignments[0];

        const activity = assignment.activity;
        const location = assignment.location!;

        render(
            <ConstraintBreakdown
                assignments={[assignment]}
                evaluations={[
                    createEvaluation({
                        constraintId: 'capacity',
                        violations: 1,
                        rawPenalty: 10,
                        weightedPenalty: 10000,
                        violationDetails: [
                            {
                                message:
                                    `Location '${location.id}' has insufficient capacity for activity '${activity.id}'.`,
                                penalty: 10,
                                relatedEntityIds: [
                                    activity.id,
                                    location.id,
                                ],
                            },
                        ],
                    }),
                ]}
            />,
        );

        fireEvent.click(
            screen.getByRole('button', {
                name: /capacity/i,
            }),
        );

        expect(
            screen.getByText(
                `Location '${location.name}' has insufficient capacity for activity '${activity.name}'.`,
            ),
        ).toBeTruthy();

        expect(
            screen.getByText('10000'),
        ).toBeTruthy();

        expect(
            screen.getByText(activity.name),
        ).toBeTruthy();

        expect(
            screen.getByText(location.name),
        ).toBeTruthy();
    });

    it('handles missing violation details', () => {
        render(
            <ConstraintBreakdown
                assignments={createResultFixture().assignments}
                evaluations={[
                    createEvaluation({
                        violations: 1,
                        rawPenalty: 1,
                        weightedPenalty: 1000,
                    }),
                ]}
            />,
        );

        fireEvent.click(
            screen.getByRole('button', {
                name: /no-overlap/i,
            }),
        );

        expect(
            screen.getByText(
                'No additional details available.',
            ),
        ).toBeTruthy();
    });

    it('handles missing constraint evaluations', () => {
        render(
            <ConstraintBreakdown assignments={createResultFixture().assignments} evaluations={[]} />,
        );

        expect(
            screen.getByRole('alert').textContent,
        ).toContain('No constraint evaluations');
    });
});

describe('ScheduleVisualization', () => {
    it('opens the calendar by default', () => {
        render(
            <ScheduleVisualization
                assignments={
                    createResultFixture().assignments
                }
                constraintResults={[]}
            />,
        );

        expect(
            screen.getByRole('tab', {
                name: 'Calendar',
            }).getAttribute('aria-selected'),
        ).toBe('true');
    });

    it('opens assignment details from the calendar', () => {
        render(
            <ScheduleVisualization
                assignments={
                    createResultFixture().assignments
                }
                constraintResults={[]}
            />,
        );

        fireEvent.click(
            screen.getByRole('button', {
                name: 'Select calendar assignment',
            }),
        );

        expect(
            within(
                screen.getByRole('dialog'),
            ).getByText('Mathematics'),
        ).toBeTruthy();
    });

    it('opens the same assignment details from the table', () => {
        render(
            <ScheduleVisualization
                assignments={
                    createResultFixture().assignments
                }
                constraintResults={[]}
            />,
        );

        fireEvent.click(
            screen.getByRole('tab', {
                name: 'Table',
            }),
        );

        fireEvent.click(
            screen.getByRole('button', {
                name: 'View details for Mathematics',
            }),
        );

        expect(
            within(
                screen.getByRole('dialog'),
            ).getByText('Mathematics'),
        ).toBeTruthy();
    });

    it('displays the constraint breakdown when selected', () => {
        render(
            <ScheduleVisualization
                assignments={
                    createResultFixture().assignments
                }
                constraintResults={[createEvaluation()]}
            />,
        );

        fireEvent.click(
            screen.getByRole('tab', {
                name: 'Constraint details',
            }),
        );

        expect(
            screen.getByText('Hard constraints'),
        ).toBeTruthy();

        expect(
            screen.queryByRole('table'),
        ).toBeNull();
    });

    it('keeps constraint evaluations accessible without assignments', () => {
        render(
            <ScheduleVisualization
                assignments={[]}
                constraintResults={[createEvaluation()]}
            />,
        );

        expect(
            screen.getByRole('alert').textContent,
        ).toContain('No assignments are available');

        fireEvent.click(
            screen.getByRole('tab', {
                name: 'Constraint details',
            }),
        );

        expect(
            screen.getByText('Hard constraints'),
        ).toBeTruthy();
    });
});