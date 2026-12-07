import {
    Dialog,
    DialogContent,
    DialogTitle,
} from '@mui/material';

import type {
    OptimizationFormValues,
} from '../../optimization/types/optimization';

import type {
    GenerationFailure,
    GenerationPhase,
} from '../types/generation';

import GeneratingView from './GeneratingView';
import GenerationErrorView from './GenerationErrorView';

interface GenerationDialogProps {
    phase: GenerationPhase;
    failure: GenerationFailure | null;
    optimization: OptimizationFormValues;
    onRetry: () => void;
    onRecover: () => void;
    onReturnToReview: () => void;
    onExit: () => void;
}

export default function GenerationDialog({
                                             phase,
                                             failure,
                                             optimization,
                                             onRetry,
                                             onRecover,
                                             onReturnToReview,
                                             onExit,
                                         }: GenerationDialogProps) {
    const hasError =
        phase === 'error' && failure !== null;


    return (
        <Dialog
            open={phase !== 'idle'}
            fullWidth
            maxWidth="sm"
            aria-labelledby="generation-dialog-title"
            onClose={() => {
                // Prevent accidental dismissal during
                // generation and error recovery.
            }}
        >
            <DialogTitle id="generation-dialog-title">
                {hasError
                    ? 'Generation interrupted'
                    : 'Schedule optimization'}
            </DialogTitle>

            <DialogContent>
                {hasError ? (
                    <GenerationErrorView
                        failure={failure}
                        onRetry={onRetry}
                        onRecover={onRecover}
                        onReturnToReview={onReturnToReview}
                        onExit={onExit}
                    />
                ) : (
                    <GeneratingView
                        phase={phase}
                        optimization={optimization}
                    />
                )}
            </DialogContent>
        </Dialog>
    );
}