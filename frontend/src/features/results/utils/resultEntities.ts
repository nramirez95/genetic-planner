import type {
    ResultAssignmentResponse,
} from '../types/optimizationResult';

export type ResultEntityType =
    | 'activity'
    | 'resource'
    | 'location'
    | 'timeSlot';

export interface ResultEntityReference {
    id: string;
    name: string;
    type: ResultEntityType;
}

export type ResultEntityIndex = ReadonlyMap<
    string,
    readonly ResultEntityReference[]
>;

export function createResultEntityIndex(
    assignments: readonly ResultAssignmentResponse[],
): ResultEntityIndex {
    const index = new Map<
        string,
        ResultEntityReference[]
    >();

    function register(
        entity: ResultEntityReference,
    ): void {
        const existing = index.get(entity.id) ?? [];

        const alreadyRegistered = existing.some(
            (item) =>
                item.type === entity.type &&
                item.name === entity.name,
        );

        if (!alreadyRegistered) {
            index.set(
                entity.id,
                [...existing, entity],
            );
        }
    }

    assignments.forEach((assignment) => {
        register({
            id: assignment.activity.id,
            name: assignment.activity.name,
            type: 'activity',
        });

        register({
            id: assignment.timeSlot.id,
            name: assignment.timeSlot.label
                ?? `${assignment.timeSlot.start} – ${assignment.timeSlot.end}`,
            type: 'timeSlot',
        });

        assignment.resources.forEach((resource) => {
            register({
                id: resource.id,
                name: resource.name,
                type: 'resource',
            });
        });

        if (assignment.location) {
            register({
                id: assignment.location.id,
                name: assignment.location.name,
                type: 'location',
            });
        }
    });

    return index;
}

export function resolveResultEntity(
    id: string,
    index: ResultEntityIndex,
): ResultEntityReference | undefined {
    const candidates = index.get(id);

    return candidates?.length === 1
        ? candidates[0]
        : undefined;
}

export function formatViolationMessage(
    message: string,
    relatedEntityIds: readonly string[],
    index: ResultEntityIndex,
): string {
    const relatedIds = new Set(relatedEntityIds);

    return message.replace(
        /'([^']+)'/g,
        (original, id: string) => {
            if (!relatedIds.has(id)) {
                return original;
            }

            const entity = resolveResultEntity(
                id,
                index,
            );

            return entity
                ? `'${entity.name}'`
                : original;
        },
    );
}