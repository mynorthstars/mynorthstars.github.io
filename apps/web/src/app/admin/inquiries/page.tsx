'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Inbox, Mail, MessageCircle, Send } from 'lucide-react';

import {
  AdminBadge,
  AdminShell,
  adminFetch,
  adminLogout,
  useAdminLang,
  useRequireAdmin
} from '@/components/admin/admin-shell';
import { useFocusTrap } from '@/lib/use-focus-trap';
import { normalizePhone } from '@/lib/phone';

const TR = {
  ar: {
    title: 'استفسارات العملاء',
    subtitle: 'طلبات العروض الواردة من الموقع – ردّ عليها بالبريد أو واتساب',
    name: 'الاسم',
    phone: 'الجوال',
    email: 'البريد',
    destination: 'الوجهة',
    date: 'التاريخ',
    marketing: 'العروض',
    reply: 'رد',
    replyTo: 'إلى',
    subject: 'الموضوع',
    message: 'نص الرسالة',
    send: 'إرسال الرد',
    sending: 'جاري الإرسال...',
    sent: 'تم إرسال الرد',
    failed: 'تعذر الإرسال',
    loading: 'جاري التحميل...',
    noLeads: 'لا توجد استفسارات بعد',
    error: 'حدث خطأ، يُرجى المحاولة مرة أخرى.',
    yes: 'نعم',
    no: 'لا',
    close: 'إغلاق',
    emailNote: 'يُرسل عبر خدمة بريد نورث ستار (Cloudflare Email أو Resend).',
    forbidden: 'الرد بالبريد متاح للمدير العام والمدير فقط.',
    defaultSubject: 'رد على استفسارك – نورث ستار للسياحة والسفر'
  },
  en: {
    title: 'Customer Inquiries',
    subtitle: 'Quote requests from the website – reply by email or WhatsApp',
    name: 'Name',
    phone: 'Phone',
    email: 'Email',
    destination: 'Destination',
    date: 'Date',
    marketing: 'Marketing',
    reply: 'Reply',
    replyTo: 'To',
    subject: 'Subject',
    message: 'Message',
    send: 'Send reply',
    sending: 'Sending...',
    sent: 'Reply sent',
    failed: 'Could not send',
    loading: 'Loading...',
    noLeads: 'No inquiries yet',
    error: 'An error occurred. Please try again.',
    yes: 'Yes',
    no: 'No',
    close: 'Close',
    emailNote: 'Sent via NorthStar’s email service (Cloudflare Email or Resend).',
    forbidden: 'Email replies are available to super admins and admins only.',
    defaultSubject: 'Re: your inquiry – Northstar Travel'
  }
};

interface Lead {
  name?: string;
  phone?: string;
  email?: string;
  dest?: string;
  notes?: string;
  marketing?: boolean;
  at?: string;
}

export default function AdminInquiries() {
  const router = useRouter();
  const [lang, setLang] = useAdminLang();
  const user = useRequireAdmin();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<Lead | null>(null);
  const [to, setTo] = useState('');
  const [subject, setSubject] = useState('');
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [flash, setFlash] = useState('');
  const replyDialogRef = useRef<HTMLDivElement | null>(null);

  const t = (key: keyof typeof TR.ar) => TR[lang][key];
  const canReply = Boolean(user) && user?.role !== 'staff';

  useFocusTrap(Boolean(selected), replyDialogRef, () => setSelected(null));

  useEffect(() => {
    if (!user) return;
    adminFetch('/orders')
      .then((res) => {
        if (res.status === 401) {
          router.replace('/admin/login/');
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (data) setLeads(data.leads || []);
      })
      .catch(() => setError(t('error')))
      .finally(() => setLoading(false));
  }, [user]);

  const openReply = (lead: Lead) => {
    setSelected(lead);
    setTo(lead.email || '');
    setSubject(t('defaultSubject'));
    setText(
      lang === 'ar'
        ? `مرحبًا ${lead.name || ''},\n\nشكرًا لتواصلك مع نورث ستار بخصوص ${lead.dest || 'رحلتك'}.\n\n`
        : `Hello ${lead.name || ''},\n\nThank you for contacting Northstar Travel about ${lead.dest || 'your trip'}.\n\n`
    );
    setFlash('');
    setError('');
  };

  const sendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError('');
    setFlash('');
    try {
      const res = await adminFetch('/staff/inquiries/reply', {
        method: 'POST',
        body: JSON.stringify({ to, subject, text })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setError(
          res.status === 403 ? t('forbidden') : (data.reason || data.error || t('failed')) + ''
        );
        return;
      }
      setFlash(t('sent'));
    } catch {
      setError(t('error'));
    } finally {
      setSending(false);
    }
  };

  const handleLogout = async () => {
    await adminLogout();
    router.replace('/admin/login/');
  };

  return (
    <AdminShell
      title={t('title')}
      icon={Inbox}
      lang={lang}
      onLangChange={setLang}
      onLogout={handleLogout}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h2 className="font-display font-bold text-xl text-ocean-900 mb-1">{t('title')}</h2>
          <p className="text-sm text-ocean-500">{t('subtitle')}</p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-bold"
          >
            {error}
          </div>
        )}
        {flash && (
          <div
            role="status"
            className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-bold"
          >
            {flash}
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-sm border border-emerald-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-sand-100 text-ocean-600">
                <tr>
                  <th scope="col" className="px-4 py-3 font-bold text-start">
                    {t('name')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold text-start">
                    {t('phone')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold text-start">
                    {t('email')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold text-start">
                    {t('destination')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold text-start">
                    {t('date')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold text-start">
                    {t('marketing')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold text-start">
                    {t('reply')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-50">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-ocean-400">
                      {t('loading')}
                    </td>
                  </tr>
                ) : leads.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-ocean-400">
                      <Inbox className="mx-auto mb-2 h-8 w-8" aria-hidden="true" />
                      {t('noLeads')}
                    </td>
                  </tr>
                ) : (
                  leads.map((lead, index) => (
                    <tr
                      key={(lead.email || lead.phone || 'lead') + index}
                      className="hover:bg-emerald-50"
                    >
                      <td className="px-4 py-3 font-bold text-ocean-800">{lead.name || '-'}</td>
                      <td className="px-4 py-3 text-ocean-600" dir="ltr">
                        {lead.phone || '-'}
                      </td>
                      <td className="px-4 py-3 text-ocean-700" dir="ltr">
                        {lead.email || '-'}
                      </td>
                      <td className="px-4 py-3 text-ocean-600">{lead.dest || '-'}</td>
                      <td className="px-4 py-3 text-ocean-500" dir="ltr">
                        {lead.at
                          ? new Date(lead.at).toLocaleString(lang === 'ar' ? 'ar-SA' : 'en-US')
                          : '-'}
                      </td>
                      <td className="px-4 py-3">
                        <AdminBadge tone={lead.marketing ? 'emerald' : 'ocean'}>
                          {lead.marketing ? t('yes') : t('no')}
                        </AdminBadge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-2">
                          {canReply && (
                            <button
                              onClick={() => openReply(lead)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50"
                            >
                              <Mail className="h-3.5 w-3.5" aria-hidden="true" /> {t('reply')}
                            </button>
                          )}
                          {lead.phone && (
                            <a
                              href={'https://wa.me/' + normalizePhone(lead.phone)}
                              target="_blank"
                              rel="noopener"
                              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50"
                            >
                              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" /> WhatsApp
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-ocean-900/50 p-4"
          onClick={() => setSelected(null)}
        >
          <div
            ref={replyDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="inquiryReplyTitle"
            tabIndex={-1}
            className="w-full max-w-lg rounded-2xl border border-emerald-100 bg-white p-6 shadow-xl focus:outline-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 id="inquiryReplyTitle" className="font-display font-bold text-lg text-ocean-700">
                {t('reply')} – {selected.name || selected.email}
              </h3>
              <button
                onClick={() => setSelected(null)}
                className="rounded-lg p-2 text-ocean-400 hover:bg-emerald-50"
                aria-label={t('close')}
              >
                ✕
              </button>
            </div>
            <form onSubmit={sendReply} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-ocean-500" htmlFor="replyTo">
                  {t('replyTo')}
                </label>
                <input
                  id="replyTo"
                  type="email"
                  required
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  dir="ltr"
                  className="w-full rounded-xl border border-emerald-200 px-4 py-2.5 text-sm focus:border-emerald-400 focus:outline-none"
                />
              </div>
              <div>
                <label
                  className="mb-1.5 block text-xs font-bold text-ocean-500"
                  htmlFor="replySubject"
                >
                  {t('subject')}
                </label>
                <input
                  id="replySubject"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full rounded-xl border border-emerald-200 px-4 py-2.5 text-sm focus:border-emerald-400 focus:outline-none"
                />
              </div>
              <div>
                <label
                  className="mb-1.5 block text-xs font-bold text-ocean-500"
                  htmlFor="replyText"
                >
                  {t('message')}
                </label>
                <textarea
                  id="replyText"
                  required
                  rows={6}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className="w-full rounded-xl border border-emerald-200 px-4 py-2.5 text-sm focus:border-emerald-400 focus:outline-none"
                />
              </div>
              <p className="text-[11px] text-ocean-400">{t('emailNote')}</p>
              <button
                type="submit"
                disabled={sending}
                className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                <Send className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
                {sending ? t('sending') : t('send')}
              </button>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
