import {
    Alert,
    Box,
    Button,
    Typography,
} from '@mui/material';

import ArrowForwardOutlinedIcon from '@mui/icons-material/ArrowForwardOutlined';

import { WIZARD_STEPS } from '../../types/wizard';

import type {
    ConfigurableWizardStepId,
    WizardValidationResult,
} from '../../types/wizardValidation';

interface ReviewValidationProps {
    result: WizardValidationResult;
    onEdit: (
        stepId: ConfigurableWizardStepId,
    ) => void;
}

export default function ReviewValidation({
                                             result,
                                             onEdit,
                                         }: ReviewValidationProps) {
    if (result.valid) {
        return (
            <Alert severity="success">
                <Typography sx={{ fontWeight: 600 }}>
                    Planning configuration is valid.
                </Typography>

                <Typography variant="body2">
                    All configuration checks have passed.
                </Typography>
            </Alert>
        );
    }

    const invalidSteps = WIZARD_STEPS.filter(
        (step) =>
            result.issues.some(
                (issue) => issue.stepId === step.id,
            ),
    );

    return (
        <Alert severity="error">
            <Typography sx={{ fontWeight: 600 }}>
                Planning configuration requires attention.
            </Typography>

            <Typography variant="body2" sx={{ mb: 2 }}>
                Resolve the following issues before
                generating the schedule.
            </Typography>

            {invalidSteps.map((step) => {
                const issues = result.issues.filter(
                    (issue) => issue.stepId === step.id,
                );

                return (
                    <Box
                        key={step.id}
                        sx={{ mb: 2 }}
                    >
                        <Typography sx={{ fontWeight: 600 }}>
                            {step.label}
                        </Typography>

                        <Box
                            component="ul"
                            sx={{
                                pl: 2.5,
                                my: 1,
                            }}
                        >
                            {issues.map((issue, index) => (
                                <Typography
                                    component="li"
                                    variant="body2"
                                    key={`${issue.path}-${index}`}
                                >
                                    {issue.message}
                                </Typography>
                            ))}
                        </Box>

                        <Button
                            size="small"
                            color="error"
                            endIcon={
                                <ArrowForwardOutlinedIcon />
                            }
                            onClick={() => onEdit(
                                step.id as ConfigurableWizardStepId,
                            )}
                        >
                            Review {step.label}
                        </Button>
                    </Box>
                );
            })}
        </Alert>
    );
}