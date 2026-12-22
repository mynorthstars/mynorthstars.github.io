'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/** Entry point: send signed-in users to the dashboard, everyone else to login. */
export default function AdminIndex() {
  const router = useRouter();
  useEffect(() => {
    const token = localStorage.getItem('ns_admin_token');
    router.replace(token ? '/admin/dashboard/' : '/admin/login/');
  }, [router]);
  return (
    <main className="min-h-screen flex items-center justify-center bg-sand-100">
      <span className="text-ocean-600 font-bold text-sm">…</span>
    </main>
  );
}
