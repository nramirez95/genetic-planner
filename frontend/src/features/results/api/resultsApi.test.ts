import {
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import { apiClient } from '../../../api/client';
import { resultsApi } from './resultsApi';

import {
    createResultFixture,
} from '../../../test/fixtures/optimizationResultFixture';
import {REQUEST_TIMEOUTS} from "../../../api/requestTimeouts.ts";

vi.mock('../../../api/client', () => ({
    apiClient: {
        get: vi.fn(),
    },
}));

const mockedGet = vi.mocked(apiClient.get);

beforeEach(() => {
    vi.resetAllMocks();
});

describe('Optimization results API', () => {
    it('requests the persisted planning result', async () => {
        mockedGet.mockResolvedValue({
            data: createResultFixture(),
        });

        await resultsApi.getByPlanningId('planning-1');

        expect(mockedGet).toHaveBeenCalledWith(
            '/api/plannings/planning-1/result',
            {
                timeout: REQUEST_TIMEOUTS.RESULT,
            },
        );
    });

    it('encodes the planning identifier', async () => {
        mockedGet.mockResolvedValue({
            data: createResultFixture(),
        });

        await resultsApi.getByPlanningId('planning/1');

        expect(mockedGet).toHaveBeenCalledWith(
            '/api/plannings/planning%2F1/result',
            {
                timeout: REQUEST_TIMEOUTS.RESULT,
            },
        );
    });

    it('returns the enriched optimization result', async () => {
        const response = createResultFixture();

        mockedGet.mockResolvedValue({
            data: response,
        });

        await expect(
            resultsApi.getByPlanningId('planning-1'),
        ).resolves.toEqual(response);
    });

    it('returns non-feasible results', async () => {
        const response = createResultFixture({
            feasible: false,
            hardPenalty: 1000,
            fitness: 1000,
        });

        mockedGet.mockResolvedValue({
            data: response,
        });

        await expect(
            resultsApi.getByPlanningId('planning-1'),
        ).resolves.toEqual(response);
    });

    it('propagates a missing result error', async () => {
        const error = {
            response: {
                status: 404,
            },
        };

        mockedGet.mockRejectedValue(error);

        await expect(
            resultsApi.getByPlanningId('planning-1'),
        ).rejects.toBe(error);
    });

    it('propagates network errors', async () => {
        mockedGet.mockRejectedValue(
            new Error('Network Error'),
        );

        await expect(
            resultsApi.getByPlanningId('planning-1'),
        ).rejects.toThrow('Network Error');
    });
});