import type { Metadata } from 'next';
import { Roboto } from 'next/font/google';
import './globals.css';
import AppShell from '@/components/layout/AppShell';

const roboto = Roboto({
  subsets: ['latin'],
  weight: ['300', '400', '500', '700'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'OT Electronica Buenos Aires',
  description: 'Gestión de órdenes de trabajo, clientes, logística y movimientos',
  icons: {
    icon: '/empresa.ico',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={roboto.className}>
      <head>
        {/* Material Icons font to preserve the classic Material UI v4 iconography */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/icon?family=Material+Icons"
        />
      </head>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
