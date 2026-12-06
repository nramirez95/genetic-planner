import type { FieldPath } from 'react-hook-form';

import type {
    AcademicWizardValues,
    WizardStepId,
} from './wizard';

export type ConfigurableWizardStepId =
    Exclude<WizardStepId, 'review'>;

export interface WizardValidationIssue {
    stepId: ConfigurableWizardStepId;
    path: FieldPath<AcademicWizardValues>;
    message: string;
}

export interface WizardValidationResult {
    valid: boolean;
    issues: WizardValidationIssue[];
}