import {
    Autocomplete,
    Chip,
    TextField,
} from '@mui/material';

import {
    resolveSelectedReferences,
    type ReferenceOption,
} from '../utils/constraintReferences';

interface ReferenceAutocompleteProps {
    label: string;
    helperText?: string;
    options: ReferenceOption[];
    value: string[];
    onChange: (value: string[]) => void;
}

export default function ReferenceAutocomplete({
                                                  label,
                                                  helperText,
                                                  options,
                                                  value,
                                                  onChange,
                                              }: ReferenceAutocompleteProps) {
    const selected = resolveSelectedReferences(
        value,
        options,
    );

    const invalidOptions = selected.filter(
        (option) => option.invalid,
    );

    const hasInvalidReferences =
        invalidOptions.length > 0;

    return (
        <Autocomplete<ReferenceOption, true, false, false>
            multiple
            size="small"
            fullWidth
            filterSelectedOptions
            options={[
                ...options,
                ...invalidOptions,
            ]}
            value={selected}
            getOptionLabel={(option) => option.label}
            getOptionDisabled={(option) =>
                Boolean(option.invalid)
            }
            isOptionEqualToValue={(option, selected) =>
                option.id === selected.id
            }
            onChange={(_, selectedOptions) =>
                onChange(
                    selectedOptions.map(
                        (option) => option.id,
                    ),
                )
            }
            renderValue={(selectedOptions, getItemProps) =>
                selectedOptions.map((option, index) => {
                    const { key, ...itemProps } =
                        getItemProps({ index });

                    return (
                        <Chip
                            key={key}
                            {...itemProps}
                            size="small"
                            label={option.label}
                            color={
                                option.invalid
                                    ? 'error'
                                    : 'default'
                            }
                            variant={
                                option.invalid
                                    ? 'outlined'
                                    : 'filled'
                            }
                        />
                    );
                })
            }
            renderInput={(params) => (
                <TextField
                    {...params}
                    label={label}
                    error={hasInvalidReferences}
                    helperText={
                        hasInvalidReferences
                            ? 'Remove invalid references to continue.'
                            : helperText
                    }
                />
            )}
        />
    );
}