'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { browserClient } from '@/lib/supabase/browser';
import { supabaseConfigured } from '@/lib/supabase/config';

export default function Login() {
  const router = useRouter();
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  if (!supabaseConfigured()) return <div className="grid min-h-screen place-items-center bg-navy-950 p-6 text-white"><p className="max-w-md text-center">The management portal needs a Supabase project. Set the variables in <code>.env.local</code> (see <code>.env.example</code>) and apply the migrations.</p></div>;
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setErr('');
    const fd = new FormData(e.currentTarget);
    const { error } = await browserClient().auth.signInWithPassword({ email: String(fd.get('email')), password: String(fd.get('password')) });
    setBusy(false);
    if (error) setErr('Incorrect email or password.'); else { router.replace('/admin'); router.refresh(); }
  }
  return (
    <main className="grid min-h-screen place-items-center bg-navy-950 p-6">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-xl">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-500">Staff only</p>
        <h1 className="mt-1 text-2xl font-bold">Management portal</h1>
        <label className="mt-6 block text-sm font-medium">Email<input name="email" type="email" required autoComplete="username" className="mt-1 w-full rounded-xl border border-slate-300 px-4 py-3" /></label>
        <label className="mt-4 block text-sm font-medium">Password<input name="password" type="password" required autoComplete="current-password" className="mt-1 w-full rounded-xl border border-slate-300 px-4 py-3" /></label>
        {err && <p role="alert" className="mt-3 text-sm text-red-700">{err}</p>}
        <button disabled={busy} className="mt-6 w-full rounded-full bg-navy-900 py-3 text-sm font-semibold text-white disabled:opacity-60">{busy ? 'Signing in…' : 'Sign in'}</button>
        <p className="mt-4 text-xs text-slate-500">Accounts are created by the Super Admin. There is no public sign-up.</p>
      </form>
    </main>
  );
}
