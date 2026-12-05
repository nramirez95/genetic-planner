import { Box, Typography } from '@mui/material';

import ConstraintEditor from '../../constraints/components/ConstraintEditor';
import styles from '../components/PlanningWizard.module.css';

export default function ConstraintsStep() {
    return (
        <Box className={styles.stepContent}>
            <Box>
                <Typography variant="h5" component="h2">
                    Academic constraints
                </Typography>

                <Typography color="text.secondary">
                    Configure mandatory scheduling rules and optional
                    preferences to guide the optimization process.
                </Typography>
            </Box>

            <ConstraintEditor />
        </Box>
    );
}