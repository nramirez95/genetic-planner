import {
    useId,
    useState,
} from 'react';

import {
    Alert,
    Box,
    Paper,
    Stack,
    Tab,
    Tabs,
    Typography,
} from '@mui/material';

import {
    CalendarMonthOutlined,
    ChecklistOutlined,
    TableRowsOutlined,
} from '@mui/icons-material';

import type {
    ConstraintEvaluationResponse,
    ResultAssignmentResponse,
} from '../types/optimizationResult';

import type {
    PlanningConstraintSummary,
} from '../../plannings/types/planning';

import { ScheduleCalendar } from './ScheduleCalendar';
import { AssignmentsTable } from './AssignmentsTable';
import { AssignmentDetailsDialog } from './AssignmentDetailsDialog';
import { ConstraintBreakdown } from './ConstraintBreakdown';

import styles from './ScheduleVisualization.module.css';

type ResultsTab =
    | 'calendar'
    | 'table'
    | 'constraints';

interface ScheduleVisualizationProps {
    assignments: readonly ResultAssignmentResponse[];
    constraintResults: readonly ConstraintEvaluationResponse[];
    constraints?: readonly PlanningConstraintSummary[];
}

export function ScheduleVisualization({
                                          assignments,
                                          constraintResults,
                                          constraints,
                                      }: ScheduleVisualizationProps) {
    const tabsId = useId();

    const [activeTab, setActiveTab] =
        useState<ResultsTab>('calendar');

    const [selectedAssignment, setSelectedAssignment] =
        useState<ResultAssignmentResponse | null>(null);

    return (
        <Paper
            variant="outlined"
            className={styles.visualization}
        >
            <Stack spacing={3}>
                <Box>
                    <Typography variant="h4">
                        Schedule
                    </Typography>

                    <Typography
                        variant="body2"
                        color="text.secondary"
                    >
                        Explore the generated schedule,
                        assignments and constraint evaluations.
                    </Typography>
                </Box>

                <Tabs
                    value={activeTab}
                    onChange={(_, value: ResultsTab) =>
                        setActiveTab(value)
                    }
                    variant="scrollable"
                    scrollButtons="auto"
                    aria-label="Result visualization"
                >
                    <Tab
                        value="calendar"
                        label="Calendar"
                        icon={<CalendarMonthOutlined />}
                        iconPosition="start"
                        id={`${tabsId}-calendar`}
                        aria-controls={`${tabsId}-calendar-panel`}
                    />

                    <Tab
                        value="table"
                        label="Table"
                        icon={<TableRowsOutlined />}
                        iconPosition="start"
                        id={`${tabsId}-table`}
                        aria-controls={`${tabsId}-table-panel`}
                    />

                    <Tab
                        value="constraints"
                        label="Constraint details"
                        icon={<ChecklistOutlined />}
                        iconPosition="start"
                        id={`${tabsId}-constraints`}
                        aria-controls={`${tabsId}-constraints-panel`}
                    />
                </Tabs>

                <Box
                    role="tabpanel"
                    id={`${tabsId}-calendar-panel`}
                    aria-labelledby={`${tabsId}-calendar`}
                    hidden={activeTab !== 'calendar'}
                >
                    {activeTab === 'calendar' && (
                        assignments.length === 0
                            ? (
                                <Alert severity="info">
                                    No assignments are available
                                    for this schedule.
                                </Alert>
                            )
                            : (
                                <ScheduleCalendar
                                    assignments={assignments}
                                    onSelectAssignment={
                                        setSelectedAssignment
                                    }
                                />
                            )
                    )}
                </Box>

                <Box
                    role="tabpanel"
                    id={`${tabsId}-table-panel`}
                    aria-labelledby={`${tabsId}-table`}
                    hidden={activeTab !== 'table'}
                >
                    {activeTab === 'table' && (
                        <AssignmentsTable
                            assignments={assignments}
                            onSelectAssignment={
                                setSelectedAssignment
                            }
                        />
                    )}
                </Box>

                <Box
                    role="tabpanel"
                    id={`${tabsId}-constraints-panel`}
                    aria-labelledby={`${tabsId}-constraints`}
                    hidden={activeTab !== 'constraints'}
                >
                    {activeTab === 'constraints' && (
                        <ConstraintBreakdown
                            evaluations={constraintResults}
                            constraints={constraints}
                            assignments={assignments}
                        />
                    )}
                </Box>
            </Stack>

            <AssignmentDetailsDialog
                assignment={selectedAssignment}
                onClose={() => setSelectedAssignment(null)}
            />
        </Paper>
    );
}