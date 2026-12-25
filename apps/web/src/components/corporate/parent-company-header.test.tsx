import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { LanguageProvider } from '@northstars/i18n/react';

import { ParentCompanyHeader } from './parent-company-header';

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({ push: vi.fn() })
}));

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: React.ReactNode;
  } & React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={href} {...props}>
      {children}
    </a>
  )
}));

afterEach(cleanup);

describe('ParentCompanyHeader', () => {
  it('shows the parent identity above the business level with no subsidiary CTA', () => {
    render(
      <LanguageProvider locale="ar">
        <ParentCompanyHeader />
      </LanguageProvider>
    );

    expect(screen.getByText('NorthStars by Alyafie Group')).toBeInTheDocument();
    expect(screen.getByText('TRAVEL · MEDICAL · ECOMMERCE · VENTURES')).toBeInTheDocument();
    // the group logo + name link back to the home page
    expect(screen.getByText('NorthStars by Alyafie Group').closest('a')).toHaveAttribute('href', '/');
    // no booking/shop CTA at the parent level
    expect(screen.queryByText(/احجز|تسوّق|ابدأ شراكتك/)).toBeNull();
  });

  it('offers customer login next to the admin/staff login', async () => {
    render(
      <LanguageProvider locale="ar">
        <ParentCompanyHeader />
      </LanguageProvider>
    );

    expect(await screen.findByRole('button', { name: 'دخول العملاء' })).toBeInTheDocument();
    const adminLink = screen.getByTitle('دخول الإدارة والموظفين');
    expect(adminLink).toHaveAttribute('href', '/admin/login/');
    expect(adminLink).toHaveAttribute('target', '_blank');
  });
});
