import type { CSSProperties } from 'react';

import {
    Box,
    Button,
    Chip,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    IconButton,
    Stack,
    Typography,
} from '@mui/material';

import {
    AccessTimeOutlined,
    ArrowForward,
    CalendarMonthOutlined,
    Close,
    GroupsOutlined,
    LocationOnOutlined,
} from '@mui/icons-material';

import type {
    ResultAssignmentResponse,
} from '../types/optimizationResult';

import {
    formatAssignmentDuration,
    formatEntityType,
    formatLongScheduleDate,
    formatScheduleDate,
    formatScheduleTime,
} from '../utils/resultFormatting';

import {
    getActivityColor,
} from '../utils/scheduleEvents';

import styles from './AssignmentDetailsDialog.module.css';

interface AssignmentDetailsDialogProps {
    assignment: ResultAssignmentResponse | null;
    onClose: () => void;
}

export function AssignmentDetailsDialog({
                                            assignment,
                                            onClose,
                                        }: AssignmentDetailsDialogProps) {
    const activityColor = assignment
        ? getActivityColor(assignment.activity.id)
        : null;

    const activityStyle = activityColor
        ? {
            '--assignment-background':
            activityColor.background,
            '--assignment-foreground':
            activityColor.foreground,
        } as CSSProperties
        : undefined;

    const sameDay = assignment
        ? assignment.timeSlot.start.slice(0, 10) ===
        assignment.timeSlot.end.slice(0, 10)
        : true;

    return (
        <Dialog
            open={assignment !== null}
            onClose={onClose}
            fullWidth
            maxWidth="sm"
            aria-labelledby="assignment-details-title"
        >
            <DialogTitle
                id="assignment-details-title"
                className={styles.dialogTitle}
            >
                Assignment details

                <IconButton
                    aria-label="Close assignment details"
                    onClick={onClose}
                    size="small"
                >
                    <Close />
                </IconButton>
            </DialogTitle>

            {assignment && (
                <DialogContent dividers>
                    <Stack spacing={3}>
                        <Box
                            className={styles.activityHeader}
                            style={activityStyle}
                        >
                            <Box className={styles.activityIcon}>
                                <CalendarMonthOutlined />
                            </Box>

                            <Box className={styles.activityInfo}>
                                {assignment.activity.type && (
                                    <Typography variant="caption">
                                        {formatEntityType(
                                            assignment.activity.type,
                                        )}
                                    </Typography>
                                )}

                                <Typography variant="h5">
                                    {assignment.activity.name}
                                </Typography>
                            </Box>
                        </Box>

                        <Stack spacing={1.5}>
                            <Box className={styles.sectionHeading}>
                                <AccessTimeOutlined color="secondary" />

                                <Typography variant="h6">
                                    Schedule
                                </Typography>
                            </Box>

                            <Box className={styles.scheduleCard}>
                                {sameDay && (
                                    <Typography
                                        variant="body2"
                                        color="text.secondary"
                                    >
                                        {formatLongScheduleDate(
                                            assignment.timeSlot.start,
                                        )}
                                    </Typography>
                                )}

                                <Box className={styles.timeRange}>
                                    <Box className={styles.timeField}>
                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                        >
                                            Start
                                        </Typography>

                                        {!sameDay && (
                                            <Typography variant="body2">
                                                {formatScheduleDate(
                                                    assignment.timeSlot.start,
                                                )}
                                            </Typography>
                                        )}

                                        <Typography variant="h4">
                                            {formatScheduleTime(
                                                assignment.timeSlot.start,
                                            )}
                                        </Typography>
                                    </Box>

                                    <ArrowForward
                                        color="disabled"
                                        fontSize="small"
                                    />

                                    <Box className={styles.timeField}>
                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                        >
                                            End
                                        </Typography>

                                        {!sameDay && (
                                            <Typography variant="body2">
                                                {formatScheduleDate(
                                                    assignment.timeSlot.end,
                                                )}
                                            </Typography>
                                        )}

                                        <Typography variant="h4">
                                            {formatScheduleTime(
                                                assignment.timeSlot.end,
                                            )}
                                        </Typography>
                                    </Box>

                                    <Chip
                                        size="small"
                                        variant="outlined"
                                        label={formatAssignmentDuration(
                                            assignment.timeSlot,
                                        )}
                                    />
                                </Box>

                                {assignment.timeSlot.label && (
                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        {assignment.timeSlot.label}
                                    </Typography>
                                )}
                            </Box>
                        </Stack>

                        <Stack spacing={1.5}>
                            <Box className={styles.sectionHeading}>
                                <GroupsOutlined color="secondary" />

                                <Typography variant="h6">
                                    Assigned resources
                                </Typography>

                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                    className={styles.resourceCount}
                                >
                                    {assignment.resources.length}{' '}
                                    {assignment.resources.length === 1
                                        ? 'resource'
                                        : 'resources'}
                                </Typography>
                            </Box>

                            {assignment.resources.length === 0 ? (
                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                >
                                    No resources assigned.
                                </Typography>
                            ) : (
                                <Box className={styles.resourceGrid}>
                                    {assignment.resources.map(
                                        (resource) => (
                                            <Box
                                                key={resource.id}
                                                className={styles.entityCard}
                                            >
                                                <Box
                                                    className={
                                                        styles.entityIcon
                                                    }
                                                >
                                                    <GroupsOutlined
                                                        fontSize="small"
                                                    />
                                                </Box>

                                                <Box
                                                    className={
                                                        styles.entityInfo
                                                    }
                                                >
                                                    <Typography
                                                        variant="subtitle2"
                                                    >
                                                        {resource.name}
                                                    </Typography>

                                                    <Typography
                                                        variant="caption"
                                                        color="text.secondary"
                                                    >
                                                        {formatEntityType(
                                                            resource.typeId,
                                                        )}
                                                    </Typography>
                                                </Box>
                                            </Box>
                                        ),
                                    )}
                                </Box>
                            )}
                        </Stack>

                        <Stack spacing={1.5}>
                            <Box className={styles.sectionHeading}>
                                <LocationOnOutlined color="secondary" />

                                <Typography variant="h6">
                                    Location
                                </Typography>
                            </Box>

                            <Box className={styles.entityCard}>
                                <Box className={styles.entityIcon}>
                                    <LocationOnOutlined
                                        fontSize="small"
                                    />
                                </Box>

                                <Box className={styles.entityInfo}>
                                    <Typography variant="subtitle2">
                                        {assignment.location?.name
                                            ?? 'Not assigned'}
                                    </Typography>

                                    {assignment.location?.type && (
                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                        >
                                            {formatEntityType(
                                                assignment.location.type,
                                            )}
                                        </Typography>
                                    )}
                                </Box>
                            </Box>
                        </Stack>
                    </Stack>
                </DialogContent>
            )}

            <DialogActions className={styles.dialogActions}>
                <Button
                    variant="contained"
                    onClick={onClose}
                    autoFocus
                >
                    Close
                </Button>
            </DialogActions>
        </Dialog>
    );
}