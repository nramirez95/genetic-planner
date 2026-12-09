import { useMemo } from 'react';

import {
    Alert,
    Button,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Typography,
} from '@mui/material';

import {
    VisibilityOutlined,
} from '@mui/icons-material';

import type {
    ResultAssignmentResponse,
} from '../types/optimizationResult';

import {
    formatScheduleDate,
    formatScheduleTimeRange,
    sortAssignments,
} from '../utils/resultFormatting';

import styles from './ScheduleVisualization.module.css';

interface AssignmentsTableProps {
    assignments: readonly ResultAssignmentResponse[];
    onSelectAssignment: (
        assignment: ResultAssignmentResponse,
    ) => void;
}

export function AssignmentsTable({
                                     assignments,
                                     onSelectAssignment,
                                 }: AssignmentsTableProps) {
    const sortedAssignments = useMemo(
        () => sortAssignments(assignments),
        [assignments],
    );

    if (sortedAssignments.length === 0) {
        return (
            <Alert severity="info">
                No assignments are available for this schedule.
            </Alert>
        );
    }

    return (
        <Stack spacing={2}>
            <Typography
                variant="body2"
                color="text.secondary"
            >
                {sortedAssignments.length} assignments,
                ordered chronologically.
            </Typography>

            <TableContainer
                className={styles.tableContainer}
            >
                <Table
                    aria-label="Schedule assignments"
                    size="small"
                >
                    <TableHead>
                        <TableRow>
                            <TableCell scope="col">
                                Activity
                            </TableCell>

                            <TableCell scope="col">
                                Date / Time
                            </TableCell>

                            <TableCell scope="col">
                                Resources
                            </TableCell>

                            <TableCell scope="col">
                                Location
                            </TableCell>

                            <TableCell
                                scope="col"
                                align="right"
                            >
                                Details
                            </TableCell>
                        </TableRow>
                    </TableHead>

                    <TableBody>
                        {sortedAssignments.map(
                            (assignment) => (
                                <TableRow
                                    key={assignment.activity.id}
                                    hover
                                >
                                    <TableCell
                                        component="th"
                                        scope="row"
                                    >
                                        <Typography
                                            variant="body2"
                                            className={
                                                styles.activityName
                                            }
                                        >
                                            {assignment.activity.name}
                                        </Typography>

                                        {assignment.activity.type && (
                                            <Typography
                                                variant="caption"
                                                color="text.secondary"
                                            >
                                                {assignment.activity.type}
                                            </Typography>
                                        )}
                                    </TableCell>

                                    <TableCell
                                        className={
                                            styles.dateCell
                                        }
                                    >
                                        <Typography variant="body2">
                                            {formatScheduleDate(
                                                assignment.timeSlot.start,
                                            )}
                                        </Typography>

                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                        >
                                            {formatScheduleTimeRange(
                                                assignment.timeSlot,
                                            )}
                                        </Typography>
                                    </TableCell>

                                    <TableCell>
                                        {assignment.resources.length > 0
                                            ? (
                                                <Stack spacing={0.5}>
                                                    {assignment.resources.map(
                                                        (resource) => (
                                                            <Typography
                                                                key={resource.id}
                                                                variant="body2"
                                                            >
                                                                {resource.name}
                                                            </Typography>
                                                        ),
                                                    )}
                                                </Stack>
                                            )
                                            : (
                                                <Typography
                                                    variant="body2"
                                                    color="text.secondary"
                                                >
                                                    None assigned
                                                </Typography>
                                            )}
                                    </TableCell>

                                    <TableCell>
                                        <Typography
                                            variant="body2"
                                            color={
                                                assignment.location
                                                    ? 'text.primary'
                                                    : 'text.secondary'
                                            }
                                        >
                                            {assignment.location?.name
                                                ?? 'Not assigned'}
                                        </Typography>
                                    </TableCell>

                                    <TableCell align="right">
                                        <Button
                                            size="small"
                                            startIcon={
                                                <VisibilityOutlined />
                                            }
                                            aria-label={
                                                `View details for ${assignment.activity.name}`
                                            }
                                            onClick={() =>
                                                onSelectAssignment(
                                                    assignment,
                                                )
                                            }
                                        >
                                            View
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ),
                        )}
                    </TableBody>
                </Table>
            </TableContainer>
        </Stack>
    );
}