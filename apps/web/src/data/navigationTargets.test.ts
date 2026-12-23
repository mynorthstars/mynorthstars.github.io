import { describe, expect, it } from 'vitest';

import { PACKAGES } from './packages';
import {
  NAVIGATION_TARGETS,
  isExplicitNavigationRequest,
  navigationPrompt,
  splitGoTag,
  stripGoTags,
  targetById
} from './navigationTargets';

describe('Chin-Chao navigation targets', () => {
  it('maps every catalogue package to a target with an internal href', () => {
    PACKAGES.forEach((pkg) => {
      const target = targetById('pkg-' + pkg.id);
      expect(target, pkg.id).toBeTruthy();
      expect(target?.href.startsWith('/')).toBe(true);
      expect(target?.sectionId.length).toBeGreaterThan(0);
    });
  });

  it('exposes the package country tabs', () => {
    const tab = targetById('tab-malaysia');
    expect(tab?.tabId).toBe('malaysia');
    expect(tab?.sectionId).toBe('packages');
  });

  it('parses a valid [GO:id] tag and strips it from the reply', () => {
    const { text, target } = splitGoTag('إليك الباقة المناسبة. [GO:pkg-malaysia-0]');
    expect(text).toBe('إليك الباقة المناسبة.');
    expect(target?.sectionId).toBe('pkg-malaysia-0');
  });

  it('strips every tag and keeps the first valid target', () => {
    const { text, target } = splitGoTag(
      'جرب [GO:does-not-exist] أو [GO:tab-turkey] [GO:pkg-turkey-0]'
    );
    expect(text).not.toContain('[GO:');
    expect(target?.tabId).toBe('turkey');
  });

  it('points each service at its own card', () => {
    expect(targetById('pkg-services-0')?.sectionId).toBe('svc-services-0');
  });

  it('drops unknown ids but still removes the tag', () => {
    const { text, target } = splitGoTag('جرب هذا [GO:does-not-exist]');
    expect(target).toBeUndefined();
    expect(text).toBe('جرب هذا');
  });

  it('lists navigation labels in the requested language', () => {
    expect(navigationPrompt('ar')).toContain('home: الرئيسية');
    expect(navigationPrompt('en')).toContain('home: Home');
    expect(navigationPrompt('en')).not.toContain('الرئيسية');
  });

  it('hides complete and partially streamed tags', () => {
    expect(stripGoTags('مرحبا [GO:pkg-ma')).toBe('مرحبا');
    expect(stripGoTags('مرحبا [GO:pkg-malaysia-0]')).toBe('مرحبا');
  });

  it('auto-jumps only for explicit navigation requests', () => {
    expect(isExplicitNavigationRequest('خذني إلى باقة ماليزيا')).toBe(true);
    expect(isExplicitNavigationRequest('افتح تبويب تركيا')).toBe(true);
    expect(isExplicitNavigationRequest('أي باقة تناسب عائلة صغيرة؟')).toBe(false);
  });

  it('keeps every target id a safe slug with a label', () => {
    Object.entries(NAVIGATION_TARGETS).forEach(([id, target]) => {
      expect(id).toMatch(/^[A-Za-z0-9_-]+$/);
      expect(target.label.length).toBeGreaterThan(0);
    });
  });
});
