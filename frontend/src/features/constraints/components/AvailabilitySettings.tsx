import {
    Box,
    FormControlLabel,
    Stack,
    Switch,
    Typography,
} from '@mui/material';

import {
    useFormContext,
    useWatch,
} from 'react-hook-form';

import type {
    AcademicWizardValues,
} from '../../wizard/types/wizard';

import {
    findInvalidRuleIds,
    removeReferenceRule,
    updateReferenceRule,
} from '../utils/constraintReferences';

import ReferenceAutocomplete from './ReferenceAutocomplete';
import InvalidReferencesAlert from './InvalidReferencesAlert';

interface AvailabilitySettingsProps {
    value: Record<string, string[]>;
    onChange: (value: Record<string, string[]>) => void;
}

export default function AvailabilitySettings({
                                                 value,
                                                 onChange,
                                             }: AvailabilitySettingsProps) {
    const { control } =
        useFormContext<AcademicWizardValues>();

    const teachers =
        useWatch({ control, name: 'teachers' }) ?? [];

    const studentGroups =
        useWatch({ control, name: 'studentGroups' }) ?? [];

    const teachingPeriods =
        useWatch({ control, name: 'teachingPeriods' }) ?? [];

    const resources = [
        ...teachers.map((teacher) => ({
            ...teacher,
            type: 'Teacher',
        })),
        ...studentGroups.map((group) => ({
            ...group,
            type: 'Student group',
        })),
    ];

    const periodOptions = teachingPeriods.map(
        (period) => ({
            id: period.id,
            label:
                period.label ||
                `${period.start} – ${period.end}`,
        }),
    );

    const invalidResourceIds = findInvalidRuleIds(
        value,
        resources.map((resource) => resource.id),
    );

    function toggleResource(
        resourceId: string,
        enabled: boolean,
    ) {
        if (enabled) {
            onChange(
                updateReferenceRule(
                    value,
                    resourceId,
                    teachingPeriods.map(
                        (period) => period.id,
                    ),
                    true,
                ),
            );
        } else {
            onChange(
                removeReferenceRule(
                    value,
                    resourceId,
                ),
            );
        }
    }

    function updatePeriods(
        resourceId: string,
        periodIds: string[],
    ) {
        onChange(
            updateReferenceRule(
                value,
                resourceId,
                periodIds,
                true,
            ),
        );
    }

    return (
        <Stack spacing={2}>
            <Typography
                variant="body2"
                color="text.secondary"
            >
                Enable availability rules for individual
                resources. Resources without an explicit
                rule are unrestricted.
            </Typography>

            <InvalidReferencesAlert
                entityLabel="resource"
                invalidIds={invalidResourceIds}
                onRemove={(id) =>
                    onChange(
                        removeReferenceRule(value, id),
                    )
                }
            />

            {resources.map((resource) => {
                const enabled = Object.hasOwn(
                    value,
                    resource.id,
                );

                return (
                    <Box
                        key={resource.id}
                        sx={{
                            p: 2,
                            border: 1,
                            borderColor: 'divider',
                            borderRadius: 2,
                        }}
                    >
                        <FormControlLabel
                            control={
                                <Switch
                                    checked={enabled}
                                    onChange={(_, checked) =>
                                        toggleResource(
                                            resource.id,
                                            checked,
                                        )
                                    }
                                />
                            }
                            label={
                                `${resource.name} (${resource.type})`
                            }
                        />

                        {enabled && (
                            <Box sx={{ mt: 2 }}>
                                <ReferenceAutocomplete
                                    label="Available teaching periods"
                                    helperText="An empty selection means the resource is unavailable."
                                    options={periodOptions}
                                    value={
                                        value[resource.id] ?? []
                                    }
                                    onChange={(periodIds) =>
                                        updatePeriods(
                                            resource.id,
                                            periodIds,
                                        )
                                    }
                                />
                            </Box>
                        )}
                    </Box>
                );
            })}
        </Stack>
    );
}