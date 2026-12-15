import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';

/** Refreshes the Supabase session and keeps /admin/* behind login. RLS still protects data if this is bypassed. */
export async function middleware(req: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const res = NextResponse.next({ request: req });
  if (!url || !key) return res;                                   // portal shows a "not configured" notice
  const supabase = createServerClient(url, key, { cookies: {
    getAll: () => req.cookies.getAll(),
    setAll: (list: { name: string; value: string; options: CookieOptions }[]) => list.forEach(({ name, value, options }) => res.cookies.set(name, value, options)),
  } });
  const { data: { user } } = await supabase.auth.getUser();
  const isLogin = req.nextUrl.pathname.startsWith('/admin/login');
  if (!user && !isLogin) return NextResponse.redirect(new URL('/admin/login', req.url));
  if (user && isLogin) return NextResponse.redirect(new URL('/admin', req.url));
  return res;
}
export const config = { matcher: ['/admin/:path*'] };
