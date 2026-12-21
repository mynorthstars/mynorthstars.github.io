import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';

import { LanguageProvider, useLanguage } from './react';

afterEach(() => {
  cleanup();
  localStorage.clear();
  document.documentElement.lang = 'ar';
  document.documentElement.dir = 'rtl';
});

function Demo() {
  const { locale, t, setLocale } = useLanguage();
  return (
    <div>
      <p data-testid="locale">{locale}</p>
      <p data-testid="label">{t('السياحة والسفر')}</p>
      <button type="button" onClick={() => setLocale('en')}>
        EN
      </button>
    </div>
  );
}

describe('LanguageProvider', () => {
  it('renders the stored locale and translates after switching', async () => {
    const user = userEvent.setup();
    localStorage.setItem('northstar-locale', 'ar');
    render(
      <LanguageProvider>
        <Demo />
      </LanguageProvider>
    );

    expect(await screen.findByText('ar')).toBeTruthy();
    expect(screen.getByTestId('label').textContent).toBe('السياحة والسفر');
    expect(document.documentElement.dir).toBe('rtl');

    await user.click(screen.getByRole('button', { name: 'EN' }));

    expect(screen.getByTestId('locale').textContent).toBe('en');
    expect(screen.getByTestId('label').textContent).toBe('Travel & tourism');
    expect(document.documentElement.dir).toBe('ltr');
    expect(localStorage.getItem('northstar-locale')).toBe('en');
  });

  it('restores the stored language after hydration', async () => {
    localStorage.setItem('northstar-locale', 'ms');
    render(
      <LanguageProvider>
        <Demo />
      </LanguageProvider>
    );

    expect(await screen.findByText('ms')).toBeTruthy();
    expect(screen.getByTestId('label').textContent).toBe('Pelancongan');
  });
});
