import { cleanup, render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { afterEach, describe, expect, it } from 'vitest';

import { BUSINESSES, GROUP } from '@northstars/branding';

import { BrandMark, Button, ButtonLink } from './index';

afterEach(cleanup);

async function expectAccessible(container: HTMLElement) {
  const results = await axe.run(container, {
    rules: {
      // Isolated components are not full pages – no landmark required
      region: { enabled: false },
      // jsdom has no layout, so contrast cannot be measured
      'color-contrast': { enabled: false }
    }
  });
  expect(results.violations).toEqual([]);
}

describe('BrandMark', () => {
  it('renders the parent identity with its tagline', async () => {
    const { container } = render(<BrandMark brand={GROUP} showTagline tone="onDark" />);
    expect(screen.getByText('NorthStars by Alyafie Group')).toBeInTheDocument();
    expect(screen.getByText(GROUP.tagline)).toBeInTheDocument();
    await expectAccessible(container);
  });

  it('can show a business descriptor instead', () => {
    render(<BrandMark brand={BUSINESSES.ecommerce} showDescriptor tone="onLight" />);
    expect(screen.getByText('NorthStar eCommerce')).toBeInTheDocument();
    expect(screen.getByText('المتجر الإلكتروني')).toBeInTheDocument();
  });
});

describe('Button', () => {
  it('renders a button and a link with shared variants', () => {
    render(
      <>
        <Button>Book</Button>
        <ButtonLink href="/x" variant="secondary">
          Shop
        </ButtonLink>
      </>
    );
    expect(screen.getByRole('button', { name: 'Book' })).toHaveAttribute('type', 'button');
    expect(screen.getByRole('link', { name: 'Shop' })).toHaveAttribute('href', '/x');
  });
});
