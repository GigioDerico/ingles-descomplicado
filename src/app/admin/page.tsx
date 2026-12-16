import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { AdminPanel } from '@/components/AdminPanel';
import {
  ADMIN_COOKIE_NAME,
  isAdminConfigured,
  verifySessionToken,
} from '@/lib/admin-auth';
import { getRuntimeSettings } from '@/lib/runtime-settings';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Painel Operacional · Inglês Descomplicado',
  robots: { index: false, follow: false },
};

/**
 * Server entry point for the password-protected /admin operational panel.
 */
export default async function AdminPage() {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  const isAuthed = verifySessionToken(sessionToken);
  const adminConfigured = isAdminConfigured();
  const initialSettings = isAuthed ? await getRuntimeSettings() : null;

  return (
    <AdminPanel
      authenticated={isAuthed}
      initialSettings={initialSettings}
      adminConfigured={adminConfigured}
    />
  );
}
