'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { MessagesSquare, Plus, Send, Users, Megaphone, Lock, Archive } from 'lucide-react';

import { BUSINESSES } from '@northstars/branding';

import {
  AdminBadge,
  AdminShell,
  adminFetch,
  adminLogout,
  can,
  useAdminLang,
  useRequireAdmin
} from '@/components/admin/admin-shell';
import { StaffCall } from '@/components/admin/staff-call';
import { StaffGroupCall } from '@/components/admin/staff-group-call';

const TR = {
  ar: {
    title: 'محادثات الفريق',
    subtitle: 'قنوات داخلية للموظفين: أقسام، توجيهات الإدارة، ومحادثات مباشرة',
    threads: 'المحادثات',
    newThread: 'محادثة جديدة',
    threadTitle: 'عنوان المحادثة',
    threadType: 'النوع',
    direct: 'مباشرة',
    department: 'قسم',
    ceoGuidance: 'توجيه الإدارة',
    business: 'الشركة',
    group: 'المجموعة',
    businessHint: 'قناة القسم تضم موظفي هذه الشركة فقط مع القادة الأعلى',
    members: 'الأعضاء',
    create: 'إنشاء',
    cancel: 'إلغاء',
    send: 'إرسال',
    placeholder: 'اكتب رسالة…',
    empty: 'لا توجد محادثات بعد. أنشئ واحدة للبدء.',
    noMessages: 'لا توجد رسائل بعد – ابدأ الحديث.',
    loading: 'جاري التحميل...',
    error: 'حدث خطأ، يُرجى المحاولة مرة أخرى.',
    you: 'أنت',
    unread: 'غير مقروء',
    archive: 'أرشفة',
    archiveConfirm: 'هل تريد أرشفة هذه المحادثة؟',
    pickThread: 'اختر محادثة من القائمة',
    systemNote: 'الرسائل تُحفظ في قاعدة بيانات نورث ستار ولا تُرسل لأي خدمة خارجية.'
  },
  en: {
    title: 'Team Chat',
    subtitle: 'Internal staff channels: departments, management guidance and direct chats',
    threads: 'Conversations',
    newThread: 'New conversation',
    threadTitle: 'Conversation title',
    threadType: 'Type',
    direct: 'Direct',
    department: 'Department',
    ceoGuidance: 'Management guidance',
    business: 'Business',
    group: 'Group',
    businessHint: 'A department channel only includes this business unit plus the Supreme Leaders',
    members: 'Members',
    create: 'Create',
    cancel: 'Cancel',
    send: 'Send',
    placeholder: 'Type a message…',
    empty: 'No conversations yet. Create one to start.',
    noMessages: 'No messages yet – say hello.',
    loading: 'Loading...',
    error: 'An error occurred. Please try again.',
    you: 'You',
    unread: 'unread',
    archive: 'Archive',
    archiveConfirm: 'Archive this conversation?',
    pickThread: 'Pick a conversation',
    systemNote: 'Messages are stored in NorthStar’s database and never sent to third parties.'
  }
};

interface Thread {
  id: string;
  title: string;
  type: string;
  business?: string;
  last_message?: string;
  last_message_at?: string;
  unread?: number;
  updated_at: string;
  other_member_ids?: string;
  other_member_emails?: string;
}

interface StaffMessage {
  id: string;
  sender_id?: string;
  sender_email?: string;
  sender_name?: string;
  body: string;
  message_type: string;
  created_at: string;
}

interface Colleague {
  id: string;
  email: string;
  name?: string;
  role: string;
  business?: string;
}

const UNIT_KEYS = ['group', 'travel', 'medical', 'ecommerce', 'ventures'] as const;

const UNIT_LABELS: Record<string, string> = {
  group: 'NorthStars by Alyafie Group',
  travel: BUSINESSES.travel.name,
  medical: BUSINESSES.medical.name,
  ecommerce: BUSINESSES.ecommerce.name,
  ventures: BUSINESSES.ventures.name
};

const unitLabel = (key?: string) => UNIT_LABELS[key || 'group'] || UNIT_LABELS.group;

export default function AdminChat() {
  const router = useRouter();
  const [lang, setLang] = useAdminLang();
  const user = useRequireAdmin();
  const [threads, setThreads] = useState<Thread[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<StaffMessage[]>([]);
  const [colleagues, setColleagues] = useState<Colleague[]>([]);
  const [input, setInput] = useState('');
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState('direct');
  const [newBusiness, setNewBusiness] = useState('group');
  const [newMemberIds, setNewMemberIds] = useState<Set<string>>(new Set());
  const listRef = useRef<HTMLDivElement | null>(null);
  const activeIdRef = useRef<string | null>(null);

  const t = (key: keyof typeof TR.ar) => TR[lang][key];
  const isSuper = user?.role === 'super_admin';
  const canCreateDepartment = can(user, 'chat.create_department');
  const canCreateGuidance = can(user, 'chat.create_guidance');
  // The cached session may predate the business field – colleagues carry it.
  const myBusiness =
    user?.business || colleagues.find((c) => c.id === user?.id)?.business || 'group';

  const loadThreads = () => {
    setError('');
    adminFetch('/staff/threads')
      .then((res) => {
        if (res.status === 401) {
          router.replace('/admin/login/');
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (!data) return;
        const list: Thread[] = data.threads || [];
        setThreads(list);
        setActiveId((current) => current || (list[0] ? list[0].id : null));
      })
      .catch(() => setError(t('error')))
      .finally(() => setLoadingThreads(false));
  };

  const archiveThread = async () => {
    if (!activeId) return;
    // Archiving hides the conversation for this member with no "archived" view
    // to restore it from, so it asks first.
    if (!window.confirm(t('archiveConfirm'))) return;
    try {
      const res = await adminFetch('/staff/threads/' + encodeURIComponent(activeId) + '/archive', {
        method: 'PUT',
        body: JSON.stringify({ archived: true })
      });
      if (!res.ok) {
        setError(t('error'));
        return;
      }
      setActiveId(null);
      setMessages([]);
      loadThreads();
    } catch {
      setError(t('error'));
    }
  };

  const loadMessages = (threadId: string) => {
    adminFetch('/staff/threads/' + encodeURIComponent(threadId) + '/messages')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        // Ignore responses for a thread the user already switched away from.
        if (!data || activeIdRef.current !== threadId) return;
        setMessages(data.messages || []);
      })
      .catch(() => {
        /* polling – retry next tick */
      });
  };

  useEffect(() => {
    if (!user) return;
    loadThreads();
    adminFetch('/staff/colleagues')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setColleagues(data.colleagues || []);
      })
      .catch(() => {
        /* optional */
      });
  }, [user]);

  // Poll threads (10 s) and the active thread (4 s).
  useEffect(() => {
    if (!user) return;
    const threadsTimer = setInterval(loadThreads, 10000);
    return () => clearInterval(threadsTimer);
  }, [user]);

  useEffect(() => {
    activeIdRef.current = activeId;
    if (!activeId) {
      setMessages([]);
      return;
    }
    // Clear the previous thread immediately – the fetch fills the new one.
    setMessages([]);
    loadMessages(activeId);
    const timer = setInterval(() => loadMessages(activeId), 4000);
    return () => clearInterval(timer);
  }, [activeId]);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || !activeId || sending) return;
    setSending(true);
    setError('');
    try {
      const res = await adminFetch('/staff/threads/' + encodeURIComponent(activeId) + '/messages', {
        method: 'POST',
        body: JSON.stringify({ body: text })
      });
      if (!res.ok) {
        setError(t('error'));
        return;
      }
      setInput('');
      loadMessages(activeId);
    } catch {
      setError(t('error'));
    } finally {
      setSending(false);
    }
  };

  const createThread = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await adminFetch('/staff/threads', {
        method: 'POST',
        body: JSON.stringify({
          title: newTitle,
          type: newType,
          business: newType === 'department' ? newBusiness : undefined,
          member_ids: Array.from(newMemberIds)
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || t('error'));
        return;
      }
      setCreating(false);
      setNewTitle('');
      setNewType('direct');
      setNewBusiness('group');
      setNewMemberIds(new Set());
      setActiveId(data.thread.id);
      loadThreads();
    } catch {
      setError(t('error'));
    }
  };

  const toggleMember = (id: string) => {
    const next = new Set(newMemberIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setNewMemberIds(next);
  };

  const handleLogout = async () => {
    await adminLogout();
    router.replace('/admin/login/');
  };

  const typeLabel = (type: string) =>
    type === 'department'
      ? t('department')
      : type === 'ceo_guidance'
        ? t('ceoGuidance')
        : t('direct');

  const activeThread = threads.find((th) => th.id === activeId);
  // Calls are 1:1: only direct threads expose a callee.
  const otherMemberIds = (activeThread?.other_member_ids || '').split(',').filter(Boolean);
  const otherMemberEmails = (activeThread?.other_member_emails || '').split(',').filter(Boolean);
  const callCalleeId = activeThread?.type === 'direct' ? otherMemberIds[0] || null : null;

  return (
    <AdminShell
      title={t('title')}
      icon={MessagesSquare}
      lang={lang}
      onLangChange={setLang}
      onLogout={handleLogout}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-xl text-ocean-900 mb-1">{t('title')}</h2>
            <p className="text-sm text-ocean-500">{t('subtitle')}</p>
          </div>
          <button
            onClick={() => {
              setCreating(!creating);
              setNewBusiness(myBusiness);
            }}
            className="inline-flex items-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold text-sm px-5 py-2.5 transition-colors"
          >
            <Plus className="h-4 w-4" aria-hidden="true" /> {t('newThread')}
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-bold"
          >
            {error}
          </div>
        )}

        {creating && (
          <form
            onSubmit={createThread}
            className="mb-6 bg-white rounded-2xl shadow-sm border border-emerald-100 p-6 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  className="mb-2 block text-sm font-bold text-ocean-700"
                  htmlFor="threadTitle"
                >
                  {t('threadTitle')}
                </label>
                <input
                  id="threadTitle"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full rounded-xl border border-emerald-200 px-4 py-3 text-sm focus:border-emerald-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-bold text-ocean-700" htmlFor="threadType">
                  {t('threadType')}
                </label>
                <select
                  id="threadType"
                  value={newType}
                  onChange={(e) => setNewType(e.target.value)}
                  className="w-full rounded-xl border border-emerald-200 bg-white px-4 py-3 text-sm"
                >
                  <option value="direct">{t('direct')}</option>
                  {canCreateDepartment && <option value="department">{t('department')}</option>}
                  {canCreateGuidance && <option value="ceo_guidance">{t('ceoGuidance')}</option>}
                </select>
              </div>
              {newType === 'department' && (
                <div>
                  <label
                    className="mb-2 block text-sm font-bold text-ocean-700"
                    htmlFor="threadBusiness"
                  >
                    {t('business')}
                  </label>
                  <select
                    id="threadBusiness"
                    value={newBusiness}
                    onChange={(e) => setNewBusiness(e.target.value)}
                    className="w-full rounded-xl border border-emerald-200 bg-white px-4 py-3 text-sm"
                  >
                    {UNIT_KEYS.filter((k) => isSuper || k === myBusiness).map((k) => (
                      <option key={k} value={k}>
                        {unitLabel(k)}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1.5 text-[11px] text-ocean-400">{t('businessHint')}</p>
                </div>
              )}
            </div>
            {newType === 'direct' && (
              <div>
                <p className="mb-2 text-sm font-bold text-ocean-700">{t('members')}</p>
                <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto">
                  {colleagues
                    .filter((c) => c.id !== user?.id)
                    .map((c) => (
                      <label
                        key={c.id}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold cursor-pointer transition-colors ${
                          newMemberIds.has(c.id)
                            ? 'border-emerald-400 bg-emerald-50 text-emerald-700'
                            : 'border-emerald-100 text-ocean-600 hover:bg-sand-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={newMemberIds.has(c.id)}
                          onChange={() => toggleMember(c.id)}
                          className="h-3.5 w-3.5 accent-emerald-600"
                        />
                        {c.name || c.email}
                        <span className="font-normal opacity-70">· {unitLabel(c.business)}</span>
                      </label>
                    ))}
                </div>
              </div>
            )}
            <div className="flex gap-2">
              <button
                type="submit"
                className="rounded-full bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
              >
                {t('create')}
              </button>
              <button
                type="button"
                onClick={() => setCreating(false)}
                className="rounded-full border border-emerald-200 px-5 py-2.5 text-sm font-bold text-emerald-600 hover:bg-emerald-50"
              >
                {t('cancel')}
              </button>
            </div>
          </form>
        )}

        <div className="grid gap-6 lg:grid-cols-[20rem_1fr] min-h-[32rem]">
          {/* Thread list */}
          <aside className="bg-white rounded-2xl shadow-sm border border-emerald-100 overflow-hidden">
            <div className="border-b border-emerald-50 p-4">
              <h3 className="font-display font-bold text-ocean-700">{t('threads')}</h3>
            </div>
            <div className="max-h-[28rem] overflow-y-auto">
              {loadingThreads ? (
                <p className="p-4 text-sm text-ocean-400">{t('loading')}</p>
              ) : threads.length === 0 ? (
                <p className="p-4 text-sm text-ocean-400">{t('empty')}</p>
              ) : (
                threads.map((th) => (
                  <button
                    key={th.id}
                    onClick={() => setActiveId(th.id)}
                    className={`w-full border-b border-emerald-50 p-4 text-start transition-colors ${
                      th.id === activeId ? 'bg-emerald-50' : 'hover:bg-sand-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-ocean-800 truncate">{th.title}</span>
                      {Number(th.unread) > 0 && <AdminBadge tone="gold">{th.unread}</AdminBadge>}
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 text-xs text-ocean-400">
                      {th.type === 'ceo_guidance' ? (
                        <Megaphone className="h-3 w-3" aria-hidden="true" />
                      ) : th.type === 'department' ? (
                        <Users className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <Lock className="h-3 w-3" aria-hidden="true" />
                      )}
                      {typeLabel(th.type)}
                      {th.business ? <span>· {unitLabel(th.business)}</span> : null}
                      <span className="truncate">· {th.last_message || '…'}</span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </aside>

          {/* Message pane */}
          <section className="flex flex-col bg-white rounded-2xl shadow-sm border border-emerald-100 overflow-hidden">
            {!activeThread ? (
              <div className="flex flex-1 items-center justify-center p-8 text-sm text-ocean-400">
                {t('pickThread')}
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-3 border-b border-emerald-50 p-4">
                  <div>
                    <h3 className="font-display font-bold text-ocean-700">{activeThread.title}</h3>
                    <p className="text-xs text-ocean-400">
                      {typeLabel(activeThread.type)}
                      {activeThread.business ? ' · ' + unitLabel(activeThread.business) : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={archiveThread}
                      className="inline-flex items-center gap-1.5 rounded-full border border-ocean-100 px-4 py-2 text-xs font-bold text-ocean-600 transition-colors hover:bg-ocean-50"
                    >
                      <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                      {t('archive')}
                    </button>
                    <StaffGroupCall threadId={activeThread.id} lang={lang} />
                    <StaffCall
                      threadId={activeThread.id}
                      calleeId={callCalleeId}
                      calleeLabel={otherMemberEmails[0] || ''}
                      lang={lang}
                    />
                  </div>
                </div>
                <div
                  ref={listRef}
                  className="flex-1 space-y-3 overflow-y-auto bg-sand-50 p-4 max-h-[24rem]"
                >
                  {messages.length === 0 ? (
                    <p className="text-center text-sm text-ocean-400">{t('noMessages')}</p>
                  ) : (
                    messages.map((m) => {
                      const mine = m.sender_id === user?.id;
                      return (
                        <div
                          key={m.id}
                          className={mine ? 'flex justify-end' : 'flex justify-start'}
                        >
                          <div
                            className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                              mine
                                ? 'bg-emerald-600 text-white'
                                : 'border border-emerald-100 bg-white text-ocean-800'
                            }`}
                          >
                            {!mine && (
                              <p className="mb-1 text-[11px] font-bold opacity-70" dir="ltr">
                                {m.sender_name || m.sender_email || '-'}
                              </p>
                            )}
                            <p className="whitespace-pre-wrap">{m.body}</p>
                            <p className="mt-1 text-[10px] opacity-60" dir="ltr">
                              {new Date(m.created_at + 'Z').toLocaleTimeString(
                                lang === 'ar' ? 'ar-SA' : 'en-US'
                              )}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
                <form
                  onSubmit={sendMessage}
                  className="flex items-center gap-2 border-t border-emerald-100 p-3"
                >
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={t('placeholder')}
                    aria-label={t('placeholder')}
                    className="flex-1 rounded-full border border-emerald-200 px-4 py-2.5 text-sm focus:border-emerald-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={sending || !input.trim()}
                    aria-label={t('send')}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <Send className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
                  </button>
                </form>
                <p className="border-t border-emerald-50 bg-white px-3 pb-1.5 text-center text-[10px] text-ocean-300">
                  {t('systemNote')}
                </p>
              </>
            )}
          </section>
        </div>
      </div>
    </AdminShell>
  );
}
