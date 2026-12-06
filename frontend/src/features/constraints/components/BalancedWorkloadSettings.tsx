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

import ReferenceAutocomplete from './ReferenceAutocomplete';

interface BalancedWorkloadSettingsProps {
    value: string[];
    onChange: (value: string[]) => void;
}

export default function BalancedWorkloadSettings({
                                                     value,
                                                     onChange,
                                                 }: BalancedWorkloadSettingsProps) {
    const { control } =
        useFormContext<AcademicWizardValues>();

    const teachers =
        useWatch({ control, name: 'teachers' }) ?? [];

    const teacherOptions = teachers.map(
        (teacher) => ({
            id: teacher.id,
            label: teacher.name || teacher.id,
        }),
    );

    return (
        <Stack spacing={2}>
            <Typography
                variant="body2"
                color="text.secondary"
            >
                Select the teachers whose assignment
                counts should be balanced. At least
                two teachers are required.
            </Typography>

            <ReferenceAutocomplete
                label="Teachers to balance"
                helperText="Select at least two teachers for a meaningful comparison."
                options={teacherOptions}
                value={value}
                onChange={onChange}
            />
        </Stack>
    );
}