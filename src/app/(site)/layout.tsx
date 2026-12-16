import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import GlobalFx from '@/components/fx/GlobalFx';
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (<><SiteHeader /><main id="main">{children}</main><SiteFooter /><GlobalFx /></>);
}
