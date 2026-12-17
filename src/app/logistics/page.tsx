'use client';

import React, { useCallback, useEffect, useState } from 'react';
import ClientViewerModal, {
  type ClientSummary,
} from '@/components/clients/ClientViewerModal';
import {
  MuiLinearProgress,
  MuiTextField,
} from '@/components/ui/MuiPrimitives';
import { apiClient } from '@/lib/api-client';
import {
  inputDateToViewDate,
  todayInputDate,
  viewDateToInputDate,
} from '@/lib/catalogs';
import type { LogisticItemModel } from '@/server/domain/models';

type ShipmentKind = 'delivery' | 'pickup' | 'local';

interface LogisticDisplayEntry {
  kind: ShipmentKind;
  item: LogisticItemModel;
}

function classifyLogistics(
  items: LogisticItemModel[],
  selectedInputDate: string,
): LogisticDisplayEntry[] {
  const selectedViewDate = inputDateToViewDate(selectedInputDate);
  const entries: LogisticDisplayEntry[] = [];

  for (const item of items) {
    if (item.wo.is_delivery && item.wo.deliver_date === selectedViewDate) {
      entries.push({ kind: 'delivery', item });
    }
  }
  for (const item of items) {
    if (item.wo.is_pickup && item.wo.admission_date === selectedViewDate) {
      entries.push({ kind: 'pickup', item });
    }
  }
  for (const item of items) {
    if (!item.wo.is_pickup && !item.wo.is_delivery) {
      entries.push({ kind: 'local', item });
    }
  }

  return entries;
}

export default function LogisticsPage() {
  const [selectedDate, setSelectedDate] = useState<string>(todayInputDate());
  const [entries, setEntries] = useState<LogisticDisplayEntry[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedClient, setSelectedClient] = useState<ClientSummary | null>(null);

  const fetchLogistics = useCallback(async (sqlDate: string) => {
    setIsLoading(true);
    try {
      const items = await apiClient.workOrders.getLogistics(sqlDate);
      setEntries(classifyLogistics(items, sqlDate));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiClient.workOrders
      .getLogistics(selectedDate)
      .then((items) => {
        if (active) {
          setEntries(classifyLogistics(items, selectedDate));
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [selectedDate]);

  const handleDateChange = (nextDate: string) => {
    setIsLoading(true);
    setSelectedDate(nextDate);
  };

  const handleToggleCompleted = async (entry: LogisticDisplayEntry, checked: boolean) => {
    const wo = entry.item.wo;
    const nextPickedUp = entry.kind === 'pickup' ? checked : wo.picked_up;
    const nextDelivered = entry.kind === 'delivery' ? checked : wo.delivered;
    const dateChange = wo.deliver_date
      ? viewDateToInputDate(wo.deliver_date)
      : todayInputDate();

    await apiClient.workOrders.update(
      {
        id: wo.id,
        client_id: wo.client_id,
        admission_date: wo.admission_date ? viewDateToInputDate(wo.admission_date) : null,
        equipment_id: wo.equipment_id,
        brand: wo.brand,
        model: wo.model,
        serial_number: wo.serial_number,
        approximate_amount: wo.approximate_amount,
        failure: wo.failure,
        last_status: wo.last_status,
        last_observation: wo.last_observation,
        deliver_date: wo.deliver_date ? viewDateToInputDate(wo.deliver_date) : null,
        warranty: wo.warranty,
        final_amount: wo.final_amount,
        is_pickup: wo.is_pickup,
        picked_up: nextPickedUp,
        is_delivery: wo.is_delivery,
        delivered: nextDelivered,
      },
      dateChange,
    );

    await fetchLogistics(selectedDate);
  };

  return (
    <>
      <ClientViewerModal
        client={selectedClient}
        open={selectedClient !== null}
        onClose={() => setSelectedClient(null)}
      />

      <div className="mui-paper mt-2 p-4">
        <div className="mx-auto mb-4 max-w-xs">
          <MuiTextField
            id="logistic-date"
            name="date"
            label="Fecha de distribución"
            type="date"
            value={selectedDate}
            onChange={handleDateChange}
          />
        </div>

        {isLoading ? (
          <div className="py-6">
            <MuiLinearProgress />
          </div>
        ) : entries.length === 0 ? (
          <div className="flex items-center gap-4 px-2 py-5 text-black/75">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#bdbdbd] text-white">
              <i className="material-icons">search</i>
            </div>
            <span className="text-sm">No hay envíos para esta fecha</span>
          </div>
        ) : (
          <ul className="space-y-3">
            {entries.map((entry, idx) => {
              const { item, kind } = entry;
              const isCompleted =
                kind === 'delivery'
                  ? item.wo.delivered
                  : kind === 'pickup'
                    ? item.wo.picked_up
                    : false;
              const borderColor =
                kind === 'local' ? 'transparent' : isCompleted ? '#2e7d32' : '#ed6c02';
              const iconLetter = kind === 'delivery' ? 'E' : kind === 'pickup' ? 'R' : '';
              const iconColor =
                kind === 'delivery' ? '#1976d2' : kind === 'pickup' ? '#d32f2f' : '#757575';

              return (
                <li
                  key={`${kind}-${item.wo.id}-${idx}`}
                  onClick={() =>
                    setSelectedClient({
                      id: item.wo.client_id,
                      name: item.client_name,
                      tel: item.tel,
                      direction: item.direction,
                      location: item.location,
                    })
                  }
                  style={{ borderLeft: `5px solid ${borderColor}` }}
                  className="flex cursor-pointer items-center justify-between gap-3 rounded bg-white px-4 py-3 shadow-xs transition-colors hover:bg-black/[0.04]"
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e0e0e0]">
                      {iconLetter && (
                        <span
                          className="text-lg font-bold"
                          style={{ color: iconColor }}
                        >
                          {iconLetter}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-black/85">
                        Sr/a: {item.client_name ?? '-'} - tel: {item.tel ?? '-'} - dirección:{' '}
                        {item.direction ?? '-'}
                      </p>
                      <p className="truncate text-xs text-black/60">
                        Equipo: {item.wo.brand ?? '-'} - {item.wo.code}
                      </p>
                    </div>
                  </div>

                  <div onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={isCompleted}
                      disabled={kind === 'local'}
                      onChange={(e) => handleToggleCompleted(entry, e.target.checked)}
                      className="h-5 w-5 cursor-pointer disabled:cursor-not-allowed"
                      style={{ accentColor: borderColor }}
                      aria-label={`Marcar ${kind} completado`}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
