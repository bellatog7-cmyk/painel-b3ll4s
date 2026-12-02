import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Painel B3LL4S', description: 'Acesso privado ao painel de demonstração' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}
