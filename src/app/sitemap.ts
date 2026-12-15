import type { MetadataRoute } from 'next';
import seed from '@seed/seed-data.json';
export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
  return ['', '/campus-tour', '/departments', '/facilities', '/placements', '/admissions', ...seed.departments.map(d => `/departments/${d.slug}`)].map(p => ({ url: `${base}${p}`, changeFrequency: 'weekly' as const }));
}
