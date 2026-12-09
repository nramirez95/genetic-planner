import { isAxiosError } from 'axios';

export interface ApiValidationIssue {
    code: string;
    message: string;
    entityType: string | null;
    entityId: string | null;
    field: string | null;
}

export interface ApiFailure {
    status: number | null;
    message: string | null;
    issues: ApiValidationIssue[];
    isTimeout: boolean;
    outcomeUnknown: boolean;
}

function isRecord(
    value: unknown,
): value is Record<string, unknown> {
    return typeof value === 'object' &&
        value !== null &&
        !Array.isArray(value);
}

function nullableString(value: unknown): string | null {
    return typeof value === 'string' ? value : null;
}

function parseIssues(value: unknown): ApiValidationIssue[] {
    if (!Array.isArray(value)) {
        return [];
    }

    return value.flatMap((item: unknown) => {
        if (
            !isRecord(item) ||
            typeof item.code !== 'string' ||
            typeof item.message !== 'string'
        ) {
            return [];
        }

        return [{
            code: item.code,
            message: item.message,
            entityType: nullableString(item.entityType),
            entityId: nullableString(item.entityId),
            field: nullableString(item.field),
        }];
    });
}

export function parseApiError(error: unknown): ApiFailure {
    if (!isAxiosError<unknown>(error)) {
        return {
            status: null,
            message: null,
            issues: [],
            isTimeout: false,
            outcomeUnknown: true,
        };
    }

    const status = error.response?.status ?? null;

    const isTimeout =
        error.code === 'ECONNABORTED' ||
        error.code === 'ETIMEDOUT';

    const data = error.response?.data;

    const outcomeUnknown =
        isTimeout ||
        status === null ||
        status >= 500 ||
        status === 408;

    const supportsFunctionalMessage =
        !outcomeUnknown &&
        (status === 400 ||
            status === 404 ||
            status === 409 ||
            status === 422);

    return {
        status,

        message:
            supportsFunctionalMessage &&
            isRecord(data) &&
            typeof data.message === 'string' &&
            data.message.trim().length > 0
                ? data.message
                : null,

        issues:
            supportsFunctionalMessage &&
            (status === 400 || status === 422) &&
            isRecord(data)
                ? parseIssues(data.errors)
                : [],

        isTimeout,
        outcomeUnknown,
    };
}