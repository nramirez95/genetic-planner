import {
    Alert,
    AlertTitle,
    Box,
    Button,
    Stack,
    Typography,
} from '@mui/material';

import DeleteIcon from '@mui/icons-material/Delete';

interface InvalidReferencesAlertProps {
    entityLabel: string;
    invalidIds: string[];
    onRemove: (id: string) => void;
}

export default function InvalidReferencesAlert({
                                                   entityLabel,
                                                   invalidIds,
                                                   onRemove,
                                               }: InvalidReferencesAlertProps) {
    if (invalidIds.length === 0) {
        return null;
    }

    return (
        <Alert
            severity="error"
            variant="outlined"
            sx={{
                '& .MuiAlert-message': {
                    width: '100%',
                    minWidth: 0,
                },
            }}
        >
            <AlertTitle>
                Invalid {entityLabel} references
            </AlertTitle>

            <Typography variant="body2">
                The following rules reference entities
                that no longer exist. Remove these
                rules to continue.
            </Typography>

            <Stack spacing={1} sx={{ mt: 2 }}>
                {invalidIds.map((id) => (
                    <Box
                        key={id}
                        sx={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            flexWrap: 'wrap',
                            gap: 1,
                            py: 1,
                            borderTop: 1,
                            borderColor: 'divider',
                        }}
                    >
                        <Typography
                            variant="body2"
                            sx={{
                                overflowWrap: 'anywhere',
                            }}
                        >
                            Unknown {entityLabel}: {id}
                        </Typography>

                        <Button
                            size="small"
                            color="error"
                            startIcon={<DeleteIcon />}
                            aria-label={
                                `Remove rule for ${entityLabel} ${id}`
                            }
                            onClick={() => onRemove(id)}
                        >
                            Remove rule
                        </Button>
                    </Box>
                ))}
            </Stack>
        </Alert>
    );
}