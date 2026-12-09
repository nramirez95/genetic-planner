
import {
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import { apiClient } from '../../../api/client';
import { planningsApi } from './planningsApi';

import {
    toAcademicPlanningRequest,
} from '../mappers/academicPlanningMapper';

import {
    createAcademicWizardFixture,
} from '../../../test/fixtures/academicWizardFixture';

import type { PlanningSummary } from '../types/planning';
import {REQUEST_TIMEOUTS} from "../../../api/requestTimeouts.ts";

vi.mock('../../../api/client', () => ({
    apiClient: {
        get: vi.fn(),
        post: vi.fn(),
        put: vi.fn(),
        delete: vi.fn(),
    },
}));

const mockedPost = vi.mocked(apiClient.post);
const mockedPut = vi.mocked(apiClient.put);

beforeEach(() => {
    vi.resetAllMocks();
});

function createPlanningResponse(): PlanningSummary {
    return {
        id: 'planning-1',
        name: 'Academic test planning',
        templateType: 'ACADEMIC',
        hasResult: false,
        horizonStart: '2026-12-07T08:00',
        horizonEnd: '2026-12-11T18:00',
        resources: [
            { id: 'teacher-1' },
            { id: 'teacher-2' },
            { id: 'group-1' },
        ],
        activities: [
            { id: 'lesson-1' },
            { id: 'lesson-2' },
        ],
        timeSlots: [
            { id: 'period-1' },
            { id: 'period-2' },
        ],
        constraints: [
            { id: 'academic-no-overlap' },
            { id: 'academic-required-resource' },
            { id: 'academic-location-capacity' },
        ],
    };
}


describe('Academic planning API', () => {
    it('sends a POST request to the academic template endpoint', async () => {
        const values = createAcademicWizardFixture();
        const request = toAcademicPlanningRequest(values);

        mockedPost.mockResolvedValue({
            data: createPlanningResponse(),
            status: 201,
        });

        await planningsApi.createAcademic(request);

        expect(mockedPost).toHaveBeenCalledTimes(1);

        expect(mockedPost).toHaveBeenCalledWith(
            '/api/plannings/from-template/academic',
            request,
            {
                timeout: REQUEST_TIMEOUTS.PLANNING_WRITE,
            },
        );
    });

    it('returns the created planning response', async () => {
        const request = toAcademicPlanningRequest(
            createAcademicWizardFixture(),
        );

        const response = createPlanningResponse();

        mockedPost.mockResolvedValue({
            data: response,
            status: 201,
        });

        const result = await planningsApi.createAcademic(request);

        expect(result).toEqual(response);
    });

    it('sends default academic constraints', async () => {
        const request = toAcademicPlanningRequest(
            createAcademicWizardFixture(),
        );

        mockedPost.mockResolvedValue({
            data: createPlanningResponse(),
            status: 201,
        });

        await planningsApi.createAcademic(request);

        expect(mockedPost).toHaveBeenCalledWith(
            '/api/plannings/from-template/academic',
            expect.objectContaining({
                constraints: [
                    expect.objectContaining({
                        key: 'NO_OVERLAP',
                        weight: 1000,
                    }),
                    expect.objectContaining({
                        key: 'REQUIRED_RESOURCE',
                        weight: 1000,
                    }),
                    expect.objectContaining({
                        key: 'LOCATION_CAPACITY',
                        weight: 1000,
                    }),
                ],
            }),
            {
                timeout: REQUEST_TIMEOUTS.PLANNING_WRITE,
            },
        );
    });

    it('sends an explicit empty constraint array', async () => {
        const request = toAcademicPlanningRequest(
            createAcademicWizardFixture({
                constraints: [],
            }),
        );

        mockedPost.mockResolvedValue({
            data: {
                ...createPlanningResponse(),
                constraints: [],
            },
            status: 201,
        });

        await planningsApi.createAcademic(request);

        expect(mockedPost).toHaveBeenCalledWith(
            '/api/plannings/from-template/academic',
            expect.objectContaining({
                constraints: [],
            }),
            {
                timeout: REQUEST_TIMEOUTS.PLANNING_WRITE,
            },
        );
    });

    it('sends custom constraint parameters', async () => {
        const request = toAcademicPlanningRequest(
            createAcademicWizardFixture({
                constraints: [
                    {
                        id: 'custom-availability',
                        name: 'Resource availability',
                        key: 'AVAILABILITY',
                        weight: 1500,
                        availableTimeSlotIdsByResourceId: {
                            'teacher-1': ['period-1'],
                        },
                    },
                    {
                        id: 'custom-balanced-workload',
                        name: 'Balanced teacher workload',
                        key: 'BALANCED_WORKLOAD',
                        weight: 20,
                        resourceIds: [
                            'teacher-1',
                            'teacher-2',
                        ],
                        allowedDifference: 0,
                    },
                ],
            }),
        );

        mockedPost.mockResolvedValue({
            data: {
                ...createPlanningResponse(),
                constraints: [
                    { id: 'custom-availability' },
                    { id: 'custom-balanced-workload' },
                ],
            },
            status: 201,
        });

        await planningsApi.createAcademic(request);

        expect(mockedPost).toHaveBeenCalledWith(
            '/api/plannings/from-template/academic',
            expect.objectContaining({
                constraints: request.constraints,
            }),
            {
                timeout: REQUEST_TIMEOUTS.PLANNING_WRITE,
            },
        );
    });

    it('propagates backend validation errors', async () => {
        const request = toAcademicPlanningRequest(
            createAcademicWizardFixture(),
        );

        const error = {
            response: {
                status: 400,
                data: {
                    message: 'Invalid planning configuration',
                },
            },
        };

        mockedPost.mockRejectedValue(error);

        await expect(
            planningsApi.createAcademic(request),
        ).rejects.toBe(error);
    });

    it('propagates network errors', async () => {
        const request = toAcademicPlanningRequest(
            createAcademicWizardFixture(),
        );

        const error = new Error('Network Error');

        mockedPost.mockRejectedValue(error);

        await expect(
            planningsApi.createAcademic(request),
        ).rejects.toThrow('Network Error');
    });
});

describe('Academic planning update API', () => {
    it('updates an existing academic planning', async () => {
        const request = toAcademicPlanningRequest(
            createAcademicWizardFixture(),
        );

        mockedPut.mockResolvedValue({
            data: createPlanningResponse(),
            status: 200,
        });

        await planningsApi.updateAcademic(request);

        expect(mockedPut).toHaveBeenCalledTimes(1);

        expect(mockedPut).toHaveBeenCalledWith(
            '/api/plannings/from-template/academic/planning-1',
            request,
            {
                timeout: REQUEST_TIMEOUTS.PLANNING_WRITE,
            },
        );
    });

    it('returns the updated planning', async () => {
        const request = toAcademicPlanningRequest(
            createAcademicWizardFixture(),
        );

        const response = {
            ...createPlanningResponse(),
            name: 'Updated academic planning',
        };

        mockedPut.mockResolvedValue({
            data: response,
        });

        await expect(
            planningsApi.updateAcademic(request),
        ).resolves.toEqual(response);
    });

    it('preserves the original planning identifier', async () => {
        const request = toAcademicPlanningRequest(
            createAcademicWizardFixture({
                name: 'Modified planning',
            }),
        );

        mockedPut.mockResolvedValue({
            data: createPlanningResponse(),
        });

        await planningsApi.updateAcademic(request);

        expect(mockedPut).toHaveBeenCalledWith(
            expect.stringContaining('/planning-1'),
            expect.objectContaining({
                id: 'planning-1',
                name: 'Modified planning',
            }),
            {
                timeout: REQUEST_TIMEOUTS.PLANNING_WRITE,
            },
        );
    });

    it('propagates a missing planning error', async () => {
        const request = toAcademicPlanningRequest(
            createAcademicWizardFixture(),
        );

        const error = {
            response: {
                status: 404,
            },
        };

        mockedPut.mockRejectedValue(error);

        await expect(
            planningsApi.updateAcademic(request),
        ).rejects.toBe(error);
    });

    it('propagates network errors', async () => {
        const request = toAcademicPlanningRequest(
            createAcademicWizardFixture(),
        );

        mockedPut.mockRejectedValue(
            new Error('Network Error'),
        );

        await expect(
            planningsApi.updateAcademic(request),
        ).rejects.toThrow('Network Error');
    });
});
