import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { jsonLdHtml } from './json-ld';
import { PAGES, isPageKey, pageJsonLd, pageMetadata } from './pages';
import { PAGE_COMPONENTS } from './page-experiences';
import { resolveLocaleContentPath, travelContentPaths } from './travel-content-routes';

interface LocalePageParams {
  params: Promise<{ page?: string[] }>;
}

/**
 * Builds the route exports for one prefixed locale tree (/en/…, /ms/…).
 * One file per locale, no duplicated page wrappers. Besides the static
 * corporate pages, the tree also serves the travel content hub
 * (destinations, cities, places, hotels, offers, blog, info pages).
 */
export function createLocalePage(locale: 'en' | 'ms') {
  function generateStaticParams() {
    const pages = Object.keys(PAGES).map((key) => ({ page: key ? key.split('/') : [] }));
    const content = travelContentPaths().map((path) => ({ page: path.split('/') }));
    return [...pages, ...content];
  }

  async function generateMetadata({ params }: LocalePageParams): Promise<Metadata> {
    const { page = [] } = await params;
    const key = page.join('/');
    if (isPageKey(key)) return pageMetadata(key, locale);
    return resolveLocaleContentPath(page, locale)?.metadata ?? {};
  }

  async function Page({ params }: LocalePageParams) {
    const { page = [] } = await params;
    const key = page.join('/');
    if (isPageKey(key)) {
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
    const content = resolveLocaleContentPath(page, locale);
    if (!content) notFound();
    const { Component, jsonLd } = content;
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
