import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { forbidden, redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import {
  getCookieSettings,
  getAnnouncementSettings,
  getOverview,
  isAdminEmail,
  listCampaigns,
  listPendingFlags,
  listUsers,
  listWelcomeHistory,
  newsletterAudience,
} from '@/lib/admin';
import AdminPanel from '@/components/admin/AdminPanel';

export const metadata: Metadata = {
  title: 'Admin — intCP',
  description: 'intCP owner admin panel.',
  robots: { index: false, follow: false },
};

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Server-side gate: guests go to /login?next=/admin; signed-in
 * non-admins get no admin content at all. Admin identity comes only
 * from the server env allowlist (lib/admin.ts) and fails closed.
 */
export default async function AdminPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    redirect('/login?next=%2Fadmin');
  }

  const email = session.user.email.trim().toLowerCase();
  if (!isAdminEmail(email)) {
    console.error("[admin-authz] denied status=403 reason=forbidden_page");
    // True HTTP 403 with the generic forbidden page (app/forbidden.tsx).
    // Nothing about admin setup is ever shown to a non-admin.
    forbidden();
  }

  let data: Awaited<ReturnType<typeof loadAdminData>> | null = null;
  try {
    data = await loadAdminData();
  } catch {
    data = null;
  }
  if (!data) {
    return (
      <div className="mx-auto w-full max-w-[640px] px-4 py-16 sm:px-6">
        <div className="docs-card p-6 sm:p-8">
          <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-ink">Admin data unavailable</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted-80">
            The database could not be read just now. No changes were made.
          </p>
        </div>
      </div>
    );
  }
  const { overview, users, welcome, flags, campaigns, cookieSettings, announcementSettings, audience } = data;
  return (
    <AdminPanel
      ownId={session.user.id}
      ownEmail={email}
      overview={overview}
      users={users}
      welcome={welcome}
      flags={flags}
      campaigns={campaigns}
      cookieSettings={cookieSettings}
      announcementSettings={announcementSettings}
      audienceCount={audience.length}
    />
  );
}

async function loadAdminData() {
  const [overview, users, welcome, flags, campaigns, cookieSettings, announcementSettings, audience] = await Promise.all([
    getOverview(),
    listUsers(),
    listWelcomeHistory(),
    listPendingFlags(),
    listCampaigns(),
    getCookieSettings(),
    getAnnouncementSettings(),
    newsletterAudience(),
  ]);
  return { overview, users, welcome, flags, campaigns, cookieSettings, announcementSettings, audience };
}
