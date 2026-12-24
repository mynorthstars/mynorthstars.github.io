import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { LanguageProvider } from '@northstars/i18n/react';

import { BusinessTabs } from './business-tabs';

const route = vi.hoisted(() => ({ pathname: '/' }));

vi.mock('next/navigation', () => ({ usePathname: () => route.pathname }));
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

function renderTabs() {
  return render(
    <LanguageProvider locale="ar">
      <BusinessTabs />
    </LanguageProvider>
  );
}

afterEach(cleanup);

describe('BusinessTabs', () => {
  it('marks NorthStar Travel as active by default', () => {
    route.pathname = '/';
    renderTabs();
    expect(screen.getByRole('link', { name: /NorthStar Travel/ })).toHaveAttribute(
      'aria-current',
      'page'
    );
    expect(screen.getByRole('link', { name: /NorthStar eCommerce/ })).not.toHaveAttribute(
      'aria-current'
    );
    expect(screen.getByRole('link', { name: /NorthStar Ventures/ })).not.toHaveAttribute(
      'aria-current'
    );
    expect(screen.getByRole('link', { name: /Al-Gharamah Medical Tourism/ })).not.toHaveAttribute(
      'aria-current'
    );
  });

  it('follows the route for eCommerce, Medical Tourism and Ventures', () => {
    route.pathname = '/medical/';
    const { unmount: unmountMedical } = renderTabs();
    expect(screen.getByRole('link', { name: /Al-Gharamah Medical Tourism/ })).toHaveAttribute(
      'aria-current',
      'page'
    );
    unmountMedical();

    route.pathname = '/ecommerce/';
    const { unmount } = renderTabs();
    expect(screen.getByRole('link', { name: /NorthStar eCommerce/ })).toHaveAttribute(
      'aria-current',
      'page'
    );
    unmount();

    route.pathname = '/ventures/';
    renderTabs();
    expect(screen.getByRole('link', { name: /NorthStar Ventures/ })).toHaveAttribute(
      'aria-current',
      'page'
    );
  });

  it('has no active business on the group page', () => {
    route.pathname = '/group/';
    renderTabs();
    const active = screen.getAllByRole('link').filter((link) => link.getAttribute('aria-current'));
    expect(active).toHaveLength(0);
  });
});
