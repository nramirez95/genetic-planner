import {
    Box,
    Button,
    Chip,
    Divider,
    Paper,
    Typography,
} from '@mui/material';

import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';
import MeetingRoomOutlinedIcon from '@mui/icons-material/MeetingRoomOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';

import {
    useFormContext,
    useWatch,
} from 'react-hook-form';

import {
    OPTIMIZATION_PRESETS,
    isCustomizedOptimizationConfiguration,
} from '../../optimization/constants/optimizationPresets';

import type {
    AcademicWizardValues,
} from '../types/wizard';

import type {
    ConfigurableWizardStepId,
    WizardValidationResult,
} from '../types/wizardValidation';

import ReviewSection from '../components/review/ReviewSection';
import ReviewConstraints from '../components/review/ReviewConstraints';
import ReviewValidation from '../components/review/ReviewValidation';

import styles from '../components/PlanningWizard.module.css';

interface ReviewStepProps {
    validation: WizardValidationResult;
    onEdit: (
        stepId: ConfigurableWizardStepId,
        tab?: 'periods' | 'classrooms',
    ) => void;
}

function formatDateTime(value: string): string {
    return value
        ? value.replace('T', ' ')
        : 'Not configured';
}

function Metric({
                    label,
                    value,
                }: {
    label: string;
    value: string | number;
}) {
    return (
        <Box>
            <Typography
                variant="body2"
                color="text.secondary"
            >
                {label}
            </Typography>

            <Typography variant="h5">
                {value}
            </Typography>
        </Box>
    );
}

function Detail({
                    label,
                    value,
                }: {
    label: string;
    value: string | number;
}) {
    return (
        <Typography
            variant="body2"
            color="text.secondary"
        >
            {label}: {value}
        </Typography>
    );
}

export default function ReviewStep({
                                       validation,
                                       onEdit,
                                   }: ReviewStepProps) {
    const { control, getValues } =
        useFormContext<AcademicWizardValues>();

    // Subscribe to form changes and read the complete snapshot.
    useWatch({ control });

    const values = getValues();

    const teacherNames = new Map(
        values.teachers.map(
            (teacher) => [teacher.id, teacher.name],
        ),
    );

    const groupNames = new Map(
        values.studentGroups.map(
            (group) => [group.id, group.name],
        ),
    );

    const classroomNames = new Map(
        values.classrooms.map(
            (classroom) => [classroom.id, classroom.name],
        ),
    );

    const periodNames = new Map(
        values.teachingPeriods.map((period) => [
            period.id,
            period.label?.trim() ||
            `${formatDateTime(period.start)} – ${formatDateTime(period.end)}`,
        ]),
    );

    function formatReferences(
        ids: string[] | null,
        names: Map<string, string>,
        emptyLabel = 'None selected',
    ): string {
        if (ids === null) {
            return 'Any available';
        }

        if (ids.length === 0) {
            return emptyLabel;
        }

        return ids.map(
            (id) =>
                names.get(id) ??
                `Unknown reference (${id})`,
        ).join(', ');
    }

    const { preset, configuration } = values.optimization;

    const presetDefinition = OPTIMIZATION_PRESETS[preset];

    const customized = presetDefinition
        ? isCustomizedOptimizationConfiguration(
            preset,
            configuration,
        )
        : false;

    const optimizationMetrics = [
        {
            label: 'Population size',
            value: configuration.populationSize,
        },
        {
            label: 'Generation limit',
            value: configuration.generationLimit,
        },
        {
            label: 'Mutation probability',
            value: configuration.mutationProbability,
        },
        {
            label: 'Crossover probability',
            value: configuration.crossoverProbability,
        },
        {
            label: 'Elite count',
            value: configuration.eliteCount,
        },
        {
            label: 'Random seed',
            value: configuration.randomSeed ?? 'Random',
        },
    ];

    return (
        <Box className={styles.stepContent}>
            <Box>
                <Typography variant="h5" component="h2">
                    Review your planning
                </Typography>

                <Typography color="text.secondary">
                    Review your configuration before
                    generating the schedule.
                </Typography>
            </Box>

            <Paper
                component="section"
                variant="outlined"
                sx={{
                    p: 2.5,
                    borderRadius: '12px',
                }}
            >
                <Box
                    sx={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 2,
                    }}
                >
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography
                            variant="h6"
                            component="h3"
                            sx={{
                                overflowWrap: 'anywhere',
                            }}
                        >
                            {values.name.trim() ||
                                'Unnamed planning'}
                        </Typography>

                        <Typography color="text.secondary">
                            Academic Scheduling
                        </Typography>

                        <Detail
                            label="Start"
                            value={formatDateTime(
                                values.horizonStart,
                            )}
                        />

                        <Detail
                            label="End"
                            value={formatDateTime(
                                values.horizonEnd,
                            )}
                        />
                    </Box>

                    <Button
                        size="small"
                        startIcon={<EditOutlinedIcon />}
                        aria-label="Edit basics"
                        onClick={() => onEdit('basics')}
                    >
                        Edit
                    </Button>
                </Box>
            </Paper>

            <Box
                sx={{
                    display: 'grid',
                    gridTemplateColumns: {
                        xs: 'minmax(0, 1fr)',
                        lg: 'repeat(2, minmax(0, 1fr))',
                    },
                    gap: 2,
                    alignItems: 'start',
                }}
            >
                <ReviewSection
                    title="Resources"
                    icon={<GroupsOutlinedIcon />}
                    onEdit={() => onEdit('resources')}
                    summary={
                        <Box
                            sx={{
                                display: 'flex',
                                flexWrap: 'wrap',
                                gap: 3,
                            }}
                        >
                            <Metric
                                label="Teachers"
                                value={values.teachers.length}
                            />

                            <Metric
                                label="Student groups"
                                value={values.studentGroups.length}
                            />
                        </Box>
                    }
                    details={
                        <Box>
                            <Typography
                                sx={{ fontWeight: 600 }}
                            >
                                Teachers
                            </Typography>

                            {values.teachers.length === 0 && (
                                <Typography variant="body2">
                                    No teachers configured.
                                </Typography>
                            )}

                            {values.teachers.map(
                                (teacher, index) => (
                                    <Typography
                                        key={`${teacher.id}-${index}`}
                                        variant="body2"
                                    >
                                        {teacher.name}
                                    </Typography>
                                ),
                            )}

                            <Divider sx={{ my: 2 }} />

                            <Typography
                                sx={{ fontWeight: 600 }}
                            >
                                Student groups
                            </Typography>

                            {values.studentGroups.length === 0 && (
                                <Typography variant="body2">
                                    No student groups configured.
                                </Typography>
                            )}

                            {values.studentGroups.map(
                                (group, index) => (
                                    <Detail
                                        key={`${group.id}-${index}`}
                                        label={group.name}
                                        value={
                                            group.size === null
                                                ? 'Size not specified'
                                                : `${group.size} students`
                                        }
                                    />
                                ),
                            )}
                        </Box>
                    }
                />

                <ReviewSection
                    title="Activities"
                    icon={<MenuBookOutlinedIcon />}
                    onEdit={() => onEdit('activities')}
                    summary={
                        <Metric
                            label="Lessons"
                            value={values.lessons.length}
                        />
                    }
                    details={
                        <Box>
                            {values.lessons.length === 0 && (
                                <Typography variant="body2">
                                    No lessons configured.
                                </Typography>
                            )}

                            {values.lessons.map(
                                (lesson, index) => (
                                    <Box
                                        key={`${lesson.id}-${index}`}
                                    >
                                        {index > 0 && (
                                            <Divider sx={{ my: 2 }} />
                                        )}

                                        <Typography
                                            sx={{ fontWeight: 600 }}
                                        >
                                            {lesson.name}
                                        </Typography>

                                        <Detail
                                            label="Teachers"
                                            value={formatReferences(
                                                lesson.teacherIds,
                                                teacherNames,
                                            )}
                                        />

                                        <Detail
                                            label="Student groups"
                                            value={formatReferences(
                                                lesson.studentGroupIds,
                                                groupNames,
                                            )}
                                        />

                                        <Detail
                                            label="Allowed periods"
                                            value={formatReferences(
                                                lesson.allowedTeachingPeriodIds,
                                                periodNames,
                                                'No allowed periods',
                                            )}
                                        />

                                        <Detail
                                            label="Allowed classrooms"
                                            value={formatReferences(
                                                lesson.allowedClassroomIds,
                                                classroomNames,
                                                'No allowed classrooms',
                                            )}
                                        />

                                        <Detail
                                            label="Required capacity"
                                            value={
                                                lesson.requiredCapacity ??
                                                'Not specified'
                                            }
                                        />
                                    </Box>
                                ),
                            )}
                        </Box>
                    }
                />

                <ReviewSection
                    title="Time Slots"
                    icon={<ScheduleOutlinedIcon />}
                    onEdit={() => onEdit(
                        'timeSlotsLocations',
                        'periods',
                    )}
                    summary={
                        <Metric
                            label="Teaching periods"
                            value={values.teachingPeriods.length}
                        />
                    }
                    details={
                        <Box>
                            {values.teachingPeriods.length === 0 && (
                                <Typography variant="body2">
                                    No teaching periods configured.
                                </Typography>
                            )}

                            {values.teachingPeriods.map(
                                (period, index) => (
                                    <Box
                                        key={`${period.id}-${index}`}
                                    >
                                        {index > 0 && (
                                            <Divider sx={{ my: 2 }} />
                                        )}

                                        <Typography
                                            sx={{ fontWeight: 600 }}
                                        >
                                            {period.label?.trim() ||
                                                `Period ${index + 1}`}
                                        </Typography>

                                        <Detail
                                            label="Start"
                                            value={formatDateTime(
                                                period.start,
                                            )}
                                        />

                                        <Detail
                                            label="End"
                                            value={formatDateTime(
                                                period.end,
                                            )}
                                        />
                                    </Box>
                                ),
                            )}
                        </Box>
                    }
                />

                <ReviewSection
                    title="Locations"
                    icon={<MeetingRoomOutlinedIcon />}
                    onEdit={() => onEdit(
                        'timeSlotsLocations',
                        'classrooms',
                    )}
                    summary={
                        <Metric
                            label="Classrooms"
                            value={values.classrooms.length}
                        />
                    }
                    details={
                        <Box>
                            {values.classrooms.length === 0 && (
                                <Typography variant="body2">
                                    No classrooms configured.
                                </Typography>
                            )}

                            {values.classrooms.map(
                                (classroom, index) => (
                                    <Box
                                        key={`${classroom.id}-${index}`}
                                    >
                                        {index > 0 && (
                                            <Divider sx={{ my: 2 }} />
                                        )}

                                        <Typography
                                            sx={{ fontWeight: 600 }}
                                        >
                                            {classroom.name}
                                        </Typography>

                                        <Detail
                                            label="Capacity"
                                            value={
                                                classroom.capacity ??
                                                'Not specified'
                                            }
                                        />
                                    </Box>
                                ),
                            )}
                        </Box>
                    }
                />
            </Box>

            <ReviewConstraints
                values={values}
                onEdit={() => onEdit('constraints')}
            />

            <ReviewSection
                title="Optimization"
                icon={<SettingsOutlinedIcon />}
                onEdit={() => onEdit('optimization')}
                summary={
                    <Box>
                        <Box
                            sx={{
                                display: 'flex',
                                alignItems: 'center',
                                flexWrap: 'wrap',
                                gap: 1,
                                mb: 2,
                            }}
                        >
                            <Typography variant="h5">
                                {presetDefinition?.name ??
                                    'Unknown profile'}
                            </Typography>

                            {customized && (
                                <Chip
                                    size="small"
                                    label="Customized"
                                    variant="outlined"
                                />
                            )}
                        </Box>

                        <Box
                            sx={{
                                display: 'grid',
                                gridTemplateColumns: {
                                    xs: 'repeat(2, minmax(0, 1fr))',
                                    md: 'repeat(3, minmax(0, 1fr))',
                                },
                                gap: 2,
                            }}
                        >
                            {optimizationMetrics.map(
                                (metric) => (
                                    <Metric
                                        key={metric.label}
                                        label={metric.label}
                                        value={
                                            typeof metric.value === 'number' &&
                                            !Number.isFinite(metric.value)
                                                ? '—'
                                                : metric.value
                                        }
                                    />
                                ),
                            )}
                        </Box>
                    </Box>
                }
            />

            <ReviewValidation
                result={validation}
                onEdit={onEdit}
            />
        </Box>
    );
}