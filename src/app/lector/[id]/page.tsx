'use client';

import dynamic from 'next/dynamic';
import { useParams, useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { MuiButton, MuiLinearProgress } from '@/components/ui/MuiPrimitives';
import { apiClient, ApiClientError } from '@/lib/api-client';
import type { ClientModel, WorkOrderModel } from '@/server/domain/models';

const WorkOrderPdfViewer = dynamic(
  () => import('@/components/pdf/WorkOrderPdfDocument'),
  {
    ssr: false,
    loading: () => (
      <div className="mui-paper p-6">
        <MuiLinearProgress />
      </div>
    ),
  },
);

export default function PdfViewerPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const woId = Number(params?.id);
  const isValidWoId = Number.isInteger(woId) && woId > 0;

  const [wo, setWo] = useState<WorkOrderModel | null>(null);
  const [client, setClient] = useState<ClientModel | null>(null);
  const [error, setError] = useState<string>(isValidWoId ? '' : 'ID de orden de trabajo inválido');
  const [loading, setLoading] = useState<boolean>(isValidWoId);

  useEffect(() => {
    if (!isValidWoId) {
      return;
    }

    let active = true;
    async function loadData() {
      try {
        const woRes = await apiClient.workOrders.getById(woId);
        const loadedWo = woRes.result[0];
        if (!active || !loadedWo) {
          setError('Orden de trabajo no encontrada');
          return;
        }
        setWo(loadedWo);

        const clientRes = await apiClient.clients.getById(loadedWo.client_id);
        const loadedClient = clientRes[0];
        if (!active || !loadedClient) {
          setError('Cliente no encontrado');
          return;
        }
        setClient(loadedClient);
      } catch (err) {
        if (active) {
          setError(err instanceof ApiClientError ? err.message : 'Error al cargar la boleta');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadData();
    return () => {
      active = false;
    };
  }, [woId, isValidWoId]);

  if (loading) {
    return (
      <div className="mui-paper p-6">
        <p className="mb-3 text-sm text-black/70">Cargando boleta PDF...</p>
        <MuiLinearProgress />
      </div>
    );
  }

  if (error || !wo || !client) {
    return (
      <div className="mui-paper space-y-4 p-6">
        <p className="text-sm text-red-600">{error || 'No se pudieron cargar los datos'}</p>
        <MuiButton color="secondary" onClick={() => router.back()}>
          Volver
        </MuiButton>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <MuiButton variant="outlined" color="primary" onClick={() => router.back()}>
          Volver
        </MuiButton>
      </div>
      <WorkOrderPdfViewer wo={wo} client={client} />
    </div>
  );
}
