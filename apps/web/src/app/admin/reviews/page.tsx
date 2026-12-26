'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, RefreshCw, Star, Trash2, X } from 'lucide-react';

import {
  AdminForbidden,
  AdminShell,
  adminFetch,
  adminLogout,
  can,
  useAdminLang,
  useRequireAdmin
} from '@/components/admin/admin-shell';

const TR = {
  ar: {
    title: 'تقييمات الزوار',
    subtitle: 'مراجعة تقييمات الفنادق والمعالم والمدن والوجهات قبل نشرها',
    pending: 'بانتظار المراجعة',
    approved: 'منشورة',
    rejected: 'مرفوضة',
    all: 'الكل',
    refresh: 'تحديث',
    loading: 'جارٍ التحميل…',
    empty: 'لا توجد تقييمات',
    error: 'تعذر تحميل التقييمات',
    approve: 'موافقة',
    reject: 'رفض',
    delete: 'حذف',
    confirmDelete: 'حذف هذا التقييم نهائيًا؟',
    forbidden: 'ليست لديك صلاحية مراجعة التقييمات.',
    entity: 'الكيان',
    reviewer: 'الزائر',
    rating: 'التقييم',
    comment: 'الرأي',
    date: 'التاريخ',
    actions: 'إجراءات',
    status: 'الحالة'
  },
  en: {
    title: 'Visitor reviews',
    subtitle: 'Moderate hotel, attraction, city and destination reviews before publishing',
    pending: 'Pending',
    approved: 'Published',
    rejected: 'Rejected',
    all: 'All',
    refresh: 'Refresh',
    loading: 'Loading…',
    empty: 'No reviews found',
    error: 'Could not load reviews',
    approve: 'Approve',
    reject: 'Reject',
    delete: 'Delete',
    confirmDelete: 'Delete this review permanently?',
    forbidden: 'You do not have permission to moderate reviews.',
    entity: 'Entity',
    reviewer: 'Visitor',
    rating: 'Rating',
    comment: 'Comment',
    date: 'Date',
    actions: 'Actions',
    status: 'Status'
  }
} as const;

type Lang = keyof typeof TR;

interface TravelReview {
  id: string;
  entity_type: string;
  entity_id: string;
  name: string;
  rating: number;
  comment: string;
  locale: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

/** Best-effort public link for reviewable entities. */
function reviewEntityHref(type: string, id: string): string | null {
  if (type === 'hotel') return `/hotels/${id}/`;
  if (type === 'attraction' || type === 'restaurant' || type === 'mall') return `/places/${id}/`;
  if (type === 'destination') return `/destinations/${id}/`;
  return null;
}

export default function AdminReviewsPage() {
  const router = useRouter();
  const [lang, setLang] = useAdminLang();
  const user = useRequireAdmin();
  const t = TR[(lang as Lang) in TR ? (lang as Lang) : 'en'];
  const [status, setStatus] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [reviews, setReviews] = useState<TravelReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  const allowed = Boolean(user && can(user, 'reviews.moderate'));

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    const query = status === 'all' ? '' : `?status=${status}`;
    adminFetch(`/travel-reviews${query}`)
      .then((res) => {
        if (res.status === 401) {
          router.replace('/admin/login/');
          return null;
        }
        if (!res.ok) throw new Error('reviews');
        return res.json();
      })
      .then((data) => {
        if (data) setReviews(data.reviews || []);
      })
      .catch(() => setError(t.error))
      .finally(() => setLoading(false));
  }, [status, router]);

  useEffect(() => {
    if (allowed) load();
  }, [allowed, load]);

  async function moderate(id: string, next: 'approved' | 'rejected') {
    setBusyId(id);
    try {
      const res = await adminFetch(`/travel-reviews/${encodeURIComponent(id)}`, {
        method: 'PUT',
        body: JSON.stringify({ status: next })
      });
      if (res.ok) {
        setReviews((list) => list.filter((r) => r.id !== id));
      }
    } finally {
      setBusyId('');
    }
  }

  async function remove(id: string) {
    if (!window.confirm(t.confirmDelete)) return;
    setBusyId(id);
    try {
      const res = await adminFetch(`/travel-reviews/${encodeURIComponent(id)}`, {
        method: 'DELETE'
      });
      if (res.ok) setReviews((list) => list.filter((r) => r.id !== id));
    } finally {
      setBusyId('');
    }
  }

  const handleLogout = async () => {
    await adminLogout();
    router.replace('/admin/login/');
  };

  if (user && !allowed) {
    return (
      <AdminShell
        title={t.title}
        icon={Star}
        lang={lang}
        onLangChange={setLang}
        onLogout={handleLogout}
      >
        <AdminForbidden lang={lang} />
      </AdminShell>
    );
  }

  return (
    <AdminShell
      title={t.title}
      icon={Star}
      lang={lang}
      onLangChange={setLang}
      onLogout={handleLogout}
    >
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="mb-1 font-display text-xl font-bold text-ocean-900">{t.title}</h2>
            <p className="text-sm text-ocean-500">{t.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-2 rounded-full border border-line-soft bg-white px-4 py-2 font-display text-sm font-bold text-ocean-600 hover:bg-sand-100"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" /> {t.refresh}
          </button>
        </div>

        <div className="mb-5 flex flex-wrap gap-2">
          {(['pending', 'approved', 'rejected', 'all'] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setStatus(value)}
              aria-pressed={status === value}
              className={`rounded-full px-4 py-2 font-display text-sm font-bold transition-colors ${
                status === value
                  ? 'bg-emerald-600 text-white'
                  : 'border border-line-soft bg-white text-ocean-600 hover:bg-sand-100'
              }`}
            >
              {t[value]}
            </button>
          ))}
        </div>

        {error ? (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-700"
          >
            {error}
          </div>
        ) : null}

        {loading ? (
          <p className="py-10 text-center text-ocean-500">{t.loading}</p>
        ) : reviews.length === 0 ? (
          <p className="py-10 text-center text-ocean-500">{t.empty}</p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-line-soft bg-white">
            <table className="w-full text-sm">
              <thead className="bg-sand-100 text-ocean-600">
                <tr>
                  <th scope="col" className="px-4 py-3 text-start font-bold">
                    {t.entity}
                  </th>
                  <th scope="col" className="px-4 py-3 text-start font-bold">
                    {t.reviewer}
                  </th>
                  <th scope="col" className="px-4 py-3 text-start font-bold">
                    {t.rating}
                  </th>
                  <th scope="col" className="px-4 py-3 text-start font-bold">
                    {t.comment}
                  </th>
                  <th scope="col" className="px-4 py-3 text-start font-bold">
                    {t.date}
                  </th>
                  <th scope="col" className="px-4 py-3 text-start font-bold">
                    {t.actions}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft">
                {reviews.map((review) => (
                  <tr key={review.id} className="align-top">
                    <td className="px-4 py-3">
                      <span className="block text-xs font-bold text-gold-600">
                        {review.entity_type}
                      </span>
                      {reviewEntityHref(review.entity_type, review.entity_id) ? (
                        <a
                          href={reviewEntityHref(review.entity_type, review.entity_id) || '#'}
                          target="_blank"
                          rel="noopener"
                          className="font-display font-bold text-ocean-700 underline"
                        >
                          {review.entity_id}
                        </a>
                      ) : (
                        <span className="font-display font-bold text-ocean-700">
                          {review.entity_id}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-ocean-700">{review.name}</td>
                    <td className="px-4 py-3">
                      <span
                        className="inline-flex items-center gap-0.5 text-gold-500"
                        aria-label={`${review.rating}/5`}
                      >
                        {Array.from({ length: review.rating }, (_, i) => (
                          <Star key={i} className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                        ))}
                      </span>
                    </td>
                    <td className="max-w-xs px-4 py-3 text-ocean-600">{review.comment}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-ocean-500" dir="ltr">
                      {review.created_at}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        {review.status !== 'approved' ? (
                          <button
                            type="button"
                            disabled={busyId === review.id}
                            onClick={() => moderate(review.id, 'approved')}
                            className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50"
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" /> {t.approve}
                          </button>
                        ) : null}
                        {review.status !== 'rejected' ? (
                          <button
                            type="button"
                            disabled={busyId === review.id}
                            onClick={() => moderate(review.id, 'rejected')}
                            className="inline-flex items-center gap-1 rounded-full bg-gold-400 px-3 py-1.5 text-xs font-bold text-ocean-900 disabled:opacity-50"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" /> {t.reject}
                          </button>
                        ) : null}
                        <button
                          type="button"
                          disabled={busyId === review.id}
                          onClick={() => remove(review.id)}
                          className="inline-flex items-center gap-1 rounded-full border border-red-200 px-3 py-1.5 text-xs font-bold text-red-600 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> {t.delete}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
