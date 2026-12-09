import {
    describe,
    expect,
    it,
} from 'vitest';

import {
    createResultFixture,
} from '../../../test/fixtures/optimizationResultFixture';

import {
    createResultEntityIndex,
    formatViolationMessage,
    resolveResultEntity,
} from './resultEntities';

describe('Result entity resolution', () => {
    const assignment =
        createResultFixture().assignments[0];

    it('resolves activity names', () => {
        const index = createResultEntityIndex([
            assignment,
        ]);

        expect(
            resolveResultEntity(
                assignment.activity.id,
                index,
            )?.name,
        ).toBe(assignment.activity.name);
    });

    it('resolves resource names', () => {
        const resource = assignment.resources[0];

        const index = createResultEntityIndex([
            assignment,
        ]);

        expect(
            resolveResultEntity(resource.id, index)?.name,
        ).toBe(resource.name);
    });

    it('resolves location names', () => {
        const location = assignment.location!;

        const index = createResultEntityIndex([
            assignment,
        ]);

        expect(
            resolveResultEntity(location.id, index)?.name,
        ).toBe(location.name);
    });

    it('does not duplicate repeated entities', () => {
        const index = createResultEntityIndex([
            assignment,
            assignment,
        ]);

        expect(
            index.get(assignment.activity.id),
        ).toHaveLength(1);
    });

    it('preserves unknown entity identifiers', () => {
        const index = createResultEntityIndex([]);

        expect(
            formatViolationMessage(
                "Activity 'unknown' is invalid.",
                ['unknown'],
                index,
            ),
        ).toBe("Activity 'unknown' is invalid.");
    });

    it('replaces known related identifiers with names', () => {
        const index = createResultEntityIndex([
            assignment,
        ]);

        expect(
            formatViolationMessage(
                `Activity '${assignment.activity.id}' is invalid.`,
                [assignment.activity.id],
                index,
            ),
        ).toBe(
            `Activity '${assignment.activity.name}' is invalid.`,
        );
    });

    it('does not replace unrelated identifiers', () => {
        const index = createResultEntityIndex([
            assignment,
        ]);

        const message =
            `Activity '${assignment.activity.id}' is invalid.`;

        expect(
            formatViolationMessage(message, [], index),
        ).toBe(message);
    });

    it('preserves ambiguous identifiers', () => {
        const index = createResultEntityIndex([
            {
                ...assignment,
                resources: [
                    {
                        id: assignment.activity.id,
                        name: 'Another entity',
                        typeId: 'TEACHER',
                    },
                ],
            },
        ]);

        expect(
            resolveResultEntity(
                assignment.activity.id,
                index,
            ),
        ).toBeUndefined();
    });
});