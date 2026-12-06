import { describe, expect, it } from 'vitest';

import {
    resolveSelectedReferences,
    findInvalidRuleIds,
    removeReferenceRule,
    updateReferenceRule,
} from './constraintReferences';

const options = [
    { id: 'p1', label: 'Monday morning' },
    { id: 'p2', label: 'Tuesday morning' },
];

describe('resolveSelectedReferences', () => {
    it('resolves existing references', () => {
        expect(
            resolveSelectedReferences(
                ['p1', 'p2'],
                options,
            ),
        ).toEqual(options);
    });

    it('preserves unknown references', () => {
        expect(
            resolveSelectedReferences(
                ['p1', 'p3'],
                options,
            ),
        ).toEqual([
            options[0],
            {
                id: 'p3',
                label: 'Unknown: p3',
                invalid: true,
            },
        ]);
    });

    it('preserves selection order', () => {
        expect(
            resolveSelectedReferences(
                ['p2', 'p1'],
                options,
            ),
        ).toEqual([
            options[1],
            options[0],
        ]);
    });

    it('handles empty selections', () => {
        expect(
            resolveSelectedReferences([], options),
        ).toEqual([]);
    });

    it('preserves references when all options are removed', () => {
        expect(
            resolveSelectedReferences(
                ['p1', 'p2'],
                [],
            ),
        ).toEqual([
            {
                id: 'p1',
                label: 'Unknown: p1',
                invalid: true,
            },
            {
                id: 'p2',
                label: 'Unknown: p2',
                invalid: true,
            },
        ]);
    });

    it('does not modify options or selected IDs', () => {
        const ids = ['p1', 'p3'];
        const originalOptions = structuredClone(options);

        resolveSelectedReferences(ids, options);

        expect(ids).toEqual(['p1', 'p3']);
        expect(options).toEqual(originalOptions);
    });
});

describe('findInvalidRuleIds', () => {
    it('detects a removed teacher', () => {
        expect(
            findInvalidRuleIds(
                {
                    t1: ['p1'],
                    t2: ['p2'],
                },
                ['t1'],
            ),
        ).toEqual(['t2']);
    });

    it('detects a removed student group', () => {
        expect(
            findInvalidRuleIds(
                {
                    g1: ['p1'],
                    g2: [],
                },
                ['g1'],
            ),
        ).toEqual(['g2']);
    });

    it('detects a removed lesson', () => {
        expect(
            findInvalidRuleIds(
                {
                    l1: ['p1'],
                    l2: ['p2'],
                },
                ['l1'],
            ),
        ).toEqual(['l2']);
    });

    it('returns no invalid rules for existing entities', () => {
        expect(
            findInvalidRuleIds(
                {
                    t1: ['p1'],
                    t2: [],
                },
                ['t1', 't2'],
            ),
        ).toEqual([]);
    });

    it('handles an empty mapping', () => {
        expect(
            findInvalidRuleIds({}, ['t1']),
        ).toEqual([]);
    });

    it('detects all rules when no entities remain', () => {
        expect(
            findInvalidRuleIds(
                {
                    t1: ['p1'],
                    t2: [],
                },
                [],
            ),
        ).toEqual(['t1', 't2']);
    });
});

describe('removeReferenceRule', () => {
    it('removes only the requested rule', () => {
        expect(
            removeReferenceRule(
                {
                    t1: ['p1'],
                    t2: ['p2'],
                    g1: [],
                },
                't2',
            ),
        ).toEqual({
            t1: ['p1'],
            g1: [],
        });
    });

    it('handles removal of a nonexistent rule', () => {
        expect(
            removeReferenceRule(
                { t1: ['p1'] },
                't2',
            ),
        ).toEqual({
            t1: ['p1'],
        });
    });

    it('does not modify the original mapping', () => {
        const mapping = {
            t1: ['p1'],
            t2: ['p2'],
        };

        removeReferenceRule(mapping, 't2');

        expect(mapping).toEqual({
            t1: ['p1'],
            t2: ['p2'],
        });
    });

    it('allows removal of the final rule', () => {
        expect(
            removeReferenceRule(
                { t1: [] },
                't1',
            ),
        ).toEqual({});
    });
});

describe('updateReferenceRule', () => {
    it('preserves valid periods after removing an invalid one', () => {
        expect(
            updateReferenceRule(
                {
                    t1: ['p1', 'p3'],
                    t2: ['p2'],
                },
                't1',
                ['p1'],
                true,
            ),
        ).toEqual({
            t1: ['p1'],
            t2: ['p2'],
        });
    });

    it('preserves empty availability rules', () => {
        expect(
            updateReferenceRule(
                { t1: ['p3'] },
                't1',
                [],
                true,
            ),
        ).toEqual({
            t1: [],
        });
    });

    it('removes empty preference rules', () => {
        expect(
            updateReferenceRule(
                { l1: ['p3'] },
                'l1',
                [],
                false,
            ),
        ).toEqual({});
    });

    it('preserves other preference rules', () => {
        expect(
            updateReferenceRule(
                {
                    l1: ['p3'],
                    l2: ['p2'],
                },
                'l1',
                [],
                false,
            ),
        ).toEqual({
            l2: ['p2'],
        });
    });

    it('creates new rules', () => {
        expect(
            updateReferenceRule(
                {},
                't1',
                ['p1'],
                true,
            ),
        ).toEqual({
            t1: ['p1'],
        });
    });

    it('does not modify the original mapping', () => {
        const mapping = {
            t1: ['p1', 'p3'],
        };

        updateReferenceRule(
            mapping,
            't1',
            ['p1'],
            true,
        );

        expect(mapping).toEqual({
            t1: ['p1', 'p3'],
        });
    });

    it('copies the updated selection', () => {
        const selected = ['p1'];

        const result = updateReferenceRule(
            {},
            't1',
            selected,
            true,
        );

        selected.push('p2');

        expect(result).toEqual({
            t1: ['p1'],
        });
    });
});