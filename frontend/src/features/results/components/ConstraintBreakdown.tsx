import {
    Accordion,
    AccordionDetails,
    AccordionSummary,
    Alert,
    Box,
    Chip,
    Divider,
    Stack,
    Typography,
} from '@mui/material';

import type {ConstraintEvaluationResponse, ResultAssignmentResponse,} from '../types/optimizationResult';

import {
    createResultEntityIndex,
    formatViolationMessage,
    resolveResultEntity,
    type ResultEntityIndex,
} from '../utils/resultEntities';

import {CheckCircle, ExpandMore, WarningAmberOutlined,} from '@mui/icons-material';

import type {PlanningConstraintSummary,} from '../../plannings/types/planning';

import styles from './ScheduleVisualization.module.css';
import {useMemo} from "react";

interface ConstraintBreakdownProps {
    evaluations: readonly ConstraintEvaluationResponse[];
    constraints?: readonly PlanningConstraintSummary[];
    assignments: readonly ResultAssignmentResponse[];
}

interface ConstraintSectionProps {
    title: string;
    description: string;
    evaluations: readonly ConstraintEvaluationResponse[];
    constraints: readonly PlanningConstraintSummary[];
    entityIndex: ResultEntityIndex;
}

interface ConstraintItemProps {
    evaluation: ConstraintEvaluationResponse;
    name: string;
    entityIndex: ResultEntityIndex;
}

function resolveConstraintName(
    constraintId: string,
    constraints: readonly PlanningConstraintSummary[],
): string {
    const constraint = constraints.find(
        (item) => item.id === constraintId,
    );

    if (constraint?.name) {
        return constraint.name;
    }

    if (constraint?.key) {
        return constraint.key
            .toLowerCase()
            .split('_')
            .map(
                (word) =>
                    word.charAt(0).toUpperCase() +
                    word.slice(1),
            )
            .join(' ');
    }

    return constraintId;
}

function ConstraintItem({
                            evaluation,
                            name,
                            entityIndex,
                        }: ConstraintItemProps) {
    const satisfied = evaluation.violations === 0;

    const severity = satisfied
        ? 'success'
        : evaluation.type === 'HARD'
            ? 'error'
            : 'warning';

    return (
        <Accordion
            disableGutters
            elevation={0}
            className={styles.constraintAccordion}
        >
            <AccordionSummary
                expandIcon={<ExpandMore />}
            >
                <Box className={styles.constraintSummary}>
                    <Box className={styles.constraintName}>
                        {satisfied ? (
                            <CheckCircle
                                color="success"
                                fontSize="small"
                            />
                        ) : (
                            <WarningAmberOutlined
                                color={severity}
                                fontSize="small"
                            />
                        )}

                        <Typography variant="body2">
                            {name}
                        </Typography>
                    </Box>

                    <Chip
                        size="small"
                        variant="outlined"
                        color={severity}
                        label={
                            satisfied
                                ? 'Satisfied'
                                : `${evaluation.violations} ${
                                    evaluation.violations === 1
                                        ? 'violation'
                                        : 'violations'
                                }`
                        }
                    />
                </Box>
            </AccordionSummary>

            <AccordionDetails>
                <Stack spacing={2}>
                    <Box className={styles.constraintMetrics}>
                        <Box>
                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                Violations
                            </Typography>

                            <Typography variant="h6">
                                {evaluation.violations}
                            </Typography>
                        </Box>

                        <Box>
                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                Weight
                            </Typography>

                            <Typography variant="h6">
                                {evaluation.weight}
                            </Typography>
                        </Box>

                        <Box>
                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                Raw penalty
                            </Typography>

                            <Typography variant="h6">
                                {evaluation.rawPenalty}
                            </Typography>
                        </Box>

                        <Box>
                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                Weighted penalty
                            </Typography>

                            <Typography variant="h6">
                                {evaluation.weightedPenalty}
                            </Typography>
                        </Box>
                    </Box>

                    <Divider />

                    {satisfied ? (
                        <Typography
                            variant="body2"
                            color="success.main"
                        >
                            No violations detected.
                        </Typography>
                    ) : (
                        <Stack spacing={2}>
                            <Typography variant="subtitle2">
                                Violation details
                            </Typography>

                            {evaluation.violationDetails.length === 0
                                ? (
                                    <Typography
                                        variant="body2"
                                        color="text.secondary"
                                    >
                                        No additional details available.
                                    </Typography>
                                )
                                : evaluation.violationDetails.map(
                                    (violation, index) => (
                                        <Box
                                            key={index}
                                            className={
                                                styles.violationDetail
                                            }
                                        >
                                            <Typography variant="body2">
                                                {formatViolationMessage(
                                                    violation.message,
                                                    violation.relatedEntityIds,
                                                    entityIndex,
                                                )}
                                            </Typography>

                                            <Typography
                                                variant="caption"
                                                color="text.secondary"
                                            >
                                                Penalty: {violation.penalty}
                                            </Typography>

                                            {violation.relatedEntityIds.length > 0 && (
                                                <Stack spacing={1}>
                                                    <Typography
                                                        variant="caption"
                                                        color="text.secondary"
                                                    >
                                                        Related entities
                                                    </Typography>

                                                    <Box className={styles.relatedEntities}>
                                                        {[...new Set(violation.relatedEntityIds)].map(
                                                            (id) => {
                                                                const entity = resolveResultEntity(
                                                                    id,
                                                                    entityIndex,
                                                                );

                                                                return (
                                                                    <Chip
                                                                        key={id}
                                                                        size="small"
                                                                        variant="outlined"
                                                                        label={entity?.name ?? id}
                                                                        title={id}
                                                                        className={styles.relatedEntity}
                                                                    />
                                                                );
                                                            },
                                                        )}
                                                    </Box>
                                                </Stack>
                                            )}
                                        </Box>
                                    ),
                                )}
                        </Stack>
                    )}
                </Stack>
            </AccordionDetails>
        </Accordion>
    );
}

function ConstraintSection({
                               title,
                               description,
                               evaluations,
                               constraints,
                               entityIndex,
                           }: ConstraintSectionProps) {
    const totalViolations = evaluations.reduce(
        (total, evaluation) =>
            total + evaluation.violations,
        0,
    );

    const totalPenalty = evaluations.reduce(
        (total, evaluation) =>
            total + evaluation.weightedPenalty,
        0,
    );

    return (
        <Stack spacing={2}>
            <Box>
                <Typography variant="h5">
                    {title}
                </Typography>

                <Typography
                    variant="body2"
                    color="text.secondary"
                >
                    {description}
                </Typography>
            </Box>

            <Box className={styles.constraintSectionTotals}>
                <Typography variant="body2">
                    {evaluations.length}{' '}
                    {evaluations.length === 1
                        ? 'evaluated constraint'
                        : 'evaluated constraints'}
                </Typography>


                <Typography variant="body2">
                    {totalViolations}{' '}
                    {totalViolations === 1
                        ? 'violation'
                        : 'violations'}
                </Typography>

                <Typography variant="body2">
                    Weighted penalty: {totalPenalty}
                </Typography>
            </Box>

            {evaluations.length === 0 ? (
                <Alert severity="info">
                    No constraints of this type were evaluated.
                </Alert>
            ) : (
                <Stack spacing={1}>
                    {evaluations.map((evaluation) => (
                        <ConstraintItem
                            key={evaluation.constraintId}
                            evaluation={evaluation}
                            name={resolveConstraintName(
                                evaluation.constraintId,
                                constraints,
                            )}
                            entityIndex={entityIndex}
                        />
                    ))}
                </Stack>
            )}
        </Stack>
    );
}

export function ConstraintBreakdown({
                                        evaluations,
                                        constraints = [],
                                        assignments,
                                    }: ConstraintBreakdownProps) {
    const entityIndex = useMemo(
        () => createResultEntityIndex(assignments),
        [assignments],
    );

    if (evaluations.length === 0) {
        return (
            <Alert severity="info">
                No constraint evaluations are available
                for this result.
            </Alert>
        );
    }

    const hardConstraints = evaluations.filter(
        (evaluation) => evaluation.type === 'HARD',
    );

    const softConstraints = evaluations.filter(
        (evaluation) => evaluation.type === 'SOFT',
    );

    const otherConstraints = evaluations.filter(
        (evaluation) =>
            evaluation.type !== 'HARD' &&
            evaluation.type !== 'SOFT',
    );

    return (
        <Stack spacing={4}>
            <ConstraintSection
                title="Hard constraints"
                description={
                    'Mandatory requirements that determine schedule feasibility.'
                }
                evaluations={hardConstraints}
                constraints={constraints}
                entityIndex={entityIndex}
            />

            <Divider />

            <ConstraintSection
                title="Soft constraints"
                description={
                    'Preferences and quality criteria used to optimize the schedule.'
                }
                evaluations={softConstraints}
                constraints={constraints}
                entityIndex={entityIndex}
            />

            {otherConstraints.length > 0 && (
                <>
                    <Divider />

                    <ConstraintSection
                        title="Other constraints"
                        description={
                            'Additional constraint evaluations.'
                        }
                        evaluations={otherConstraints}
                        constraints={constraints}
                        entityIndex={entityIndex}
                    />
                </>
            )}
        </Stack>
    );
}