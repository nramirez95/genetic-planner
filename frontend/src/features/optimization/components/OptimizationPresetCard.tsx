import {
    Box,
    Chip,
    Paper,
    Radio,
    Typography,
} from '@mui/material';

import BoltOutlinedIcon from '@mui/icons-material/BoltOutlined';
import BalanceOutlinedIcon from '@mui/icons-material/BalanceOutlined';
import TrackChangesOutlinedIcon from '@mui/icons-material/TrackChangesOutlined';

import type {
    OptimizationPresetDefinition,
} from '../types/optimization';

interface OptimizationPresetCardProps {
    definition: OptimizationPresetDefinition;
    selected: boolean;
    onSelect: () => void;
}

const presetIcons = {
    FAST: BoltOutlinedIcon,
    BALANCED: BalanceOutlinedIcon,
    EXHAUSTIVE: TrackChangesOutlinedIcon,
};

export function OptimizationPresetCard({
                                           definition,
                                           selected,
                                           onSelect,
                                       }: OptimizationPresetCardProps) {
    const Icon = presetIcons[definition.key];

    return (
        <Paper
            component="label"
            variant="outlined"
            sx={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 2,
                p: 2,
                height: '100%',
                cursor: 'pointer',
                borderColor: selected
                    ? 'primary.main'
                    : 'divider',
                boxShadow: selected
                    ? '0 0 0 1px currentColor'
                    : 'none',
                color: selected
                    ? 'primary.main'
                    : 'text.primary',
                transition: 'border-color 150ms ease',
                '&:hover': {
                    borderColor: 'primary.main',
                },
                '&:focus-within': {
                    outline: '2px solid',
                    outlineColor: 'primary.main',
                    outlineOffset: 2,
                },
            }}
        >
            <Box
                sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 44,
                    height: 44,
                    flexShrink: 0,
                    borderRadius: 2,
                    bgcolor: 'action.hover',
                    color: selected
                        ? 'primary.main'
                        : 'text.secondary',
                }}
            >
                <Icon />
            </Box>

            <Box sx={{ flex: 1, minWidth: 0 }}>
                <Box
                    sx={{
                        display: 'flex',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 1,
                        mb: 0.5,
                    }}
                >
                    <Typography
                        variant="subtitle1"
                        color="text.primary"
                        sx={{ fontWeight: 600 }}
                    >
                        {definition.name}
                    </Typography>

                    {definition.recommended && (
                        <Chip
                            label="Recommended"
                            size="small"
                            variant="outlined"
                        />
                    )}
                </Box>

                <Typography
                    variant="body2"
                    color="text.secondary"
                >
                    {definition.description}
                </Typography>

                <Box
                    sx={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: 2,
                        mt: 2,
                    }}
                >
                    <Box>
                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            Population
                        </Typography>

                        <Typography
                            variant="subtitle1"
                            color="text.primary"
                            sx={{ fontWeight: 600 }}
                        >
                            {definition.configuration.populationSize}
                        </Typography>
                    </Box>

                    <Box>
                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            Generations
                        </Typography>

                        <Typography
                            variant="subtitle1"
                            color="text.primary"
                            sx={{ fontWeight: 600 }}
                        >
                            {definition.configuration.generationLimit}
                        </Typography>
                    </Box>
                </Box>
            </Box>

            <Radio
                name="optimization-preset"
                value={definition.key}
                checked={selected}
                onChange={onSelect}
                sx={{ p: 0 }}
            />
        </Paper>
    );
}