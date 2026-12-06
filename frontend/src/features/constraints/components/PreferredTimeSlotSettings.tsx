import {
    Stack,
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

interface PreferredTimeSlotSettingsProps {
    value: Record<string, string[]>;
    onChange: (value: Record<string, string[]>) => void;
}

export default function PreferredTimeSlotSettings({
                                                      value,
                                                      onChange,
                                                  }: PreferredTimeSlotSettingsProps) {
    const { control } =
        useFormContext<AcademicWizardValues>();

    const lessons =
        useWatch({ control, name: 'lessons' }) ?? [];

    const teachingPeriods =
        useWatch({ control, name: 'teachingPeriods' }) ?? [];

    const periodOptions = teachingPeriods.map(
        (period) => ({
            id: period.id,
            label:
                period.label ||
                `${period.start} – ${period.end}`,
        }),
    );

    const invalidLessonIds = findInvalidRuleIds(
        value,
        lessons.map((lesson) => lesson.id),
    );

    function updatePreferences(
        lessonId: string,
        periodIds: string[],
    ) {
        onChange(
            updateReferenceRule(
                value,
                lessonId,
                periodIds,
                false,
            ),
        );
    }

    return (
        <Stack spacing={2}>
            <Typography
                variant="body2"
                color="text.secondary"
            >
                Choose preferred teaching periods for each
                lesson. Lessons without preferences
                remain unrestricted.
            </Typography>

            <InvalidReferencesAlert
                entityLabel="lesson"
                invalidIds={invalidLessonIds}
                onRemove={(id) =>
                    onChange(
                        removeReferenceRule(value, id),
                    )
                }
            />

            {lessons.map((lesson) => (
                <ReferenceAutocomplete
                    key={lesson.id}
                    label={lesson.name}
                    helperText="Select one or more preferred periods."
                    options={periodOptions}
                    value={value[lesson.id] ?? []}
                    onChange={(periodIds) =>
                        updatePreferences(
                            lesson.id,
                            periodIds,
                        )
                    }
                />
            ))}
        </Stack>
    );
}