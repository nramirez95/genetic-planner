export interface ReferenceOption {
    id: string;
    label: string;
    invalid?: boolean;
}

export function resolveSelectedReferences(
    selectedIds: readonly string[],
    options: readonly ReferenceOption[],
): ReferenceOption[] {
    const optionsById = new Map(
        options.map((option) => [option.id, option]),
    );

    return selectedIds.map(
        (id) =>
            optionsById.get(id) ?? {
                id,
                label: `Unknown: ${id}`,
                invalid: true,
            },
    );
}

export function findInvalidRuleIds(
    mapping: Record<string, string[]>,
    validIds: readonly string[],
): string[] {
    const validIdSet = new Set(validIds);

    return Object.keys(mapping).filter(
        (id) => !validIdSet.has(id),
    );
}

export function removeReferenceRule(
    mapping: Record<string, string[]>,
    id: string,
): Record<string, string[]> {
    const next = { ...mapping };

    delete next[id];

    return next;
}

export function updateReferenceRule(
    mapping: Record<string, string[]>,
    id: string,
    selectedIds: string[],
    preserveEmptyRule: boolean,
): Record<string, string[]> {
    if (
        selectedIds.length === 0 &&
        !preserveEmptyRule
    ) {
        return removeReferenceRule(mapping, id);
    }

    return {
        ...mapping,
        [id]: [...selectedIds],
    };
}