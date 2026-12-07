import {
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import { apiClient } from '../../../api/client';
import { generationApi } from './generationApi';

import {
    createGenerationFixture,
} from '../../../test/fixtures/optimizationResultFixture';
import {REQUEST_TIMEOUTS} from "../../../api/requestTimeouts.ts";

vi.mock('../../../api/client', () => ({
    apiClient: {
        post: vi.fn(),
        get: vi.fn(),
    },
}));

const mockedPost = vi.mocked(apiClient.post);
const mockedGet = vi.mocked(apiClient.get);

beforeEach(() => {
    vi.resetAllMocks();
});

describe('Schedule generation API', () => {
    it('sends a POST request to the generation endpoint', async () => {
        mockedPost.mockResolvedValue({
            data: createGenerationFixture(),
            status: 200,
        });

        await generationApi.generate('planning-1');

        expect(mockedPost).toHaveBeenCalledTimes(1);

        expect(mockedPost).toHaveBeenCalledWith(
            '/api/plannings/planning-1/generate',
            undefined,
            {
                timeout: REQUEST_TIMEOUTS.GENERATION,
            },
        );
    });

    it('encodes the planning identifier', async () => {
        mockedPost.mockResolvedValue({
            data: createGenerationFixture(),
        });

        await generationApi.generate('planning/1');

        expect(mockedPost).toHaveBeenCalledWith(
            '/api/plannings/planning%2F1/generate',
            undefined,
            {
                timeout: REQUEST_TIMEOUTS.GENERATION,
            },
        );
    });

    it('returns a feasible generation result', async () => {
        const response = createGenerationFixture();

        mockedPost.mockResolvedValue({
            data: response,
        });

        await expect(
            generationApi.generate('planning-1'),
        ).resolves.toEqual(response);
    });

    it('returns a non-feasible result without throwing', async () => {
        const response = createGenerationFixture({
            feasible: false,
            fitness: 1000,
            hardPenalty: 1000,
        });

        mockedPost.mockResolvedValue({
            data: response,
        });

        await expect(
            generationApi.generate('planning-1'),
        ).resolves.toEqual(response);
    });

    it('propagates backend errors', async () => {
        const error = {
            response: {
                status: 400,
                data: {
                    message: 'Invalid planning problem',
                },
            },
        };

        mockedPost.mockRejectedValue(error);

        await expect(
            generationApi.generate('planning-1'),
        ).rejects.toBe(error);
    });

    it('propagates network errors', async () => {
        mockedPost.mockRejectedValue(
            new Error('Network Error'),
        );

        await expect(
            generationApi.generate('planning-1'),
        ).rejects.toThrow('Network Error');
    });
});

describe('initial generation', () => {
    it('requests initial generation', async () => {
        mockedPost.mockResolvedValueOnce({
            status: 204,
        });

        await generationApi.generateInitial('planning-1');

        expect(mockedPost).toHaveBeenCalledWith(
            '/api/plannings/planning-1/generate-initial',
            undefined,
            {
                timeout: REQUEST_TIMEOUTS.GENERATION,
            },
        );
    });

    it('encodes the planning identifier', async () => {
        mockedPost.mockResolvedValueOnce({
            status: 204,
        });

        await generationApi.generateInitial('planning/1');

        expect(mockedPost).toHaveBeenCalledWith(
            '/api/plannings/planning%2F1/generate-initial',
            undefined,
            {
                timeout: REQUEST_TIMEOUTS.GENERATION,
            },
        );
    });

    it('propagates generation conflicts', async () => {
        const error = new Error('Conflict');

        mockedPost.mockRejectedValueOnce(error);

        await expect(
            generationApi.generateInitial('planning-1'),
        ).rejects.toBe(error);
    });
});

describe('generation status', () => {
    it.each([
        'NOT_STARTED',
        'RUNNING',
        'BUSY',
        'COMPLETED',
        'NOT_FOUND',
    ] as const)(
        'returns generation status %s',
        async (status) => {
            const data = {
                planningId: 'planning-1',
                status,
            };

            mockedGet.mockResolvedValueOnce({ data });

            await expect(
                generationApi.getStatus('planning-1'),
            ).resolves.toEqual(data);

            expect(mockedGet).toHaveBeenCalledWith(
                '/api/plannings/planning-1/generation-status',
                {
                    timeout: REQUEST_TIMEOUTS.GENERATION_STATUS,
                },
            );
        },
    );

    it('encodes identifiers in status requests', async () => {
        mockedGet.mockResolvedValueOnce({
            data: {
                planningId: 'planning/1',
                status: 'NOT_STARTED',
            },
        });

        await generationApi.getStatus('planning/1');

        expect(mockedGet).toHaveBeenCalledWith(
            '/api/plannings/planning%2F1/generation-status',
            {
                timeout: REQUEST_TIMEOUTS.GENERATION_STATUS,
            },
        );
    });

    it('propagates status request failures', async () => {
        const error = new Error('Network error');

        mockedGet.mockRejectedValueOnce(error);

        await expect(
            generationApi.getStatus('planning-1'),
        ).rejects.toBe(error);
    });
});