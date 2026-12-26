'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/** Entry point: send signed-in users to the dashboard, everyone else to login. */
export default function AdminIndex() {
  const router = useRouter();
  useEffect(() => {
    // The dashboard verifies the HttpOnly session cookie and bounces to the
    // login page when there is none.
    router.replace('/admin/dashboard/');
  }, [router]);
  return (
    <main className="min-h-screen flex items-center justify-center bg-sand-100">
      <span className="text-ocean-600 font-bold text-sm">…</span>
    </main>
  );
}
