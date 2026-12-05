
import {
    Box,
    Divider,
    FormHelperText,
    Stack,
    TextField,
    Typography,
} from '@mui/material';
import { useFormContext, useWatch } from 'react-hook-form';

import type { AcademicWizardValues } from '../../wizard/types/wizard';

import {
    CONSTRAINT_DEFINITIONS,
    createDefaultConstraint,
} from '../constants/constraintDefinitions';

import type {
    ConstraintKey,
    ConstraintValues,
} from '../types/constraints';

import ConstraintCard from './ConstraintCard';
import AvailabilitySettings from './AvailabilitySettings';
import PreferredTimeSlotSettings from './PreferredTimeSlotSettings';
import BalancedWorkloadSettings from './BalancedWorkloadSettings';

export default function ConstraintEditor() {
    const {
        control,
        getValues,
        setValue,
        clearErrors,
        formState: { errors },
    } = useFormContext<AcademicWizardValues>();

    const constraints = useWatch({
        control,
        name: 'constraints',
    }) ?? [];

    function findConstraint(key: ConstraintKey) {
        return constraints.find(
            (constraint) => constraint.key === key,
        );
    }

    function updateConstraints(next: ConstraintValues[]) {
        clearErrors('constraints');

        setValue('constraints', next, {
            shouldDirty: true,
            shouldTouch: true,
            shouldValidate: true,
        });
    }

    function toggleConstraint(
        key: ConstraintKey,
        enabled: boolean,
    ) {
        const current = getValues('constraints') ?? [];

        if (!enabled) {
            updateConstraints(
                current.filter(
                    (constraint) => constraint.key !== key,
                ),
            );
            return;
        }

        const definition = CONSTRAINT_DEFINITIONS.find(
            (item) => item.key === key,
        );

        if (
            !definition ||
            current.some((item) => item.key === key)
        ) {
            return;
        }

        updateConstraints([
            ...current,
            createDefaultConstraint(definition),
        ]);
    }

    function updateConstraint(
        key: ConstraintKey,
        updates: Partial<ConstraintValues>,
    ) {
        updateConstraints(
            (getValues('constraints') ?? []).map((constraint) =>
                constraint.key === key
                    ? { ...constraint, ...updates }
                    : constraint,
            ),
        );
    }

    function renderConstraints(type: 'HARD' | 'SOFT') {
        return CONSTRAINT_DEFINITIONS
            .filter((definition) => definition.type === type)
            .map((definition) => {
                const constraint = findConstraint(definition.key);

                const constraintIndex = constraints.findIndex(
                    (item) => item.key === definition.key,
                );

                const constraintErrors =
                    constraintIndex >= 0
                        ? errors.constraints?.[constraintIndex]
                        : undefined;

                const availabilityError =
                    constraintErrors?.availableTimeSlotIdsByResourceId?.message;

                const availabilityErrorMessage =
                    typeof availabilityError === 'string'
                        ? availabilityError
                        : undefined;

                const preferredTimeSlotError =
                    constraintErrors?.preferredTimeSlotIdsByActivityId?.message;

                const preferredTimeSlotErrorMessage =
                    typeof preferredTimeSlotError === 'string'
                        ? preferredTimeSlotError
                        : undefined;

                return (
                    <ConstraintCard
                        key={definition.key}
                        definition={definition}
                        enabled={Boolean(constraint)}
                        weight={
                            constraint?.weight ??
                            definition.defaultWeight
                        }
                        weightError={
                            constraintErrors?.weight?.message
                        }
                        onToggle={(enabled) =>
                            toggleConstraint(
                                definition.key,
                                enabled,
                            )
                        }
                        onWeightChange={(weight) =>
                            updateConstraint(
                                definition.key,
                                { weight },
                            )
                        }
                    >
                        {constraint?.key === 'AVAILABILITY' && (
                            <Box>
                                <AvailabilitySettings
                                    value={
                                        constraint
                                            .availableTimeSlotIdsByResourceId ??
                                        {}
                                    }
                                    onChange={(value) =>
                                        updateConstraint(
                                            'AVAILABILITY',
                                            {
                                                availableTimeSlotIdsByResourceId:
                                                value,
                                            },
                                        )
                                    }
                                />

                                {constraintErrors
                                    ?.availableTimeSlotIdsByResourceId
                                    ?.message && (
                                    <FormHelperText error>
                                        {availabilityErrorMessage && (
                                            <FormHelperText error>
                                                {availabilityErrorMessage}
                                            </FormHelperText>
                                        )}
                                    </FormHelperText>
                                )}
                            </Box>
                        )}

                        {constraint?.key === 'PREFERRED_TIME_SLOT' && (
                            <Box>
                                <PreferredTimeSlotSettings
                                    value={
                                        constraint
                                            .preferredTimeSlotIdsByActivityId ??
                                        {}
                                    }
                                    onChange={(value) =>
                                        updateConstraint(
                                            'PREFERRED_TIME_SLOT',
                                            {
                                                preferredTimeSlotIdsByActivityId:
                                                value,
                                            },
                                        )
                                    }
                                />

                                {constraintErrors
                                    ?.preferredTimeSlotIdsByActivityId
                                    ?.message && (
                                    <FormHelperText error>
                                        {preferredTimeSlotErrorMessage && (
                                            <FormHelperText error>
                                                {preferredTimeSlotErrorMessage}
                                            </FormHelperText>
                                        )}
                                    </FormHelperText>
                                )}
                            </Box>
                        )}

                        {constraint?.key === 'MAX_CONSECUTIVE' && (
                            <TextField
                                label="Maximum consecutive lessons"
                                type="number"
                                size="small"
                                value={
                                    constraint.maxConsecutive ?? 3
                                }
                                onChange={(event) =>
                                    updateConstraint(
                                        'MAX_CONSECUTIVE',
                                        {
                                            maxConsecutive: Number(
                                                event.target.value,
                                            ),
                                        },
                                    )
                                }
                                error={Boolean(
                                    constraintErrors?.maxConsecutive,
                                )}
                                helperText={
                                    constraintErrors
                                        ?.maxConsecutive?.message ??
                                    'Maximum number of consecutive lessons before a penalty applies.'
                                }
                                slotProps={{
                                    htmlInput: {
                                        min: 1,
                                        step: 1,
                                    },
                                }}
                                sx={{
                                    width: {
                                        xs: '100%',
                                        sm: 300,
                                    },
                                }}
                            />
                        )}

                        {constraint?.key === 'BALANCED_WORKLOAD' && (
                            <Stack spacing={2}>
                                <BalancedWorkloadSettings
                                    value={
                                        constraint.resourceIds ?? []
                                    }
                                    onChange={(value) =>
                                        updateConstraint(
                                            'BALANCED_WORKLOAD',
                                            {
                                                resourceIds: value,
                                            },
                                        )
                                    }
                                />

                                {constraintErrors
                                    ?.resourceIds?.message && (
                                    <FormHelperText error>
                                        {
                                            constraintErrors
                                                .resourceIds.message
                                        }
                                    </FormHelperText>
                                )}

                                <TextField
                                    label="Allowed assignment difference"
                                    type="number"
                                    size="small"
                                    value={
                                        constraint.allowedDifference ?? 1
                                    }
                                    onChange={(event) =>
                                        updateConstraint(
                                            'BALANCED_WORKLOAD',
                                            {
                                                allowedDifference: Number(
                                                    event.target.value,
                                                ),
                                            },
                                        )
                                    }
                                    error={Boolean(
                                        constraintErrors
                                            ?.allowedDifference,
                                    )}
                                    helperText={
                                        constraintErrors
                                            ?.allowedDifference?.message ??
                                        'Maximum difference in assignment counts before a penalty applies.'
                                    }
                                    slotProps={{
                                        htmlInput: {
                                            min: 0,
                                            step: 1,
                                        },
                                    }}
                                    sx={{
                                        width: {
                                            xs: '100%',
                                            sm: 300,
                                        },
                                    }}
                                />
                            </Stack>
                        )}
                    </ConstraintCard>
                );
            });
    }

    return (
        <Stack spacing={3}>
            <Box>
                <Typography variant="h6">
                    Hard constraints
                </Typography>

                <Typography
                    variant="body2"
                    color="text.secondary"
                >
                    Rules that determine whether a schedule
                    is feasible.
                </Typography>
            </Box>

            <Stack spacing={2}>
                {renderConstraints('HARD')}
            </Stack>

            <Divider />

            <Box>
                <Typography variant="h6">
                    Soft constraints
                </Typography>

                <Typography
                    variant="body2"
                    color="text.secondary"
                >
                    Preferences used to optimize schedule quality.
                </Typography>
            </Box>

            <Stack spacing={2}>
                {renderConstraints('SOFT')}
            </Stack>
        </Stack>
    );
}
