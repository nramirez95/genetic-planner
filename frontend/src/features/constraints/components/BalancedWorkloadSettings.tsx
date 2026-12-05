import {
    Autocomplete,
    Stack,
    TextField,
    Typography,
} from '@mui/material';

import { useFormContext, useWatch } from 'react-hook-form';
import type { AcademicWizardValues } from '../../wizard/types/wizard';

interface BalancedWorkloadSettingsProps {
    value: string[];
    onChange: (value: string[]) => void;
}

export default function BalancedWorkloadSettings({
                                                     value,
                                                     onChange,
                                                 }: BalancedWorkloadSettingsProps) {
    const { control } = useFormContext<AcademicWizardValues>();

    const teachers = useWatch({ control, name: 'teachers' }) ?? [];

    return (
        <Stack spacing={2}>
            <Typography variant="body2" color="text.secondary">
                Select the teachers whose assignment counts should be
                balanced. At least two teachers are recommended.
            </Typography>

            <Autocomplete
                multiple
                size="small"
                options={teachers}
                getOptionLabel={(teacher) => teacher.name}
                value={teachers.filter((teacher) =>
                    value.includes(teacher.id),
                )}
                onChange={(_, selected) =>
                    onChange(selected.map((teacher) => teacher.id))
                }
                isOptionEqualToValue={(option, selected) =>
                    option.id === selected.id
                }
                renderInput={(params) => (
                    <TextField
                        {...params}
                        label="Teachers to balance"
                        helperText="Select at least two teachers for a meaningful comparison."
                    />
                )}
            />
        </Stack>
    );
}