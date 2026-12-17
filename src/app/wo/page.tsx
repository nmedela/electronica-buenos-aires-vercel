'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  MuiLinearProgress,
  MuiPagination,
  MuiSelect,
  MuiTextField,
} from '@/components/ui/MuiPrimitives';
import ListWorkOrder from '@/components/workorders/ListWorkOrder';
import { apiClient } from '@/lib/api-client';
import { STATUS_FILTER_OPTIONS } from '@/lib/catalogs';
import type { WorkOrderModel } from '@/server/domain/models';

const PAGE_LIMIT = 10;

export default function WorkOrdersPage() {
  const [statusFilter, setStatusFilter] = useState<number>(-1);
  const [brandFilter, setBrandFilter] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [total, setTotal] = useState<number>(0);
  const [workOrders, setWorkOrders] = useState<WorkOrderModel[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const fetchWorkOrders = useCallback(
    async (nextStatus: number, nextBrand: string, nextPage: number) => {
      setIsLoading(true);
      try {
        const zeroBasedPage = Math.max(0, nextPage - 1);
        const hasFilter = nextStatus !== -1 || nextBrand.trim() !== '';
        const res = hasFilter
          ? await apiClient.workOrders.getFiltered(
              nextStatus,
              nextBrand,
              zeroBasedPage,
              PAGE_LIMIT,
            )
          : await apiClient.workOrders.getAll(zeroBasedPage, PAGE_LIMIT);

        setWorkOrders(res.result);
        setTotal(res.pagination.total);
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchWorkOrders(statusFilter, brandFilter, page);
    }, 150);
    return () => clearTimeout(timer);
  }, [statusFilter, brandFilter, page, fetchWorkOrders]);

  return (
    <div className="mui-paper mt-2">
      <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-12">
        <div className="sm:col-span-4 sm:col-start-3">
          <MuiSelect
            id="filter_status"
            name="last_status"
            label="Estado"
            value={statusFilter}
            options={STATUS_FILTER_OPTIONS.map((st) => ({
              value: st.id,
              label: st.title,
            }))}
            onChange={(val) => {
              setStatusFilter(Number(val));
              setPage(1);
            }}
          />
        </div>

        <div className="sm:col-span-4">
          <MuiTextField
            id="filter_brand"
            name="brand"
            label="Marca"
            value={brandFilter}
            onChange={(val) => {
              setBrandFilter(val);
              setPage(1);
            }}
          />
        </div>
      </div>

      {isLoading ? (
        <div className="px-4 py-6">
          <MuiLinearProgress />
        </div>
      ) : (
        <ListWorkOrder
          workOrders={workOrders}
          onRefresh={() => fetchWorkOrders(statusFilter, brandFilter, page)}
        />
      )}

      <MuiPagination page={page} total={total} limit={PAGE_LIMIT} onChange={setPage} />
    </div>
  );
}
