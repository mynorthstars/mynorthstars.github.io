'use client';

import { Star } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

type Locale = 'ar' | 'en' | 'ms';

const API_BASE = process.env.NEXT_PUBLIC_STORE_API || '';

interface TravelReview {
  id: string;
  name: string;
  rating: number;
  comment: string;
  created_at: string;
}

interface ReviewStrings {
  title: string;
  subtitle: string;
  empty: string;
  name: string;
  rating: string;
  comment: string;
  submit: string;
  sending: string;
  thanks: string;
  error: string;
  required: string;
  outOf: string;
}

const STRINGS: Record<Locale, ReviewStrings> = {
  ar: {
    title: 'تقييمات الزوار',
    subtitle: 'شاركونا تجربتكم مع هذا المكان',
    empty: 'لا توجد تقييمات بعد — كن أول من يشارك رأيه.',
    name: 'الاسم',
    rating: 'التقييم',
    comment: 'رأيكم',
    submit: 'إرسال التقييم',
    sending: 'جارٍ الإرسال…',
    thanks: 'شكرًا لكم! سيظهر تقييمكم بعد المراجعة.',
    error: 'تعذّر إرسال التقييم، حاولوا مرة أخرى.',
    required: 'يرجى إدخال الاسم ورأيكم واختيار التقييم.',
    outOf: 'من 5'
  },
  en: {
    title: 'Visitor reviews',
    subtitle: 'Share your experience of this place',
    empty: 'No reviews yet — be the first to share.',
    name: 'Name',
    rating: 'Rating',
    comment: 'Your review',
    submit: 'Submit review',
    sending: 'Sending…',
    thanks: 'Thank you! Your review will appear after moderation.',
    error: 'Could not send the review, please try again.',
    required: 'Please add your name, review and star rating.',
    outOf: 'out of 5'
  },
  ms: {
    title: 'Ulasan pelawat',
    subtitle: 'Kongsi pengalaman anda di tempat ini',
    empty: 'Belum ada ulasan — jadilah yang pertama.',
    name: 'Nama',
    rating: 'Penilaian',
    comment: 'Ulasan anda',
    submit: 'Hantar ulasan',
    sending: 'Menghantar…',
    thanks: 'Terima kasih! Ulasan anda akan dipaparkan selepas semakan.',
    error: 'Gagal menghantar ulasan, sila cuba lagi.',
    required: 'Sila isi nama, ulasan dan penilaian bintang.',
    outOf: 'daripada 5'
  }
};

export function ReviewsSection({
  entityType,
  entityId,
  locale
}: {
  entityType: 'destination' | 'city' | 'hotel' | 'attraction' | 'restaurant' | 'mall';
  entityId: string;
  locale: Locale;
}) {
  const L = STRINGS[locale] ?? STRINGS.ar;
  const [reviews, setReviews] = useState<TravelReview[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [name, setName] = useState('');
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [website, setWebsite] = useState(''); // honeypot
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    const url = `${API_BASE}/api/reviews?entity_type=${encodeURIComponent(entityType)}&entity_id=${encodeURIComponent(entityId)}`;
    fetch(url)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('reviews'))))
      .then((json: { reviews?: TravelReview[] }) => {
        setReviews(Array.isArray(json.reviews) ? json.reviews : []);
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
  }, [entityType, entityId]);

  useEffect(() => {
    load();
  }, [load]);

  const average = reviews.length
    ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10
    : 0;

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    if (!name.trim() || !comment.trim() || rating < 1 || rating > 5) {
      setError(L.required);
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`${API_BASE}/api/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entity_type: entityType,
          entity_id: entityId,
          name: name.trim().slice(0, 80),
          rating,
          comment: comment.trim().slice(0, 1200),
          locale,
          website
        })
      });
      if (!res.ok) throw new Error('review');
      setSent(true);
      setName('');
      setComment('');
      setRating(0);
    } catch {
      setError(L.error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="reviews" className="rounded-2xl border border-line-soft bg-white p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-extrabold text-ocean-700">{L.title}</h2>
          <p className="text-sm text-ocean-500">{L.subtitle}</p>
        </div>
        {reviews.length ? (
          <p className="flex items-center gap-2 text-sm font-bold text-ocean-600">
            <span className="flex text-gold-500" aria-hidden="true">
              {Array.from({ length: 5 }, (_, i) => (
                <Star
                  key={i}
                  className={`h-4 w-4 ${i < Math.round(average) ? 'fill-current' : 'opacity-30'}`}
                />
              ))}
            </span>
            {average} {L.outOf} ({reviews.length})
          </p>
        ) : null}
      </div>

      {loaded && reviews.length === 0 ? (
        <p className="mb-5 text-sm text-ocean-500">{L.empty}</p>
      ) : null}

      {reviews.length > 0 ? (
        <ul className="mb-6 space-y-4">
          {reviews.slice(0, 10).map((review) => (
            <li key={review.id} className="rounded-xl bg-sand-50 p-4">
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <span className="font-display text-sm font-bold text-ocean-700">{review.name}</span>
                <span className="flex text-gold-500" aria-hidden="true">
                  {Array.from({ length: 5 }, (_, i) => (
                    <Star
                      key={i}
                      className={`h-3 w-3 ${i < review.rating ? 'fill-current' : 'opacity-30'}`}
                    />
                  ))}
                </span>
              </div>
              <p className="text-sm leading-relaxed text-ocean-600">{review.comment}</p>
            </li>
          ))}
        </ul>
      ) : null}

      {sent ? (
        <p
          role="status"
          className="rounded-xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-700"
        >
          {L.thanks}
        </p>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4 border-t border-line-soft pt-5">
          <fieldset>
            <legend className="mb-2 font-display text-sm font-bold text-ocean-700">
              {L.rating}
            </legend>
            <div className="flex flex-row-reverse justify-end gap-1" dir="ltr">
              {[5, 4, 3, 2, 1].map((value) => (
                <label key={value} className="cursor-pointer">
                  <input
                    type="radio"
                    name="rating"
                    value={value}
                    checked={rating === value}
                    onChange={() => setRating(value)}
                    className="peer sr-only"
                  />
                  <Star
                    className={`h-6 w-6 text-gold-400 transition-transform peer-checked:fill-current ${
                      rating >= value ? 'fill-current' : ''
                    }`}
                    aria-hidden="true"
                  />
                  <span className="sr-only">{value}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block font-display text-sm font-bold text-ocean-700">
                {L.name}
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={80}
                required
                className="w-full rounded-xl border border-line-soft bg-white px-3 py-2 text-sm text-ocean-700 focus:border-emerald-500 focus:outline-none"
              />
            </label>
            {/* Honeypot field – hidden from people, bots fill it. */}
            <label className="hidden" aria-hidden="true">
              Website
              <input
                type="text"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
              />
            </label>
          </div>
          <label className="block">
            <span className="mb-1 block font-display text-sm font-bold text-ocean-700">
              {L.comment}
            </span>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
              maxLength={1200}
              required
              className="w-full rounded-xl border border-line-soft bg-white px-3 py-2 text-sm text-ocean-700 focus:border-emerald-500 focus:outline-none"
            />
          </label>
          {error ? (
            <p role="alert" className="text-sm font-semibold text-red-600">
              {error}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-2.5 font-display text-sm font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
          >
            {busy ? L.sending : L.submit}
          </button>
        </form>
      )}
    </section>
  );
}
