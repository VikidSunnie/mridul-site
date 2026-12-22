import { createRoot } from 'react-dom/client';
import { useUrl, usePathname } from './shims/navigation';
import { SiteHeader } from '@/components/site-header';
import { Toaster } from '@/components/ui/toaster';
import Home from '@/app/page';
import End from '@/app/tournament/end/page';
import Spotlight from '@/app/play/spotlight/page';
import Impostor from '@/app/play/the-impostor/page';
import LinkUp from '@/app/play/link-up/page';
import Masquerade from '@/app/play/the-masquerade/page';
import Truth from '@/app/play/truth-or-connoisseur/page';
import Lightning from '@/app/play/lightning-round/page';
import Portrait from '@/app/play/mystery-portrait/page';
import AgainstTime from '@/app/play/against-time/page';
import Heist from '@/app/play/the-heist/page';

const PAGES: Record<string, React.ComponentType> = {
  '/': Home, '/tournament/end': End, '/play/spotlight': Spotlight, '/play/the-impostor': Impostor, '/play/link-up': LinkUp,
  '/play/the-masquerade': Masquerade, '/play/truth-or-connoisseur': Truth, '/play/lightning-round': Lightning,
  '/play/mystery-portrait': Portrait, '/play/against-time': AgainstTime, '/play/the-heist': Heist,
};
function App() {
  useUrl();
  const path = usePathname();
  const Page = PAGES[path] ?? Home;
  return <><SiteHeader /><Page key={path} /><Toaster /></>;
}
createRoot(document.getElementById('root')!).render(<App />);
