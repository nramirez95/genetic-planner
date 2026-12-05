import {
    Autocomplete,
    Box,
    Stack,
    TextField,
    Typography,
} from '@mui/material';

import { useFormContext, useWatch } from 'react-hook-form';
import type { AcademicWizardValues } from '../../wizard/types/wizard';

interface PreferredTimeSlotSettingsProps {
    value: Record<string, string[]>;
    onChange: (value: Record<string, string[]>) => void;
}

export default function PreferredTimeSlotSettings({
                                                      value,
                                                      onChange,
                                                  }: PreferredTimeSlotSettingsProps) {
    const { control } = useFormContext<AcademicWizardValues>();

    const lessons = useWatch({ control, name: 'lessons' }) ?? [];
    const teachingPeriods =
        useWatch({ control, name: 'teachingPeriods' }) ?? [];

    const periodOptions = teachingPeriods.map((period) => ({
        id: period.id,
        label: period.label || `${period.start} – ${period.end}`,
    }));

    function updatePreferences(
        lessonId: string,
        periodIds: string[],
    ) {
        const next = { ...value };

        if (periodIds.length === 0) {
            delete next[lessonId];
        } else {
            next[lessonId] = periodIds;
        }

        onChange(next);
    }

    return (
        <Stack spacing={2}>
            <Typography variant="body2" color="text.secondary">
                Choose preferred teaching periods for each lesson.
                Lessons without preferences remain unrestricted.
            </Typography>

            {lessons.map((lesson) => (
                <Box key={lesson.id}>
                    <Autocomplete
                        multiple
                        size="small"
                        options={periodOptions}
                        value={periodOptions.filter((period) =>
                            (value[lesson.id] ?? []).includes(period.id),
                        )}
                        onChange={(_, selected) =>
                            updatePreferences(
                                lesson.id,
                                selected.map((period) => period.id),
                            )
                        }
                        isOptionEqualToValue={(option, selected) =>
                            option.id === selected.id
                        }
                        renderInput={(params) => (
                            <TextField
                                {...params}
                                label={lesson.name}
                                helperText="Select one or more preferred periods."
                            />
                        )}
                    />
                </Box>
            ))}
        </Stack>
    );
}