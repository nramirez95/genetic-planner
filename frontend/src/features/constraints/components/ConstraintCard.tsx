import {
    Box,
    Card,
    CardContent,
    Chip,
    FormControlLabel, Stack,
    Switch,
    TextField,
    Typography,
} from '@mui/material';

import type {ConstraintDefinition} from '../constants/constraintDefinitions';

interface ConstraintCardProps {
    definition: ConstraintDefinition;
    enabled: boolean;
    weight: number;
    weightError?: string;
    onToggle: (enabled: boolean) => void;
    onWeightChange: (weight: number) => void;
    children?: React.ReactNode;
}

export default function ConstraintCard({
                                           definition,
                                           enabled,
                                           weight,
                                           weightError,
                                           onToggle,
                                           onWeightChange,
                                           children,
                                       }: ConstraintCardProps) {
    return (
        <Card variant="outlined">
            <CardContent>
                <Box
                    sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: 2,
                    }}
                >
                    <Box>
                        <Typography variant="subtitle1" sx={{fontWeight: 600}}>
                            {definition.name}
                        </Typography>

                        <Typography variant="body2" color="text.secondary">
                            {definition.description}
                        </Typography>
                    </Box>

                    <FormControlLabel
                        control={
                            <Switch
                                checked={enabled}
                                onChange={(_, checked) => onToggle(checked)}
                            />
                        }
                        label={enabled ? 'Enabled' : 'Disabled'}
                    />
                </Box>

                {enabled && (
                    <Box sx={{mt: 2}}>
                        <Stack
                            direction={{xs: 'column', sm: 'row'}}
                            spacing={2}
                            sx={{alignItems: 'flex-start'}}
                        >
                            <Chip
                                label={definition.type}
                                size="small"
                                variant="outlined"
                                sx={{mt: 0.5}}
                            />

                            <TextField
                                label="Weight"
                                type="number"
                                size="small"
                                value={weight}
                                error={Boolean(weightError)}
                                onChange={(event) =>
                                    onWeightChange(Number(event.target.value))
                                }
                                slotProps={{
                                    htmlInput: {
                                        min: 0.01,
                                        step: 1,
                                    },
                                }}
                                helperText={
                                    weightError ??
                                    'Higher weights increase the penalty for violations.'
                                }
                                sx={{width: {xs: '100%', sm: 250}}}
                            />
                        </Stack>

                        {children && <Box sx={{mt: 2}}>{children}</Box>}
                    </Box>
                )}
            </CardContent>
        </Card>
    );
}