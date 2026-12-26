import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  adminEditTarget,
  clearSiteAdminCache,
  getCachedSiteAdminUser,
  normalisePublicPath,
  siteAdminCan,
  siteAdminFetch,
  verifySiteAdmin
} from './site-admin';

describe('adminEditTarget', () => {
  it('maps store pages in every locale to the products admin', () => {
    expect(adminEditTarget('/ecommerce/')?.href).toBe('/admin/products/');
    expect(adminEditTarget('/en/ecommerce/')?.href).toBe('/admin/products/');
    expect(adminEditTarget('/ms/ecommerce/heritage/')?.href).toBe('/admin/products/');
    expect(adminEditTarget('/products/soya-milk/')?.href).toBe('/admin/products/');
    expect(adminEditTarget('/en/products/soya-milk/')?.href).toBe('/admin/products/');
  });

  it('maps buyer order and account pages to the orders admin', () => {
    expect(adminEditTarget('/en/ecommerce/order/')?.href).toBe('/admin/orders/');
    expect(adminEditTarget('/ecommerce/account/')?.kind).toBe('orders');
  });

  it('maps the Ventures page to the site-settings section in every locale', () => {
    expect(adminEditTarget('/ventures/')).toEqual({
      href: '/admin/ecommerce/#site-settings',
      kind: 'ventures'
    });
    expect(adminEditTarget('/en/ventures/')?.kind).toBe('ventures');
    expect(adminEditTarget('/ms/ventures')?.kind).toBe('ventures');
  });

  it('returns null for pages with no direct editor so no dead-end button shows', () => {
    expect(adminEditTarget('/')).toBeNull();
    expect(adminEditTarget('/medical/')).toBeNull();
    expect(adminEditTarget('/group/')).toBeNull();
    expect(adminEditTarget('/en/travel-guide/')).toBeNull();
  });

  it('strips only a leading locale segment', () => {
    expect(normalisePublicPath('/en/ecommerce/')).toBe('/ecommerce/');
    expect(normalisePublicPath('/ms')).toBe('/');
    expect(normalisePublicPath('/english/')).toBe('/english/');
    expect(normalisePublicPath('/products/x/?edit=1')).toBe('/products/x/');
  });
});

describe('siteAdminCan', () => {
  it('denies when nobody is signed in', () => {
    expect(siteAdminCan(null, 'products.update')).toBe(false);
    expect(siteAdminCan(undefined, 'products.update')).toBe(false);
  });

  it('grants everything to super admins', () => {
    expect(siteAdminCan({ id: '1', email: 'a@b.c', role: 'super_admin' }, 'anything.at.all')).toBe(
      true
    );
  });

  it('uses the explicit permission list when present', () => {
    const staff = {
      id: '1',
      email: 'a@b.c',
      role: 'staff',
      permissions: ['products.update']
    };
    expect(siteAdminCan(staff, 'products.update')).toBe(true);
    expect(siteAdminCan(staff, 'products.delete')).toBe(false);
  });

  it('falls back to the admin role for legacy sessions without permissions', () => {
    const admin = { id: '1', email: 'a@b.c', role: 'admin' };
    expect(siteAdminCan(admin, 'products.update')).toBe(true);
    expect(siteAdminCan({ ...admin, role: 'staff' }, 'products.update')).toBe(false);
  });
});

describe('verifySiteAdmin', () => {
  afterEach(() => {
    clearSiteAdminCache();
    vi.unstubAllGlobals();
  });

  it('returns null without a cached user and never calls the API', async () => {
    clearSiteAdminCache();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    expect(await verifySiteAdmin()).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('verifies the cookie session and refreshes the cached user', async () => {
    localStorage.setItem('ns_admin_user', JSON.stringify({ id: 'u1', role: 'staff' }));
    const user = { id: 'u1', email: 'boss@northstars.my', role: 'super_admin' };
    const fetchMock = vi.fn(
      async (_url: string, _init?: RequestInit) =>
        new Response(JSON.stringify({ user }), { status: 200 })
    );
    vi.stubGlobal('fetch', fetchMock);
    const verified = await verifySiteAdmin();
    expect(verified?.email).toBe('boss@northstars.my');
    expect(JSON.parse(localStorage.getItem('ns_admin_user') || '{}').role).toBe('super_admin');
    // The cookie is sent explicitly (works for subdomain pages too).
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({ credentials: 'include' });
  });

  it('clears a stale session on 401 so no controls ever show', async () => {
    localStorage.setItem('ns_admin_user', JSON.stringify({ role: 'super_admin' }));
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('{}', { status: 401 }))
    );
    expect(await verifySiteAdmin()).toBeNull();
    expect(getCachedSiteAdminUser()).toBeNull();
  });

  it('an admin write that answers 401 also clears the session', async () => {
    localStorage.setItem('ns_admin_user', JSON.stringify({ role: 'super_admin' }));
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('{}', { status: 401 }))
    );
    const res = await siteAdminFetch('/products/soya');
    expect(res.status).toBe(401);
    expect(getCachedSiteAdminUser()).toBeNull();
  });
});
