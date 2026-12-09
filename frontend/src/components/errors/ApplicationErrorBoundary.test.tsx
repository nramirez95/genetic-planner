// @vitest-environment jsdom

import {
    cleanup,
    render,
    screen,
} from '@testing-library/react';

import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import { ApplicationErrorBoundary } from './ApplicationErrorBoundary.tsx';

function BrokenComponent(): never {
    throw new Error('Sensitive internal rendering error');
}

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

describe('ApplicationErrorBoundary', () => {
    it('renders children when no error occurs', () => {
        render(
            <ApplicationErrorBoundary>
                <div>Normal application content</div>
            </ApplicationErrorBoundary>,
        );

        expect(
            screen.getByText('Normal application content'),
        ).toBeTruthy();
    });

    it('renders a safe fallback after a rendering error', () => {
        vi.spyOn(console, 'error')
            .mockImplementation(() => undefined);

        render(
            <ApplicationErrorBoundary>
                <BrokenComponent />
            </ApplicationErrorBoundary>,
        );

        expect(
            screen.getByRole('heading', {
                name: 'Something went wrong',
            }),
        ).toBeTruthy();

        expect(
            screen.queryByText(
                'Sensitive internal rendering error',
            ),
        ).toBeNull();
    });

    it('provides recovery actions', () => {
        vi.spyOn(console, 'error')
            .mockImplementation(() => undefined);

        render(
            <ApplicationErrorBoundary>
                <BrokenComponent />
            </ApplicationErrorBoundary>,
        );

        expect(
            screen.getByRole('button', {
                name: 'Back to Dashboard',
            }),
        ).toBeTruthy();

        expect(
            screen.getByRole('button', {
                name: 'Reload application',
            }),
        ).toBeTruthy();
    });
});