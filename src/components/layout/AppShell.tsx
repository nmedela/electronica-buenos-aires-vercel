'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import React, { useMemo, useState } from 'react';
import { apiClient } from '@/lib/api-client';

interface NavItem {
  title: string;
  icon: string;
  href: string;
  matchPrefix: string;
}

const NAV_ITEMS: NavItem[] = [
  { title: 'Nueva OT', icon: 'note_add', href: '/wo/new/-1', matchPrefix: '/wo/new' },
  { title: 'Ordenes de trabajo', icon: 'library_books', href: '/wo', matchPrefix: '/wo' },
  { title: 'Clientes', icon: 'people', href: '/clients', matchPrefix: '/clients' },
  { title: 'Movimientos', icon: 'multiple_stop', href: '/movements', matchPrefix: '/movements' },
  { title: 'Entregas / Retiros', icon: 'local_shipping', href: '/logistics', matchPrefix: '/logistics' },
];

function resolvePageTitle(pathname: string): string {
  if (pathname.startsWith('/wo/new')) {
    return 'Nueva OT';
  }
  if (pathname.startsWith('/wo')) {
    return 'Ordenes de trabajo';
  }
  if (pathname.startsWith('/clients')) {
    return 'Clientes';
  }
  if (pathname.startsWith('/movements')) {
    return 'Movimientos';
  }
  if (pathname.startsWith('/logistics')) {
    return 'Entregas / Retiros';
  }
  if (pathname.startsWith('/lector')) {
    return 'Visor PDF';
  }
  if (pathname.startsWith('/login')) {
    return 'Electrónica Buenos Aires';
  }
  return '';
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? '/';
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const pageTitle = useMemo(() => resolvePageTitle(pathname), [pathname]);

  const handleLogout = async () => {
    setDrawerOpen(false);
    try {
      await apiClient.auth.logout();
    } catch {
      // Ignore logout network error and redirect to login regardless
    }
    router.push('/login');
  };

  return (
    <div className="flex min-h-screen bg-[#fafafa]">
      {/* Fixed MUI v4 style AppBar (#0f2174) */}
      <header
        className={`mui-appbar-shadow fixed top-0 z-30 flex h-16 items-center bg-[#0f2174] px-4 text-white transition-all duration-200 ${
          drawerOpen ? 'left-0 w-full md:left-[240px] md:w-[calc(100%-240px)]' : 'left-0 w-full'
        }`}
      >
        {!drawerOpen && (
          <button
            type="button"
            aria-label="Abrir menú"
            onClick={() => setDrawerOpen(true)}
            className="mr-4 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full hover:bg-white/10"
          >
            <i className="material-icons">menu</i>
          </button>
        )}

        <h1 className="flex-1 truncate text-xl font-medium tracking-wide">{pageTitle}</h1>

        <span className="text-xs text-gray-300">v1.0.0</span>
      </header>

      {/* Mobile backdrop when drawer is open */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/30 md:hidden"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      {/* Persistent Left Drawer (240px, matching MUI v4 PersistentDrawerLeft) */}
      <aside
        className={`fixed top-0 left-0 z-40 h-full w-[240px] border-r border-black/12 bg-white transition-transform duration-200 ${
          drawerOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-end border-b border-black/12 px-2">
          <button
            type="button"
            aria-label="Cerrar menú"
            onClick={() => setDrawerOpen(false)}
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-black/60 hover:bg-black/5"
          >
            <i className="material-icons">chevron_left</i>
          </button>
        </div>

        <nav className="py-2">
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.matchPrefix === '/wo'
                ? pathname === '/wo'
                : pathname.startsWith(item.matchPrefix);

            return (
              <Link
                key={item.title}
                href={item.href}
                onClick={() => setDrawerOpen(false)}
                className={`flex items-center gap-6 px-4 py-3 text-sm transition-colors ${
                  isActive
                    ? 'bg-black/[0.08] font-medium text-[#0f2174]'
                    : 'text-black/85 hover:bg-black/[0.04]'
                }`}
              >
                <i className="material-icons text-black/55">{item.icon}</i>
                <span>{item.title}</span>
              </Link>
            );
          })}

          <div className="my-2 border-t border-black/12" />

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full cursor-pointer items-center gap-6 px-4 py-3 text-left text-sm text-black/85 transition-colors hover:bg-black/[0.04]"
          >
            <i className="material-icons text-black/55">close</i>
            <span>Cerrar sesión</span>
          </button>
        </nav>
      </aside>

      {/* Main content area */}
      <main
        className={`w-full flex-1 px-4 pt-20 pb-8 transition-all duration-200 sm:px-6 ${
          drawerOpen ? 'md:ml-[240px]' : 'ml-0'
        }`}
      >
        {children}
      </main>
    </div>
  );
}
