import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { LanguageProvider } from '@northstars/i18n/react';

import { CustomerAuthModal } from './CustomerAuthModal';

const originalFetch = globalThis.fetch;
let fetchMock: ReturnType<typeof vi.fn>;

afterEach(() => {
  globalThis.fetch = originalFetch;
  cleanup();
});

function renderModal(locale: 'en' | 'ar' = 'en') {
  return render(
    <LanguageProvider locale={locale}>
      <CustomerAuthModal locale={locale} open onClose={vi.fn()} onAuthenticated={vi.fn()} />
    </LanguageProvider>
  );
}

function mockAuthFetch() {
  fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method;
    if (url.endsWith('/api/auth/forgot-password') && method === 'POST') {
      return new Response(
        JSON.stringify({ ok: true, message: 'If that account exists, a reset code was sent.' }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    }
    if (url.endsWith('/api/auth/reset-password') && method === 'POST') {
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      });
    }
    return new Response(JSON.stringify({ error: 'not_handled' }), {
      status: 400,
      headers: { 'content-type': 'application/json' }
    });
  });
  globalThis.fetch = fetchMock as unknown as typeof globalThis.fetch;
}

describe('CustomerAuthModal', () => {
  beforeEach(mockAuthFetch);

  it('shows a working create-account link instead of an object string', async () => {
    const user = userEvent.setup();
    renderModal('en');

    expect(screen.getByText("Don't have an account?")).toBeInTheDocument();
    expect(screen.queryByText(/object Object/)).toBeNull();

    const create = screen.getByRole('button', { name: 'Create new account' });
    await user.click(create);
    expect(screen.getByRole('heading', { name: 'Create new account' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeInTheDocument();
  });

  it('offers a two-step forgot-password flow via OTP', async () => {
    const user = userEvent.setup();
    renderModal('en');

    await user.click(screen.getByRole('button', { name: 'Forgot your password?' }));

    // Step 1: enter email and request the reset code.
    const emailInput = screen.getByLabelText('Email address');
    expect(emailInput).toBeInTheDocument();
    fireEvent.change(emailInput, { target: { value: 'amal@example.com' } });

    await user.click(screen.getByRole('button', { name: 'Send reset code' }));

    // Step 2: enter the 6-digit code and new password.
    expect(screen.getByLabelText('Verification code')).toBeInTheDocument();
    expect(screen.getByLabelText('New password')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reset password' })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Verification code'), {
      target: { value: '123456' }
    });
    fireEvent.change(screen.getByLabelText('New password'), {
      target: { value: 'NewPass1234' }
    });

    await user.click(screen.getByRole('button', { name: 'Reset password' }));

    // Success: links back to login.
    expect(screen.getByText('Password reset. You can now sign in.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Back to sign in' })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalled();
  });
});
