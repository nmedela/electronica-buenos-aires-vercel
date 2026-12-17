'use client';

import Link from 'next/link';
import React, { useState } from 'react';
import {
  ConfirmDialog,
  MuiButton,
  MuiDialog,
} from '@/components/ui/MuiPrimitives';
import FormWorkOrder from '@/components/workorders/FormWorkOrder';
import { apiClient } from '@/lib/api-client';
import { findEquipmentTitle, findStatusMeta } from '@/lib/catalogs';
import type { WorkOrderModel } from '@/server/domain/models';

interface ListWorkOrderProps {
  workOrders: WorkOrderModel[];
  onRefresh: () => void;
}

export default function ListWorkOrder({ workOrders, onRefresh }: ListWorkOrderProps) {
  const [selectedWoId, setSelectedWoId] = useState<number | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleConfirmDelete = async () => {
    if (!deleteTargetId) {
      return;
    }
    setDeleting(true);
    try {
      await apiClient.workOrders.delete(deleteTargetId);
      setDeleteTargetId(null);
      onRefresh();
    } finally {
      setDeleting(false);
    }
  };

  if (workOrders.length === 0) {
    return (
      <div className="flex items-center gap-4 px-4 py-5 text-black/75">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-black/15 text-white">
          <i className="material-icons">search</i>
        </div>
        <span className="text-sm">No se encuentran órdenes de trabajo</span>
      </div>
    );
  }

  return (
    <>
      <MuiDialog
        open={selectedWoId !== null}
        title="Orden de trabajo"
        onClose={() => setSelectedWoId(null)}
        maxWidth="lg"
        actions={
          <>
            {selectedWoId && (
              <Link href={`/lector/${selectedWoId}`}>
                <MuiButton variant="text" color="primary">
                  Ver pdf
                </MuiButton>
              </Link>
            )}
            <MuiButton variant="text" color="primary" onClick={() => setSelectedWoId(null)}>
              Cerrar
            </MuiButton>
          </>
        }
      >
        {selectedWoId !== null && (
          <FormWorkOrder
            isNew={false}
            workOrderId={selectedWoId}
            onSuccess={() => {
              setSelectedWoId(null);
              onRefresh();
            }}
          />
        )}
      </MuiDialog>

      <ConfirmDialog
        open={deleteTargetId !== null}
        message="¿Desea eliminar esta orden de trabajo?"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTargetId(null)}
      />

      <ul className="divide-y divide-black/8">
        {workOrders.map((wo) => {
          const statusMeta = findStatusMeta(wo.last_status);
          const equipmentTitle = findEquipmentTitle(wo.equipment_id);
          return (
            <li
              key={wo.id}
              onClick={() => setSelectedWoId(wo.id)}
              className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-black/[0.04]"
            >
              <div className="flex min-w-0 items-center gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#bdbdbd]">
                  <i className="material-icons" style={{ color: statusMeta.color }}>
                    {statusMeta.icon}
                  </i>
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-black/85">
                    {wo.code} - {wo.client_name ?? 'Sin cliente'} $
                    {wo.final_amount !== null ? wo.final_amount : '-'}
                  </p>
                  <p className="truncate text-xs text-black/60">
                    {equipmentTitle} {wo.brand ?? ''} - {wo.failure ?? ''}
                  </p>
                </div>
              </div>

              <div
                className="flex shrink-0 items-center gap-1"
                onClick={(e) => e.stopPropagation()}
              >
                <Link
                  href={`/lector/${wo.id}`}
                  aria-label={`Ver PDF de ${wo.code}`}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-gray-500 hover:bg-black/8"
                >
                  <i className="material-icons">image_search</i>
                </Link>
                <button
                  type="button"
                  disabled={deleting}
                  aria-label={`Eliminar ${wo.code}`}
                  onClick={() => setDeleteTargetId(wo.id)}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full hover:bg-black/8 disabled:opacity-40"
                >
                  <i className="material-icons text-red-600">delete</i>
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
