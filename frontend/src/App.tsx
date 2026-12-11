import { useEffect, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';
import type { Session } from '@supabase/supabase-js';
import { AuthLanding } from './components/AuthLanding';
import { BrandMark } from './components/BrandMark';
import { TodoWorkspace } from './components/TodoWorkspace';
import { supabase } from './lib/supabase';

export function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    let mounted = true;

    void supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      if (data.session?.access_token) {
        void supabase.realtime.setAuth(data.session.access_token);
      }
      setAuthReady(true);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      if (nextSession?.access_token) {
        void supabase.realtime.setAuth(nextSession.access_token);
      }
      setAuthReady(true);
    });

    const urlListenerPromise = Capacitor.isNativePlatform()
      ? CapacitorApp.addListener('appUrlOpen', async ({ url }) => {
          if (!url.startsWith('com.cheyyirababu.app://auth/callback')) return;
          try {
            const code = new URL(url).searchParams.get('code');
            if (code) {
              await supabase.auth.exchangeCodeForSession(code);
            }
          } finally {
            try {
              await Browser.close();
            } catch {
              // Ignore if Custom Tab is already closed
            }
          }
        })
      : null;

    return () => {
      mounted = false;
      subscription.unsubscribe();
      void urlListenerPromise?.then((listener) => listener.remove());
    };
  }, []);

  if (!authReady) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-[#09090B] text-zinc-300">
        <BrandMark size="lg" />
        <p className="font-mono text-xs tracking-widest text-zinc-500 uppercase">
          Initializing Ledger...
        </p>
      </div>
    );
  }

  if (!session?.user) {
    return <AuthLanding />;
  }

  return <TodoWorkspace key={session.user.id} user={session.user} />;
}

export default App;
