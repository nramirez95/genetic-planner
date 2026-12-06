import {
    Box,
    Chip,
    Divider,
    Typography,
} from '@mui/material';

import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';

import {
    CONSTRAINT_DEFINITIONS,
} from '../../../constraints/constants/constraintDefinitions';

import type {
    ConstraintValues,
} from '../../../constraints/types/constraints';

import type {
    AcademicWizardValues,
} from '../../types/wizard';

import ReviewSection from './ReviewSection';

interface ReviewConstraintsProps {
    values: AcademicWizardValues;
    onEdit: () => void;
}

export default function ReviewConstraints({
                                              values,
                                              onEdit,
                                          }: ReviewConstraintsProps) {
    const definitions = new Map(
        CONSTRAINT_DEFINITIONS.map(
            (definition) => [
                definition.key,
                definition,
            ],
        ),
    );

    const hardCount = values.constraints.filter(
        (constraint) =>
            definitions.get(constraint.key)?.type === 'HARD',
    ).length;

    const softCount = values.constraints.filter(
        (constraint) =>
            definitions.get(constraint.key)?.type === 'SOFT',
    ).length;

    const resourceNames = new Map(
        [
            ...values.teachers,
            ...values.studentGroups,
        ].map((resource) => [
            resource.id,
            resource.name,
        ]),
    );

    const lessonNames = new Map(
        values.lessons.map((lesson) => [
            lesson.id,
            lesson.name,
        ]),
    );

    const periodNames = new Map(
        values.teachingPeriods.map((period) => [
            period.id,
            period.label?.trim() ||
            `${period.start.replace('T', ' ')} – ${period.end.replace('T', ' ')}`,
        ]),
    );

    function resolveName(
        names: Map<string, string>,
        id: string,
    ): string {
        return names.get(id) ??
            `Unknown reference (${id})`;
    }

    function renderMapping(
        mapping: Record<string, string[]> | undefined,
        names: Map<string, string>,
        emptySelection: string,
        emptyMapping: string,
    ) {
        const entries = Object.entries(mapping ?? {});

        if (entries.length === 0) {
            return (
                <Typography
                    variant="body2"
                    color="text.secondary"
                >
                    {emptyMapping}
                </Typography>
            );
        }

        return entries.map(([id, periodIds]) => (
            <Typography
                key={id}
                variant="body2"
                color="text.secondary"
            >
                {resolveName(names, id)}:{' '}
                {periodIds.length > 0
                    ? periodIds.map(
                        (periodId) =>
                            resolveName(periodNames, periodId),
                    ).join(', ')
                    : emptySelection}
            </Typography>
        ));
    }

    function renderParameters(
        constraint: ConstraintValues,
    ) {
        switch (constraint.key) {
            case 'AVAILABILITY':
                return renderMapping(
                    constraint.availableTimeSlotIdsByResourceId,
                    resourceNames,
                    'No available periods',
                    'No resource-specific restrictions',
                );

            case 'PREFERRED_TIME_SLOT':
                return renderMapping(
                    constraint.preferredTimeSlotIdsByActivityId,
                    lessonNames,
                    'No preferred periods',
                    'No lesson-specific preferences',
                );

            case 'MAX_CONSECUTIVE':
                return (
                    <Typography variant="body2">
                        Maximum consecutive lessons:{' '}
                        {constraint.maxConsecutive ?? 'Not configured'}
                    </Typography>
                );

            case 'BALANCED_WORKLOAD':
                return (
                    <Box>
                        <Typography variant="body2">
                            Teachers:{' '}
                            {(constraint.resourceIds ?? [])
                                .map(
                                    (id) => resolveName(
                                        resourceNames,
                                        id,
                                    ),
                                )
                                .join(', ') || 'None selected'}
                        </Typography>

                        <Typography variant="body2">
                            Allowed difference:{' '}
                            {constraint.allowedDifference ??
                                'Not configured'}
                        </Typography>
                    </Box>
                );

            default:
                return null;
        }
    }

    return (
        <ReviewSection
            title="Constraints"
            icon={<ShieldOutlinedIcon />}
            onEdit={onEdit}
            summary={
                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: {
                            xs: '1fr',
                            sm: '1fr 1fr',
                        },
                        gap: 2,
                    }}
                >
                    <Box>
                        <Typography
                            variant="body2"
                            color="text.secondary"
                        >
                            HARD — Requirements
                        </Typography>

                        <Typography variant="h4">
                            {hardCount}
                        </Typography>
                    </Box>

                    <Box>
                        <Typography
                            variant="body2"
                            color="text.secondary"
                        >
                            SOFT — Preferences
                        </Typography>

                        <Typography variant="h4">
                            {softCount}
                        </Typography>
                    </Box>
                </Box>
            }
            details={
                values.constraints.length === 0 ? (
                    <Typography
                        variant="body2"
                        color="text.secondary"
                    >
                        No constraints configured.
                    </Typography>
                ) : (
                    <Box
                        sx={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 2,
                        }}
                    >
                        {values.constraints.map(
                            (constraint, index) => {
                                const definition =
                                    definitions.get(
                                        constraint.key,
                                    );

                                return (
                                    <Box
                                        key={`${constraint.id}-${index}`}
                                    >
                                        {index > 0 && (
                                            <Divider
                                                sx={{ mb: 2 }}
                                            />
                                        )}

                                        <Box
                                            sx={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                flexWrap: 'wrap',
                                                gap: 1,
                                                mb: 1,
                                            }}
                                        >
                                            <Typography
                                                sx={{ fontWeight: 600 }}
                                            >
                                                {constraint.name}
                                            </Typography>

                                            <Chip
                                                size="small"
                                                variant="outlined"
                                                label={
                                                    definition?.type ??
                                                    'Unknown type'
                                                }
                                            />

                                            <Chip
                                                size="small"
                                                variant="outlined"
                                                label={`Weight: ${constraint.weight}`}
                                            />
                                        </Box>

                                        {renderParameters(
                                            constraint,
                                        )}
                                    </Box>
                                );
                            },
                        )}
                    </Box>
                )
            }
        />
    );
}