import { useState, type ReactNode } from 'react';

import {
    Box,
    Button,
    Collapse,
    Divider,
    Paper,
    Typography,
} from '@mui/material';

import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import ExpandMoreOutlinedIcon from '@mui/icons-material/ExpandMoreOutlined';
import ExpandLessOutlinedIcon from '@mui/icons-material/ExpandLessOutlined';

interface ReviewSectionProps {
    title: string;
    icon: ReactNode;
    summary: ReactNode;
    details?: ReactNode;
    onEdit: () => void;
}

export default function ReviewSection({
                                          title,
                                          icon,
                                          summary,
                                          details,
                                          onEdit,
                                      }: ReviewSectionProps) {
    const [expanded, setExpanded] = useState(false);

    return (
        <Paper
            component="section"
            variant="outlined"
            sx={{
                p: 2.5,
                borderRadius: '12px',
                minWidth: 0,
                overflowWrap: 'anywhere',
            }}
        >
            <Box
                sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                    mb: 2,
                }}
            >
                <Box
                    sx={{
                        display: 'flex',
                        color: 'info.main',
                    }}
                >
                    {icon}
                </Box>

                <Typography
                    variant="h6"
                    component="h3"
                    sx={{ flex: 1 }}
                >
                    {title}
                </Typography>

                <Button
                    size="small"
                    startIcon={<EditOutlinedIcon />}
                    aria-label={`Edit ${title}`}
                    onClick={onEdit}
                >
                    Edit
                </Button>
            </Box>

            {summary}

            {details !== undefined && (
                <>
                    <Divider sx={{ my: 2 }} />

                    <Button
                        size="small"
                        aria-expanded={expanded}
                        aria-label={
                            `${expanded ? 'Hide' : 'View'} ${title} details`
                        }
                        endIcon={
                            expanded
                                ? <ExpandLessOutlinedIcon />
                                : <ExpandMoreOutlinedIcon />
                        }
                        onClick={() => setExpanded(
                            (current) => !current,
                        )}
                    >
                        {expanded
                            ? 'Hide details'
                            : 'View details'}
                    </Button>

                    <Collapse in={expanded}>
                        <Box sx={{ pt: 2 }}>
                            {details}
                        </Box>
                    </Collapse>
                </>
            )}
        </Paper>
    );
}