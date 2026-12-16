import type { Metadata, Viewport } from 'next';
import './globals.css';

const site = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: 'Gnanamani College of Technology, Namakkal', template: '%s · Gnanamani College of Technology' },
  description: 'Autonomous engineering and technology college in Namakkal, Tamil Nadu. NAAC A grade, NBA-accredited programmes, explore the campus in 3D and enquire for admission.',
  openGraph: { type: 'website', siteName: 'Gnanamani College of Technology', images: ['/media/hero-poster.jpg'] },
};
export const viewport: Viewport = { themeColor: '#0b2148' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const ld = { '@context': 'https://schema.org', '@type': 'CollegeOrUniversity', name: 'Gnanamani College of Technology', foundingDate: '2006',
    address: { '@type': 'PostalAddress', streetAddress: 'NH-7, A.K. Samuthiram, Pachal PO', addressLocality: 'Namakkal', postalCode: '637018', addressRegion: 'Tamil Nadu', addressCountry: 'IN' } };
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Runs before first paint: applies the saved colour theme (default Midnight Magenta), enables reveal animations, skips the intro for returning/reduced-motion visitors,
            and turns on SVG refraction for liquid glass only in Chromium (Safari/Firefox ignore url() backdrop filters). */}
        <script dangerouslySetInnerHTML={{ __html: `(function(){var d=document.documentElement;d.classList.add('js');try{var th=localStorage.getItem('gct-theme');d.dataset.theme=/^(midnight|graphite|mint|classic)$/.test(th||'')?th:'midnight';}catch(e){d.dataset.theme='midnight';}try{var u=navigator.userAgent;if(/Chrome\\//.test(u)&&!/Firefox|FxiOS/.test(u))d.classList.add('lg-svg');if(matchMedia('(prefers-reduced-motion: reduce)').matches||sessionStorage.getItem('gct-intro')||/[?&]nointro/.test(location.search)||location.pathname!=='/')d.dataset.intro='skip';}catch(e){}})();` }} />
      </head>
      <body>
        <svg aria-hidden width="0" height="0" style={{ position: 'absolute' }}>
          <filter id="lg-distort" x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.006 0.009" numOctaves="2" seed="11" result="noise" />
            <feGaussianBlur in="noise" stdDeviation="2.5" result="soft" />
            <feDisplacementMap in="SourceGraphic" in2="soft" scale="55" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:px-4 focus:py-2">Skip to content</a>
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      </body>
    </html>
  );
}
