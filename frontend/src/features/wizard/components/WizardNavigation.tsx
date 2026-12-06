import { Button } from '@mui/material';

import {
    ArrowBackOutlined,
    ArrowForwardOutlined,
    PlayArrowOutlined,
} from '@mui/icons-material';

import styles from './PlanningWizard.module.css';

interface WizardNavigationProps {
    activeStep: number;
    lastStep: number;
    isValidating: boolean;
    editingFromReview: boolean;
    onBack: () => void;
    onNext: () => void;
    onGenerate: () => void;
}

export default function WizardNavigation({
                                             activeStep,
                                             lastStep,
                                             isValidating,
                                             editingFromReview,
                                             onBack,
                                             onNext,
                                             onGenerate,
                                         }: WizardNavigationProps) {
    const isReview = activeStep === lastStep;

    return (
        <div className={styles.navigation}>
            <Button
                variant="outlined"
                startIcon={<ArrowBackOutlined />}
                disabled={
                    (activeStep === 0 && !editingFromReview) ||
                    isValidating
                }
                onClick={onBack}
            >
                {editingFromReview
                    ? 'Back to review'
                    : 'Back'}
            </Button>

            {isReview ? (
                <Button
                    variant="contained"
                    startIcon={<PlayArrowOutlined />}
                    disabled={isValidating}
                    onClick={onGenerate}
                >
                    Generate Schedule
                </Button>
            ) : (
                <Button
                    variant="contained"
                    endIcon={<ArrowForwardOutlined />}
                    disabled={isValidating}
                    onClick={onNext}
                >
                    {editingFromReview
                        ? 'Save & review'
                        : 'Next'}
                </Button>
            )}
        </div>
    );
}