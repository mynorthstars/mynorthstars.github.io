import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { jsonLdHtml } from './json-ld';
import { PAGES, isPageKey, pageJsonLd, pageMetadata } from './pages';
import { PAGE_COMPONENTS } from './page-experiences';

interface LocalePageParams {
  params: Promise<{ page?: string[] }>;
}

/**
 * Builds the route exports for one prefixed locale tree (/en/…, /ms/…).
 * One file per locale, no duplicated page wrappers.
 */
export function createLocalePage(locale: 'en' | 'ms') {
  function generateStaticParams() {
    return Object.keys(PAGES).map((key) => ({ page: key ? key.split('/') : [] }));
  }

  async function generateMetadata({ params }: LocalePageParams): Promise<Metadata> {
    const { page = [] } = await params;
    const key = page.join('/');
    return isPageKey(key) ? pageMetadata(key, locale) : {};
  }

  async function Page({ params }: LocalePageParams) {
    const { page = [] } = await params;
    const key = page.join('/');
    if (!isPageKey(key)) notFound();
    const Component = PAGE_COMPONENTS[key];
    const jsonLd = pageJsonLd(key, locale);
    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }}
        />
        <Component locale={locale} />
      </>
    );
  }

  return { generateStaticParams, generateMetadata, Page };
}
