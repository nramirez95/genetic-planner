
import { describe, expect, it } from 'vitest';

import {
    CONSTRAINT_DEFINITIONS,
    createDefaultConstraints,
} from './constraintDefinitions';

describe('Constraint definitions', () => {
    it('defines all seven supported constraints', () => {
        expect(CONSTRAINT_DEFINITIONS).toHaveLength(7);
    });

    it('defines four hard constraints', () => {
        const hardConstraints = CONSTRAINT_DEFINITIONS.filter(
            (definition) => definition.type === 'HARD',
        );

        expect(hardConstraints).toHaveLength(4);
    });

    it('defines three soft constraints', () => {
        const softConstraints = CONSTRAINT_DEFINITIONS.filter(
            (definition) => definition.type === 'SOFT',
        );

        expect(softConstraints).toHaveLength(3);
    });

    it('creates three default constraints', () => {
        const constraints = createDefaultConstraints();

        expect(constraints).toHaveLength(3);
    });

    it('enables the expected academic constraints by default', () => {
        const constraints = createDefaultConstraints();

        expect(constraints.map((constraint) => constraint.key))
            .toEqual([
                'NO_OVERLAP',
                'REQUIRED_RESOURCE',
                'LOCATION_CAPACITY',
            ]);
    });

    it('assigns a weight of 1000 to default constraints', () => {
        const constraints = createDefaultConstraints();

        for (const constraint of constraints) {
            expect(constraint.weight).toBe(1000);
        }
    });
});
