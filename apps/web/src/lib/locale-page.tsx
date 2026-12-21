import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { PAGES, isPageKey, pageMetadata } from './pages';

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
    const { Component } = PAGES[key];
    return <Component locale={locale} />;
  }

  return { generateStaticParams, generateMetadata, Page };
}
