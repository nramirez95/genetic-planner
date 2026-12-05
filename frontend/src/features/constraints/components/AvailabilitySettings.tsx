import {
    Autocomplete,
    Box,
    FormControlLabel,
    Stack,
    Switch,
    TextField,
    Typography,
} from '@mui/material';

import { useFormContext, useWatch } from 'react-hook-form';
import type { AcademicWizardValues } from '../../wizard/types/wizard';

interface AvailabilitySettingsProps {
    value: Record<string, string[]>;
    onChange: (value: Record<string, string[]>) => void;
}

export default function AvailabilitySettings({
                                                 value,
                                                 onChange,
                                             }: AvailabilitySettingsProps) {
    const { control } = useFormContext<AcademicWizardValues>();

    const teachers = useWatch({ control, name: 'teachers' }) ?? [];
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

    const periodOptions = teachingPeriods.map((period) => ({
        id: period.id,
        label: period.label || `${period.start} – ${period.end}`,
    }));

    function toggleResource(resourceId: string, enabled: boolean) {
        const next = { ...value };

        if (enabled) {
            next[resourceId] = teachingPeriods.map((period) => period.id);
        } else {
            delete next[resourceId];
        }

        onChange(next);
    }

    function updatePeriods(resourceId: string, periodIds: string[]) {
        onChange({
            ...value,
            [resourceId]: periodIds,
        });
    }

    return (
        <Stack spacing={2}>
            <Typography variant="body2" color="text.secondary">
                Enable availability rules for individual resources.
                Resources without an explicit rule are unrestricted.
            </Typography>

            {resources.map((resource) => {
                const enabled = Object.hasOwn(value, resource.id);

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
                                        toggleResource(resource.id, checked)
                                    }
                                />
                            }
                            label={`${resource.name} (${resource.type})`}
                        />

                        {enabled && (
                            <Autocomplete
                                multiple
                                size="small"
                                options={periodOptions}
                                value={periodOptions.filter((period) =>
                                    (value[resource.id] ?? []).includes(
                                        period.id,
                                    ),
                                )}
                                onChange={(_, selected) =>
                                    updatePeriods(
                                        resource.id,
                                        selected.map((period) => period.id),
                                    )
                                }
                                isOptionEqualToValue={(option, selected) =>
                                    option.id === selected.id
                                }
                                renderInput={(params) => (
                                    <TextField
                                        {...params}
                                        label="Available teaching periods"
                                        helperText="An empty selection means the resource is unavailable."
                                    />
                                )}
                                sx={{ mt: 2 }}
                            />
                        )}
                    </Box>
                );
            })}
        </Stack>
    );
}