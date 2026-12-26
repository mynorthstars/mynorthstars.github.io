import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { buildKnowledgeVault, retrieveKnowledge, vaultMarkdown } from './knowledgeVault';
import { NAVIGATION_TARGETS } from './navigationTargets';
import { PACKAGES } from './packages';
import { STORE_PRODUCTS } from './storeProducts';

const SNAPSHOT = resolve(process.cwd(), 'docs/knowledge/website.md');

describe('knowledge vault', () => {
  const vault = buildKnowledgeVault();
  const ids = new Set(vault.map((section) => section.id));

  it('covers every package, store product and page', () => {
    PACKAGES.forEach((pkg) => expect(ids.has('package-' + pkg.id), pkg.id).toBe(true));
    STORE_PRODUCTS.forEach((product) =>
      expect(ids.has('store-' + product.id), product.id).toBe(true)
    );
    const navigation = vault.find((section) => section.id === 'navigation');
    Object.keys(NAVIGATION_TARGETS).forEach((id) => expect(navigation?.en, id).toContain(id + ':'));
  });

  it('retrieves the right section for common questions', () => {
    expect(retrieveKnowledge('i need yusof email').map((section) => section.id)).toContain(
      'contact'
    );
    expect(retrieveKnowledge('who is the ceo').map((section) => section.id)).toContain('company');
    expect(retrieveKnowledge('whi is yusuf').map((section) => section.id)).toContain('company');
    expect(
      retrieveKnowledge('soya milk price').some((section) => section.id.startsWith('store-'))
    ).toBe(true);
    expect(retrieveKnowledge('privacy policy').map((section) => section.id)).toContain('legal');
    expect(
      retrieveKnowledge('i wann talk aboout a busuies s deal').map((section) => section.id)
    ).toContain('business-inquiries');
    expect(retrieveKnowledge('can i talk to a human').map((section) => section.id)).toContain(
      'conversation'
    );
    expect(retrieveKnowledge('i am sick').map((section) => section.id)).toContain(
      'business-medical'
    );
    expect(retrieveKnowledge('mm2h second home').map((section) => section.id)).toContain(
      'business-ventures'
    );
    expect(retrieveKnowledge('grocery store').map((section) => section.id)).toContain(
      'business-ecommerce'
    );
    expect(retrieveKnowledge('x')).toEqual([]);
  });

  it('keeps the markdown snapshot up to date', () => {
    const expected = vaultMarkdown();
    if (process.env.UPDATE_KNOWLEDGE === '1') {
      mkdirSync(dirname(SNAPSHOT), { recursive: true });
      writeFileSync(SNAPSHOT, expected);
    }
    const actual = readFileSync(SNAPSHOT, 'utf8').replace(/\r\n/g, '\n');
    expect(actual).toBe(expected.replace(/\r\n/g, '\n'));
  });
});
