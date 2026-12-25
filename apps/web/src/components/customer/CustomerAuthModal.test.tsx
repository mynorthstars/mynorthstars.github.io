import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { LanguageProvider } from '@northstars/i18n/react';

import { CustomerAuthModal } from './CustomerAuthModal';

afterEach(cleanup);

function renderModal(locale: 'en' | 'ar' = 'en') {
  return render(
    <LanguageProvider locale={locale}>
      <CustomerAuthModal locale={locale} open onClose={vi.fn()} onAuthenticated={vi.fn()} />
    </LanguageProvider>
  );
}

describe('CustomerAuthModal', () => {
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

  it('offers password recovery with the recovery code', async () => {
    const user = userEvent.setup();
    renderModal('en');

    await user.click(screen.getByRole('button', { name: 'Forgot your password?' }));
    expect(screen.getByLabelText('Recovery code')).toBeInTheDocument();
    expect(screen.getByLabelText('New password')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reset password' })).toBeInTheDocument();
  });
});
