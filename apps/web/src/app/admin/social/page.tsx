'use client';

import { useRouter } from 'next/navigation';
import { Share2 } from 'lucide-react';

import { SocialManager } from '@/components/admin/social-manager';
import {
  AdminShell,
  adminLogout,
  useAdminLang,
  useRequireAdmin
} from '@/components/admin/admin-shell';

const TR = {
  ar: {
    title: 'إدارة وسائل التواصل',
    subtitle: 'منسّق ومدير وسائل التواصل بالذكاء الاصطناعي المحلي (Qwen3.5 4B)',
    hint: 'ولّدوا منشورات جاهزة للحملات، عدّلوها، ثم أضيفوها إلى جدول النشر أو انشروها الآن.'
  },
  en: {
    title: 'Social media manager',
    subtitle: 'AI social media coordinator & manager powered by the local model (Qwen3.5 4B)',
    hint: 'Generate campaign posts, edit them, then add them to the publishing queue or publish now.'
  }
};

export default function AdminSocial() {
  const router = useRouter();
  const [lang, setLang] = useAdminLang();
  const user = useRequireAdmin();
  const t = (key: keyof typeof TR.ar) => TR[lang][key];

  const handleLogout = async () => {
    await adminLogout();
    router.replace('/admin/login/');
  };

  return (
    <AdminShell
      title={t('title')}
      icon={Share2}
      lang={lang}
      onLangChange={setLang}
      onLogout={handleLogout}
    >
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <h2 className="mb-1 font-display text-xl font-bold text-ocean-900">{t('title')}</h2>
        <p className="mb-1 text-sm text-ocean-500">{t('subtitle')}</p>
        <p className="mb-6 text-xs text-ocean-400">{t('hint')}</p>
        {user && <SocialManager lang={lang} />}
      </div>
    </AdminShell>
  );
}
