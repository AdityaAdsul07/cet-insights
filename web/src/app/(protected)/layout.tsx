import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { AppShell } from '@/components/AppShell';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { DEV_PREVIEW_COOKIE, isSupabaseConfigured } from '@/lib/supabase/config';

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const configured = isSupabaseConfigured();

  if (!configured) {
    const cookieStore = await cookies();
    const isDevCookie =
      process.env.NODE_ENV === 'development' &&
      cookieStore.get(DEV_PREVIEW_COOKIE)?.value === '1';

    if (!isDevCookie) {
      redirect('/login');
    }

    return (
      <AppShell userEmail="dev-student@local" isDevPreview={true}>
        {children}
      </AppShell>
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    redirect('/login');
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  return (
    <AppShell userEmail={user.email ?? null} isDevPreview={false}>
      {children}
    </AppShell>
  );
}
