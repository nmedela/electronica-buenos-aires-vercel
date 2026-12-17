'use client';

import { useRouter } from 'next/navigation';
import React, { useCallback, useEffect, useState } from 'react';
import {
  MuiButton,
  MuiDialog,
  MuiLinearProgress,
} from '@/components/ui/MuiPrimitives';
import ListWorkOrder from '@/components/workorders/ListWorkOrder';
import { apiClient } from '@/lib/api-client';
import type { WorkOrderModel } from '@/server/domain/models';

export interface ClientSummary {
  id: number;
  name: string | null;
  tel?: string | null;
  tel2?: string | null;
  mail?: string | null;
  mail2?: string | null;
  direction?: string | null;
  location?: string | null;
}

export default function ClientViewerModal({
  client,
  open,
  onClose,
}: {
  client: ClientSummary | null;
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [workOrders, setWorkOrders] = useState<WorkOrderModel[]>([]);
  const [loading, setLoading] = useState(false);

  const clientId = client?.id ?? null;

  const loadOrders = useCallback(async (targetClientId: number) => {
    setLoading(true);
    try {
      const res = await apiClient.workOrders.getByClient(targetClientId);
      setWorkOrders(res.result);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open || !clientId) {
      return;
    }
    let active = true;
    apiClient.workOrders
      .getByClient(clientId)
      .then((res) => {
        if (active) {
          setWorkOrders(res.result);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [open, clientId]);

  const handleCloseModal = () => {
    setWorkOrders([]);
    setLoading(false);
    onClose();
  };

  const mapsQuery = encodeURIComponent(
    `${client?.direction ?? ''} ${client?.location ?? ''}`.trim(),
  );

  return (
    <MuiDialog
      open={open && client !== null}
      title={`Cliente ${client?.name ?? ''}`}
      onClose={handleCloseModal}
      maxWidth="md"
      actions={
        <>
          {client && (
            <MuiButton
              variant="text"
              color="primary"
              onClick={() => {
                handleCloseModal();
                router.push(`/wo/new/${client.id}`);
              }}
            >
              Nueva Orden
            </MuiButton>
          )}
          <MuiButton variant="text" color="primary" onClick={handleCloseModal}>
            Cerrar
          </MuiButton>
        </>
      }
    >
      {client && (
        <div className="space-y-3 text-sm text-black/80">
          <div className="space-y-1">
            <p>
              <b>Tel: </b>
              {client.tel ? (
                <a className="text-[#3f51b5] hover:underline" href={`tel:${client.tel}`}>
                  {client.tel}
                </a>
              ) : (
                '-'
              )}
            </p>
            <p>
              <b>Tel 2: </b>
              {client.tel2 ? (
                <a className="text-[#3f51b5] hover:underline" href={`tel:${client.tel2}`}>
                  {client.tel2}
                </a>
              ) : (
                '-'
              )}
            </p>
          </div>

          <div className="space-y-1">
            <p>
              <b>Mail: </b>
              {client.mail ? (
                <a className="text-[#3f51b5] hover:underline" href={`mailto:${client.mail}`}>
                  {client.mail}
                </a>
              ) : (
                '-'
              )}
            </p>
            <p>
              <b>Mail 2: </b>
              {client.mail2 ? (
                <a className="text-[#3f51b5] hover:underline" href={`mailto:${client.mail2}`}>
                  {client.mail2}
                </a>
              ) : (
                '-'
              )}
            </p>
          </div>

          <p>
            <b>Dirección: </b>
            {mapsQuery ? (
              <a
                className="text-[#3f51b5] hover:underline"
                target="_blank"
                rel="noopener noreferrer"
                href={`https://maps.google.com/?q=${mapsQuery}`}
              >
                {client.direction ?? ''} {client.location ? `- ${client.location}` : ''}
              </a>
            ) : (
              '-'
            )}
          </p>

          <hr className="border-black/10" />

          {loading ? (
            <MuiLinearProgress />
          ) : (
            <ListWorkOrder workOrders={workOrders} onRefresh={() => loadOrders(client.id)} />
          )}
        </div>
      )}
    </MuiDialog>
  );
}
