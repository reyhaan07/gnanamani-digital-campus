import type { Metadata, Viewport } from 'next';
import './globals.css';

const site = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: 'Gnanamani College of Technology, Namakkal', template: '%s · Gnanamani College of Technology' },
  description: 'Autonomous engineering and technology college in Namakkal, Tamil Nadu. NAAC A grade, NBA-accredited programmes, explore the campus in 3D and enquire for admission.',
  openGraph: { type: 'website', siteName: 'Gnanamani College of Technology', images: ['/media/hero-poster.jpg'] },
};
export const viewport: Viewport = { themeColor: '#071631' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const ld = { '@context': 'https://schema.org', '@type': 'CollegeOrUniversity', name: 'Gnanamani College of Technology', foundingDate: '2006',
    address: { '@type': 'PostalAddress', streetAddress: 'NH-7, A.K. Samuthiram, Pachal PO', addressLocality: 'Namakkal', postalCode: '637018', addressRegion: 'Tamil Nadu', addressCountry: 'IN' } };
  return (
    <html lang="en">
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:px-4 focus:py-2">Skip to content</a>
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      </body>
    </html>
  );
}
