import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'Munim', description: 'Audit and GST workspace with a ledger analyser. Demo data only.' };
export default function RootLayout({ children }: { children: React.ReactNode }) { return <html lang="en"><body>{children}</body></html>; }
