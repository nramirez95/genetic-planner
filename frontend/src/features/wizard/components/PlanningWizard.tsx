import {useState} from 'react';
import {Alert, Box, Paper, Typography} from '@mui/material';
import {FormProvider, useForm} from 'react-hook-form';

import {type AcademicWizardValues, WIZARD_STEPS,} from '../types/wizard';

import BasicsStep from '../steps/BasicsStep';
import WizardStepper from './WizardStepper';
import WizardNavigation from './WizardNavigation';
import ResourcesStep from '../steps/ResourcesStep';
import ActivitiesStep from '../steps/ActivitiesStep';
import ReviewStep from '../steps/ReviewStep';
import TimeSlotsLocationsStep, {type SchedulingTab,} from '../steps/TimeSlotsLocationsStep';

import styles from './PlanningWizard.module.css';
import {createDefaultConstraints} from "../../constraints/constants/constraintDefinitions.ts";
import ConstraintsStep from "../steps/ConstraintsStep.tsx";
import OptimizationStep from '../steps/OptimizationStep';

import {createDefaultOptimizationFormValues,} from '../../optimization/constants/optimizationPresets';

import {STEP_FIELDS, validateWizard, validateWizardStep,} from '../validation/wizardValidation';

import type {ConfigurableWizardStepId, WizardValidationIssue, WizardValidationResult,} from '../types/wizardValidation';

export default function PlanningWizard() {
    const [activeStep, setActiveStep] = useState(0);

    const [schedulingTab, setSchedulingTab] =
        useState<SchedulingTab>('periods');

    const [invalidPeriodIndex, setInvalidPeriodIndex] =
        useState<number | null>(null);

    const [validationRequestId, setValidationRequestId] =
        useState(0);

    const [reviewValidation, setReviewValidation] =
        useState<WizardValidationResult | null>(null);

    const [editingFromReview, setEditingFromReview] =
        useState(false);

    const [generationReady, setGenerationReady] =
        useState(false);

    const methods = useForm<AcademicWizardValues>({
        mode: 'onTouched',
        shouldUnregister: false,
        defaultValues: {
            id: crypto.randomUUID(),
            name: '',
            horizonStart: '',
            horizonEnd: '',
            teachers: [],
            studentGroups: [],
            lessons: [],
            classrooms: [],
            teachingPeriods: [],
            constraints: createDefaultConstraints(),
            optimization: createDefaultOptimizationFormValues(),
        },
    });

    const {
        getValues,
        setError,
        clearErrors,
    } = methods;

    const currentStep = WIZARD_STEPS[activeStep];
    const lastStep = WIZARD_STEPS.length - 1;

    function applyValidationErrors(
        issues: WizardValidationIssue[],
    ) {
        for (const issue of issues) {
            setError(issue.path, {
                type: 'validate',
                message: issue.message,
            });
        }
    }

    function focusSchedulingErrors(
        issues: WizardValidationIssue[],
    ) {
        const periodIndices = issues
            .filter(
                (issue) =>
                    issue.path.startsWith('teachingPeriods.'),
            )
            .map((issue) => {
                const [, index] = issue.path.split('.');

                return Number(index);
            })
            .filter(
                (index) =>
                    Number.isInteger(index) && index >= 0,
            );

        const hasPeriodErrors = issues.some(
            (issue) =>
                issue.path === 'teachingPeriods' ||
                issue.path.startsWith('teachingPeriods.'),
        );

        const hasClassroomErrors = issues.some(
            (issue) =>
                issue.path === 'classrooms' ||
                issue.path.startsWith('classrooms.'),
        );

        if (hasPeriodErrors) {
            setSchedulingTab('periods');

            setInvalidPeriodIndex(
                periodIndices.length > 0
                    ? Math.min(...periodIndices)
                    : null,
            );
        } else if (hasClassroomErrors) {
            setSchedulingTab('classrooms');
            setInvalidPeriodIndex(null);
        } else {
            setInvalidPeriodIndex(null);
        }

        if (hasPeriodErrors || hasClassroomErrors) {
            setValidationRequestId(
                (current) => current + 1,
            );
        }
    }

    function validateCurrentStep(): boolean {
        if (currentStep.id === 'review') {
            return true;
        }

        const stepId = currentStep.id;

        clearErrors(STEP_FIELDS[stepId]);

        const result = validateWizardStep(
            stepId,
            getValues(),
        );

        applyValidationErrors(result.issues);

        if (stepId === 'timeSlotsLocations') {
            focusSchedulingErrors(result.issues);
        }

        return result.valid;
    }

    function validateCompleteWizard(): WizardValidationResult {
        clearErrors();

        const result = validateWizard(getValues());

        applyValidationErrors(result.issues);

        return result;
    }

    function openReview() {
        const result = validateCompleteWizard();

        setReviewValidation(result);
        setEditingFromReview(false);
        setGenerationReady(false);
        setActiveStep(lastStep);
    }

    function handleEditFromReview(
        stepId: ConfigurableWizardStepId,
        tab?: SchedulingTab,
    ) {
        const targetIndex = WIZARD_STEPS.findIndex(
            (step) => step.id === stepId,
        );

        if (targetIndex < 0) {
            return;
        }

        setGenerationReady(false);
        setEditingFromReview(true);

        if (stepId === 'timeSlotsLocations') {
            const result = validateWizardStep(
                stepId,
                getValues(),
            );

            if (tab) {
                setSchedulingTab(tab);

                const prefix = tab === 'periods'
                    ? 'teachingPeriods'
                    : 'classrooms';

                focusSchedulingErrors(
                    result.issues.filter(
                        (issue) =>
                            issue.path === prefix ||
                            issue.path.startsWith(`${prefix}.`),
                    ),
                );
            } else {
                focusSchedulingErrors(result.issues);
            }
        }

        setActiveStep(targetIndex);
    }

    function handleGenerate() {
        const result = validateCompleteWizard();

        setReviewValidation(result);
        setGenerationReady(result.valid);

        if (!result.valid) {
            return;
        }

        // GP-59: create the planning and execute optimization.
    }

    function handleNext() {
        if (!validateCurrentStep()) {
            return;
        }

        if (
            editingFromReview ||
            activeStep === lastStep - 1
        ) {
            openReview();
            return;
        }

        setActiveStep((previous) =>
            Math.min(previous + 1, lastStep),
        );
    }

    function handleBack() {
        setGenerationReady(false);

        if (editingFromReview) {
            openReview();
            return;
        }

        setActiveStep((previous) =>
            Math.max(previous - 1, 0),
        );
    }

    function renderStep() {
        switch (currentStep.id) {
            case 'basics':
                return <BasicsStep />;
            case 'resources':
                return <ResourcesStep />;
            case 'activities':
                return <ActivitiesStep />;
            case 'timeSlotsLocations':
                return (
                    <TimeSlotsLocationsStep
                        activeTab={schedulingTab}
                        onTabChange={setSchedulingTab}
                        invalidPeriodIndex={invalidPeriodIndex}
                        validationRequestId={validationRequestId}
                    />
                );
            case 'constraints':
                return <ConstraintsStep />;
            case 'optimization':
                return <OptimizationStep />;
            case 'review':
                return (
                    <ReviewStep
                        validation={
                            reviewValidation ??
                            validateWizard(getValues())
                        }
                        onEdit={handleEditFromReview}
                    />
                );
        }
    }

    return (
        <FormProvider {...methods}>
            <Box className={styles.wizard}>
                <Box className={styles.header}>
                    <Typography variant="h2" component="h1">
                        Academic Planning Wizard
                    </Typography>

                    <Typography color="text.secondary">
                        Configure your academic schedule step by step.
                    </Typography>
                </Box>

                <Box className={styles.layout}>
                    <Paper
                        variant="outlined"
                        className={styles.stepperPanel}
                    >
                        <WizardStepper
                            activeStep={activeStep}
                            hasReviewed={reviewValidation !== null}
                            invalidSteps={
                                reviewValidation?.issues.map(
                                    (issue) => issue.stepId,
                                ) ?? []
                            }
                        />
                    </Paper>

                    <Paper
                        variant="outlined"
                        className={styles.contentPanel}
                    >
                        <Box className={styles.content}>
                            <Typography
                                variant="body2"
                                color="text.secondary"
                            >
                                Step {activeStep + 1} of {WIZARD_STEPS.length}
                            </Typography>

                            {renderStep()}

                            {currentStep.id === 'review' && generationReady && (
                                <Alert severity="info">
                                    Configuration validated. Schedule generation
                                    is not available yet.
                                </Alert>
                            )}
                        </Box>

                        <WizardNavigation
                            activeStep={activeStep}
                            lastStep={lastStep}
                            isValidating={false}
                            editingFromReview={editingFromReview}
                            onBack={handleBack}
                            onNext={handleNext}
                            onGenerate={handleGenerate}
                        />
                    </Paper>
                </Box>
            </Box>
        </FormProvider>
    );
}
