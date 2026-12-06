import {
    Step,
    StepLabel,
    Stepper,
} from '@mui/material';

import {
    WIZARD_STEPS,
    type WizardStepId,
} from '../types/wizard';

interface WizardStepperProps {
    activeStep: number;
    invalidSteps?: WizardStepId[];
    hasReviewed?: boolean;
}

export default function WizardStepper({
                                          activeStep,
                                          invalidSteps = [],
                                          hasReviewed = false,
                                      }: WizardStepperProps) {
    return (
        <Stepper
            activeStep={activeStep}
            orientation="vertical"
        >
            {WIZARD_STEPS.map((step, index) => {
                const hasError =
                    invalidSteps.includes(step.id);

                const completed =
                    !hasError &&
                    step.id !== 'review' &&
                    index !== activeStep &&
                    (
                        hasReviewed ||
                        index < activeStep
                    );

                return (
                    <Step
                        key={step.id}
                        completed={completed}
                    >
                        <StepLabel error={hasError}>
                            {step.label}
                        </StepLabel>
                    </Step>
                );
            })}
        </Stepper>
    );
}