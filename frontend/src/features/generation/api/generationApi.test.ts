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

vi.mock('../../../api/client', () => ({
    apiClient: {
        post: vi.fn(),
    },
}));

const mockedPost = vi.mocked(apiClient.post);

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
        );
    });

    it('encodes the planning identifier', async () => {
        mockedPost.mockResolvedValue({
            data: createGenerationFixture(),
        });

        await generationApi.generate('planning/1');

        expect(mockedPost).toHaveBeenCalledWith(
            '/api/plannings/planning%2F1/generate',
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