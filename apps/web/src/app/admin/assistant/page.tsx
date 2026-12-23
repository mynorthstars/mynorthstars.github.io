'use client';

import { useRouter } from 'next/navigation';
import { Bot } from 'lucide-react';

import { LocalAssistant } from '@/components/admin/local-assistant';
import {
  AdminShell,
  adminLogout,
  useAdminLang,
  useRequireAdmin
} from '@/components/admin/admin-shell';

const TR = {
  ar: {
    title: 'المساعد الإداري',
    subtitle: 'مساعد ذكي يعمل داخل المتصفح (WebGPU) للمهام الإدارية اليومية',
    hint: 'أمثلة: صياغة ردود العملاء، خطط تسويق، تلخيص تقارير، ترجمة، تعليمات للفريق.'
  },
  en: {
    title: 'Management assistant',
    subtitle: 'An on-device (WebGPU) assistant for everyday management tasks',
    hint: 'Examples: customer replies, marketing plans, report summaries, translation, staff instructions.'
  }
};

export default function AdminAssistant() {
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
      icon={Bot}
      lang={lang}
      onLangChange={setLang}
      onLogout={handleLogout}
    >
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <h2 className="mb-1 font-display text-xl font-bold text-ocean-900">{t('title')}</h2>
        <p className="mb-1 text-sm text-ocean-500">{t('subtitle')}</p>
        <p className="mb-6 text-xs text-ocean-400">{t('hint')}</p>
        {user && <LocalAssistant lang={lang} />}
      </div>
    </AdminShell>
  );
}
