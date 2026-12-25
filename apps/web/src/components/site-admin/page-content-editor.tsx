'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ImagePlus, RotateCcw, Save, X } from 'lucide-react';

import { useLanguage } from '@northstars/i18n/react';

import { compressImage, compressedName, MAX_UPLOAD_BYTES } from '@/lib/compress-image';
import { contentScope, PAGE_EDITOR_TOGGLE_EVENT } from '@/lib/page-editor';
import { siteAdminFetch } from '@/lib/site-admin';
import { STORE_API } from '@/lib/store-api';

import { useSiteAdmin } from './use-site-admin';

const TEXT_TAGS = 'h1,h2,h3,h4,h5,h6,p,li,dt,dd,blockquote,figcaption,td,th,summary,caption';
const IGNORE = '[data-content-edit-ignore],[role="dialog"],[aria-hidden="true"],.sr-only';

interface EditingState {
  key: string;
  kind: 'text' | 'image';
  value: string;
  original: string;
}

const UI = {
  banner: {
    ar: 'وضع التحرير — اضغط على أي نص أو صورة لتعديلها',
    en: 'Edit mode — click any text or photo to change it',
    ms: 'Mod mod suntingan — klik mana-mana teks atau foto untuk menukarnya'
  },
  done: { ar: 'تم', en: 'Done', ms: 'Selesai' },
  editText: { ar: 'تعديل النص', en: 'Edit text', ms: 'Sunting teks' },
  editImage: { ar: 'تعديل الصورة', en: 'Edit photo', ms: 'Sunting foto' },
  textLabel: { ar: 'النص', en: 'Text', ms: 'Teks' },
  imageUrl: { ar: 'رابط الصورة', en: 'Photo URL', ms: 'URL foto' },
  uploadImage: {
    ar: 'أو ارفع صورة جديدة',
    en: 'Or upload a new photo',
    ms: 'Atau muat naik foto baharu'
  },
  uploading: { ar: 'جاري الرفع...', en: 'Uploading...', ms: 'Memuat naik...' },
  save: { ar: 'حفظ', en: 'Save', ms: 'Simpan' },
  saving: { ar: 'جاري الحفظ...', en: 'Saving...', ms: 'Menyimpan...' },
  cancel: { ar: 'إلغاء', en: 'Cancel', ms: 'Batal' },
  reset: { ar: 'استعادة الأصل', en: 'Restore original', ms: 'Pulihkan asal' },
  error: {
    ar: 'حدث خطأ، يُرجى المحاولة مرة أخرى.',
    en: 'Something went wrong. Please try again.',
    ms: 'Something went wrong. Please try again.'
  },
  noPermission: {
    ar: 'ليس لديك صلاحية لتحرير المحتوى.',
    en: 'You do not have permission to edit content.',
    ms: 'Anda tiada kebenaran untuk menyunting kandungan.'
  },
  compressFailed: {
    ar: 'تعذّر ضغط الصورة – جرّبوا صورة أخرى.',
    en: 'Could not compress the image – try another one.',
    ms: 'Could not compress the image – try another one.'
  },
  tooLarge: {
    ar: 'الصورة كبيرة جدًا.',
    en: 'The image is too large.',
    ms: 'The image is too large.'
  },
  mediaNotConfigured: {
    ar: 'تخزين الصور غير مهيأ.',
    en: 'Photo storage is not configured.',
    ms: 'Photo storage is not configured.'
  },
  storageFull: {
    ar: 'امتلأت مساحة الصور.',
    en: 'Photo storage is full.',
    ms: 'Photo storage is full.'
  }
} as const;

type UiKey = keyof typeof UI;

/** Leaf text blocks inside <main> in deterministic DOM order. */
function collectTextTargets(): HTMLElement[] {
  const roots = Array.from(document.querySelectorAll<HTMLElement>('main'));
  const scopeRoots = roots.length ? roots : [document.body];
  const seen = new Set<HTMLElement>();
  const out: HTMLElement[] = [];
  for (const root of scopeRoots) {
    for (const el of Array.from(root.querySelectorAll<HTMLElement>(TEXT_TAGS))) {
      if (seen.has(el) || el.closest(IGNORE)) continue;
      seen.add(el);
      if (el.children.length > 0) continue; // plain leaf text only – nested markup stays intact
      if (!(el.textContent || '').trim()) continue;
      out.push(el);
    }
  }
  return out;
}

/** Content photos inside <main> (skips icons and tiny thumbnails). */
function collectImageTargets(): HTMLImageElement[] {
  const roots = Array.from(document.querySelectorAll<HTMLElement>('main'));
  const scopeRoots = roots.length ? roots : [document.body];
  const out: HTMLImageElement[] = [];
  for (const root of scopeRoots) {
    for (const img of Array.from(root.querySelectorAll<HTMLImageElement>('img'))) {
      if (img.closest(IGNORE)) continue;
      const rect = img.getBoundingClientRect();
      const width = Math.max(rect.width, img.naturalWidth || 0);
      const height = Math.max(rect.height, img.naturalHeight || 0);
      if (width < 64 && height < 64) continue;
      out.push(img);
    }
  }
  return out;
}

function applyOverrides(map: Record<string, string>) {
  const texts = collectTextTargets();
  texts.forEach((el, index) => {
    const key = 't:' + index;
    el.dataset.contentKey = key;
    if (el.dataset.contentDefault === undefined) {
      el.dataset.contentDefault = el.textContent || '';
    }
    const value = map[key];
    if (value !== undefined) {
      if (el.textContent !== value) el.textContent = value;
    } else if (
      el.dataset.contentDefault !== undefined &&
      el.textContent !== el.dataset.contentDefault
    ) {
      el.textContent = el.dataset.contentDefault;
    }
  });

  const images = collectImageTargets();
  images.forEach((img, index) => {
    const key = 'i:' + index;
    img.dataset.contentKey = key;
    if (img.dataset.contentDefault === undefined) {
      img.dataset.contentDefault = img.getAttribute('src') || '';
      img.dataset.contentDefaultSrcset = img.getAttribute('srcset') || '';
    }
    const value = map[key];
    const wanted = value !== undefined ? value : img.dataset.contentDefault;
    if (wanted && img.getAttribute('src') !== wanted) img.setAttribute('src', wanted);
    if (value !== undefined) {
      if (img.hasAttribute('srcset')) img.removeAttribute('srcset');
    } else if (img.dataset.contentDefaultSrcset && !img.hasAttribute('srcset')) {
      img.setAttribute('srcset', img.dataset.contentDefaultSrcset);
    }
  });
}

/**
 * Full-site visual editor. Mounted in CorporateShell so every public page is
 * covered. Visitors only receive the saved overrides; a signed-in admin with
 * `settings.manage` can toggle edit mode from the Admin bar and click any text
 * block or photo to change it inline. Overrides live in D1 via /api/content.
 */
export function PageContentEditor() {
  const pathname = usePathname() || '/';
  const scope = contentScope(pathname);
  const { locale, dir } = useLanguage();
  const { can } = useSiteAdmin();
  const canEdit = can('settings.manage');

  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const [editMode, setEditMode] = useState(false);
  const [editing, setEditing] = useState<EditingState | null>(null);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const L = useCallback(
    (key: UiKey) => {
      const entry = UI[key];
      return locale === 'en' ? entry.en : locale === 'ms' ? entry.ms : entry.ar;
    },
    [locale]
  );

  // Load the overrides for this page (once per route).
  useEffect(() => {
    let active = true;
    setOverrides({});
    fetch(STORE_API + '/api/content?scope=' + encodeURIComponent(scope), { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { overrides?: Record<string, string> } | null) => {
        if (active && data && data.overrides && typeof data.overrides === 'object') {
          setOverrides(data.overrides);
        }
      })
      .catch(() => {
        /* offline – defaults stay */
      });
    return () => {
      active = false;
    };
  }, [scope]);

  // Toggle from the admin bar; never stay in edit mode without permission.
  useEffect(() => {
    const onToggle = () => {
      if (canEdit) setEditMode((on) => !on);
    };
    window.addEventListener(PAGE_EDITOR_TOGGLE_EVENT, onToggle);
    return () => window.removeEventListener(PAGE_EDITOR_TOGGLE_EVENT, onToggle);
  }, [canEdit]);

  useEffect(() => {
    if (!canEdit) {
      setEditMode(false);
      setEditing(null);
    }
  }, [canEdit]);

  useEffect(() => {
    const active = editMode && canEdit;
    document.documentElement.classList.toggle('content-edit-active', active);
    if (!active) setEditing(null);
    return () => document.documentElement.classList.remove('content-edit-active');
  }, [editMode, canEdit]);

  // Apply overrides after each render/data change.
  useEffect(() => {
    applyOverrides(overrides);
  }, [overrides, scope, editMode, pathname]);

  // Re-apply when React re-renders dynamic parts of the page.
  useEffect(() => {
    if (!editMode && Object.keys(overrides).length === 0) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const observer = new MutationObserver(() => {
      if (timer) return;
      timer = setTimeout(() => {
        timer = null;
        applyOverrides(overrides);
      }, 250);
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      if (timer) clearTimeout(timer);
    };
  }, [editMode, overrides]);

  // Intercept clicks on editable targets while edit mode is on.
  useEffect(() => {
    if (!editMode) return;
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      if (!target || target.closest('[data-content-edit-ignore],[role="dialog"]')) return;
      const node = target.closest<HTMLElement>('[data-content-key]');
      if (!node || !node.closest('main')) return;
      const key = node.dataset.contentKey;
      if (!key) return;
      event.preventDefault();
      event.stopPropagation();
      setError('');
      if (key.startsWith('i:')) {
        const img = node as HTMLImageElement;
        const original = img.dataset.contentDefault || img.getAttribute('src') || '';
        const value = overrides[key] ?? original;
        setEditing({ key, kind: 'image', value, original });
        setDraft(value);
      } else {
        const original = node.dataset.contentDefault ?? node.textContent ?? '';
        const value = overrides[key] ?? original;
        setEditing({ key, kind: 'text', value, original });
        setDraft(value);
      }
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [editMode, overrides]);

  const closeEditor = () => {
    setEditing(null);
    setError('');
  };

  const saveValue = async (raw: string) => {
    if (!editing || saving) return;
    setSaving(true);
    setError('');
    const value = raw.trim();
    try {
      const res = await siteAdminFetch('/content', {
        method: 'PUT',
        body: JSON.stringify({
          scope,
          selector: editing.key,
          kind: editing.kind,
          value
        })
      });
      if (res.status === 403) {
        setError(L('noPermission'));
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || L('error'));
        return;
      }
      setOverrides((prev) => {
        const next = { ...prev };
        if (!value) delete next[editing.key];
        else next[editing.key] = value;
        return next;
      });
      setEditing(null);
    } catch {
      setError(L('error'));
    } finally {
      setSaving(false);
    }
  };

  const uploadImage = async (file: File | undefined) => {
    if (!file || uploading) return;
    setUploading(true);
    setError('');
    try {
      let compressed: Blob;
      try {
        compressed = await compressImage(file);
      } catch {
        setError(L('compressFailed'));
        return;
      }
      if (compressed.size > MAX_UPLOAD_BYTES) {
        setError(L('tooLarge'));
        return;
      }
      const form = new FormData();
      form.append('file', compressed, compressedName(file.name, compressed));
      const res = await siteAdminFetch('/content/image', { method: 'POST', body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.error === 'media_not_configured') setError(L('mediaNotConfigured'));
        else if (data.error === 'storage_limit') setError(L('storageFull'));
        else if (res.status === 403) setError(L('noPermission'));
        else setError(data.error || L('error'));
        return;
      }
      if (data.url) setDraft(data.url);
    } catch {
      setError(L('error'));
    } finally {
      setUploading(false);
    }
  };

  const editPreview = useMemo(() => {
    if (!editing || editing.kind !== 'image') return '';
    return draft;
  }, [editing, draft]);

  return (
    <>
      {editMode && canEdit ? (
        <div
          data-content-edit-ignore
          dir={dir}
          className="fixed inset-x-0 top-3 z-[85] mx-auto flex w-fit max-w-[calc(100vw-2rem)] flex-wrap items-center justify-center gap-2 rounded-full bg-ocean-900 px-4 py-2 text-xs font-bold text-white shadow-2xl ring-1 ring-white/15"
        >
          <span className="h-2 w-2 animate-pulse rounded-full bg-gold-400" aria-hidden="true" />
          <span>{L('banner')}</span>
          <button
            type="button"
            onClick={() => setEditMode(false)}
            className="rounded-full bg-gold-400 px-3 py-1 text-[11px] font-bold text-ocean-900 hover:bg-gold-300"
          >
            {L('done')}
          </button>
        </div>
      ) : null}

      {editing ? (
        <div
          dir={dir}
          className="fixed inset-0 z-[96] flex items-center justify-center bg-ocean-900/60 p-4 backdrop-blur-sm"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeEditor();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="page-content-editor-title"
            className="w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-line-soft px-5 py-4">
              <h2
                id="page-content-editor-title"
                className="font-display text-base font-bold text-ocean-700"
              >
                {L(editing.kind === 'image' ? 'editImage' : 'editText')}
              </h2>
              <button
                type="button"
                onClick={closeEditor}
                aria-label={L('cancel')}
                className="rounded-full p-2 text-ocean-400 hover:bg-sand-100 hover:text-ocean-700"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-3 p-5">
              {error ? (
                <p
                  role="alert"
                  className="rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-700"
                >
                  {error}
                </p>
              ) : null}

              {editing.kind === 'text' ? (
                <div>
                  <label
                    htmlFor="page-content-text"
                    className="mb-1 block text-[11px] font-bold text-ocean-500"
                  >
                    {L('textLabel')}
                  </label>
                  <textarea
                    id="page-content-text"
                    autoFocus
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    rows={Math.min(8, Math.max(3, Math.ceil(draft.length / 60)))}
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm text-ink focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                  />
                </div>
              ) : (
                <>
                  {editPreview ? (
                    // eslint-disable-next-line @next/next/no-img-element -- static export
                    <img
                      src={editPreview}
                      alt=""
                      className="max-h-48 w-full rounded-xl border border-line-soft object-contain"
                    />
                  ) : null}
                  <div>
                    <label
                      htmlFor="page-content-image-url"
                      className="mb-1 block text-[11px] font-bold text-ocean-500"
                    >
                      {L('imageUrl')}
                    </label>
                    <input
                      id="page-content-image-url"
                      value={draft}
                      onChange={(event) => setDraft(event.target.value)}
                      dir="ltr"
                      autoFocus
                      className="w-full rounded-xl border border-line px-3 py-2 text-sm text-ink focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                    />
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50">
                    <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                    {uploading ? L('uploading') : L('uploadImage')}
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/*"
                      disabled={uploading}
                      onChange={(event) => {
                        void uploadImage(event.target.files?.[0]);
                        event.target.value = '';
                      }}
                      className="sr-only"
                    />
                  </label>
                </>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void saveValue(draft)}
                  disabled={saving || uploading}
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-5 py-2 font-display text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  {saving ? L('saving') : L('save')}
                </button>
                <button
                  type="button"
                  onClick={closeEditor}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-sm font-bold text-emerald-700 hover:bg-emerald-50"
                >
                  {L('cancel')}
                </button>
                {overrides[editing.key] !== undefined ? (
                  <button
                    type="button"
                    onClick={() => void saveValue('')}
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 rounded-full border border-gold-400 px-4 py-2 text-sm font-bold text-gold-700 hover:bg-gold-50 disabled:opacity-60"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    {L('reset')}
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
