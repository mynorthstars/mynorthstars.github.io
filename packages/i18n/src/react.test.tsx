import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { LanguageProvider, useLanguage } from './react';

afterEach(() => {
  cleanup();
  document.documentElement.lang = 'ar';
  document.documentElement.dir = 'rtl';
});

function Demo() {
  const { locale, dir, t } = useLanguage();
  return (
    <div>
      <p data-testid="locale">{locale}</p>
      <p data-testid="dir">{dir}</p>
      <p data-testid="label">{t('السياحة والسفر')}</p>
    </div>
  );
}

describe('LanguageProvider', () => {
  it('renders the Arabic default and keeps RTL', () => {
    render(
      <LanguageProvider locale="ar">
        <Demo />
      </LanguageProvider>
    );
    expect(screen.getByTestId('locale').textContent).toBe('ar');
    expect(screen.getByTestId('label').textContent).toBe('السياحة والسفر');
    expect(screen.getByTestId('dir').textContent).toBe('rtl');
    expect(document.documentElement.dir).toBe('rtl');
  });

  it('translates and flips direction for the English route', () => {
    render(
      <LanguageProvider locale="en">
        <Demo />
      </LanguageProvider>
    );
    expect(screen.getByTestId('label').textContent).toBe('Travel & tourism');
    expect(screen.getByTestId('dir').textContent).toBe('ltr');
    expect(document.documentElement.dir).toBe('ltr');
    expect(document.documentElement.lang).toBe('en');
  });

  it('supports Malay', () => {
    render(
      <LanguageProvider locale="ms">
        <Demo />
      </LanguageProvider>
    );
    expect(screen.getByTestId('label').textContent).toBe('Pelancongan');
  });
});
