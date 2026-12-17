'use client';

import Link from 'next/link';
import React, { useCallback, useEffect, useState } from 'react';
import ClientViewerModal from '@/components/clients/ClientViewerModal';
import {
  ConfirmDialog,
  MuiLinearProgress,
  MuiPagination,
  MuiTextField,
} from '@/components/ui/MuiPrimitives';
import { apiClient } from '@/lib/api-client';
import type { ClientModel } from '@/server/domain/models';

const PAGE_LIMIT = 10;

export default function ClientsPage() {
  const [nameFilter, setNameFilter] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [clients, setClients] = useState<ClientModel[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedClient, setSelectedClient] = useState<ClientModel | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null);

  const fetchClients = useCallback(async (query: string, nextPage: number) => {
    setIsLoading(true);
    try {
      const zeroBasedPage = Math.max(0, nextPage - 1);
      const res =
        query.trim() !== ''
          ? await apiClient.clients.getFiltered(query, zeroBasedPage, PAGE_LIMIT)
          : await apiClient.clients.getAll(zeroBasedPage, PAGE_LIMIT);

      setClients(res.result);
      setTotal(res.pagination.total);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchClients(nameFilter, page);
    }, 150);
    return () => clearTimeout(timer);
  }, [nameFilter, page, fetchClients]);

  const handleConfirmDelete = async () => {
    if (!deleteTargetId) {
      return;
    }
    const target = deleteTargetId;
    setDeleteTargetId(null);
    setIsLoading(true);
    try {
      await apiClient.clients.delete(target);
      await fetchClients(nameFilter, page);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <ClientViewerModal
        client={selectedClient}
        open={selectedClient !== null}
        onClose={() => setSelectedClient(null)}
      />

      <ConfirmDialog
        open={deleteTargetId !== null}
        message="¿Desea eliminar el cliente?"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTargetId(null)}
      />

      <div className="mui-paper mt-2">
        <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-12">
          <div className="sm:col-span-4 sm:col-start-5">
            <MuiTextField
              id="filter_client_name"
              name="name"
              label="Nombre"
              value={nameFilter}
              onChange={(val) => {
                setNameFilter(val);
                setPage(1);
              }}
            />
          </div>
        </div>

        {isLoading ? (
          <div className="px-4 py-6">
            <MuiLinearProgress />
          </div>
        ) : clients.length === 0 ? (
          <div className="flex items-center gap-4 px-4 py-5 text-black/75">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#bdbdbd] text-white">
              <i className="material-icons">person</i>
            </div>
            <span className="text-sm">No se encuentran clientes</span>
          </div>
        ) : (
          <ul className="divide-y divide-black/8">
            {clients.map((client) => (
              <li
                key={client.id}
                onClick={() => setSelectedClient(client)}
                className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-black/[0.04]"
              >
                <div className="flex min-w-0 items-center gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#bdbdbd] text-white">
                    <i className="material-icons">person</i>
                  </div>
                  <p className="truncate text-sm text-black/85">
                    Sr/a: {client.name} - tel: {client.tel ?? '-'} - dirección:{' '}
                    {client.direction ?? '-'}
                  </p>
                </div>

                <div
                  className="flex shrink-0 items-center gap-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Link
                    href={`/clients/${client.id}`}
                    aria-label={`Editar ${client.name}`}
                    className="flex h-9 w-9 items-center justify-center rounded-full text-black/60 hover:bg-black/8"
                  >
                    <i className="material-icons">edit</i>
                  </Link>
                  <button
                    type="button"
                    aria-label={`Eliminar ${client.name}`}
                    onClick={() => setDeleteTargetId(client.id)}
                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full hover:bg-black/8"
                  >
                    <i className="material-icons text-red-600">delete</i>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <MuiPagination page={page} total={total} limit={PAGE_LIMIT} onChange={setPage} />
      </div>
    </>
  );
}
