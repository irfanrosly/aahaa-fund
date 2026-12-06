import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Family Collection Ledger',
  description: 'Monthly family collection tracker with private RLS',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-[#F8FAFC] text-slate-900 antialiased">{children}</body>
    </html>
  );
}
