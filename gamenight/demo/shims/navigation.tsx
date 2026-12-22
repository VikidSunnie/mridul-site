import { useSyncExternalStore } from 'react';
/** In-memory stand-in for next/navigation, so the demo runs from one HTML file in any folder or frame. */
let url = '/';
const subs = new Set<() => void>();
const go = (to: string) => { url = to; subs.forEach((f) => f()); scrollTo(0, 0); };
const router = { push: go, replace: go, back: () => go('/'), forward() {}, refresh() {}, prefetch() {} };
const useUrl = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => url);
const cache = new Map<string, URLSearchParams>();
export const useRouter = () => router;
export const usePathname = () => useUrl().split('?')[0];
export const useSearchParams = () => { const q = useUrl().split('?')[1] ?? ''; if (!cache.has(q)) cache.set(q, new URLSearchParams(q)); return cache.get(q)!; };
export { useUrl };
