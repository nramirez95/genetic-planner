import {
    describe,
    expect,
    it,
} from 'vitest';

import { apiClient } from './client';
import { REQUEST_TIMEOUTS } from './requestTimeouts';

describe('API client configuration', () => {
    it('uses the application API base URL', () => {
        expect(apiClient.defaults.baseURL).toBe('/');
    });

    it('defines a default request timeout', () => {
        expect(apiClient.defaults.timeout).toBe(
            REQUEST_TIMEOUTS.DEFAULT,
        );
    });

    it('allows more time for schedule generation', () => {
        expect(REQUEST_TIMEOUTS.GENERATION)
            .toBeGreaterThan(
                REQUEST_TIMEOUTS.PLANNING_WRITE,
            );
    });

    it('defines finite positive request timeouts', () => {
        for (
            const timeout of Object.values(REQUEST_TIMEOUTS)
            ) {
            expect(Number.isFinite(timeout)).toBe(true);
            expect(timeout).toBeGreaterThan(0);
        }
    });
});