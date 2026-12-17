'use client';

import React, { useCallback, useEffect, useState } from 'react';
import ExpensePaymentModal from '@/components/movements/ExpensePaymentModal';
import {
  ConfirmDialog,
  MuiButton,
  MuiLinearProgress,
  MuiSelect,
} from '@/components/ui/MuiPrimitives';
import { apiClient } from '@/lib/api-client';
import { formatCurrencyAR } from '@/lib/catalogs';
import type { WorkOrderModel } from '@/server/domain/models';

const MONTHS = Array.from({ length: 12 }, (_, idx) => idx + 1);
const YEARS = Array.from({ length: 51 }, (_, idx) => 2020 + idx);

export default function MovementsPage() {
  const now = new Date();
  const [month, setMonth] = useState<number>(now.getMonth() + 1);
  const [year, setYear] = useState<number>(now.getFullYear());

  const [totalMount, setTotalMount] = useState<number>(0);
  const [totalMountMonth, setTotalMountMonth] = useState<number>(0);
  const [summaryLoading, setSummaryLoading] = useState<boolean>(true);

  const [monthAccordionOpen, setMonthAccordionOpen] = useState<boolean>(true);
  const [yearAccordionOpen, setYearAccordionOpen] = useState<boolean>(true);
  const [expenseModalOpen, setExpenseModalOpen] = useState<boolean>(false);

  // Unified movements table state (0-based page matching MUI TablePagination)
  const [page, setPage] = useState<number>(0);
  const [rowsPerPage, setRowsPerPage] = useState<number>(10);
  const [totalRows, setTotalRows] = useState<number>(0);
  const [movements, setMovements] = useState<WorkOrderModel[]>([]);
  const [tableLoading, setTableLoading] = useState<boolean>(true);

  const [deleteExpenseId, setDeleteExpenseId] = useState<number | null>(null);

  const loadSummary = useCallback(async (targetMonth: number, targetYear: number) => {
    setSummaryLoading(true);
    try {
      const [annualRes, monthlyRes] = await Promise.all([
        apiClient.workOrders.getTotalMount(targetYear),
        apiClient.workOrders.getTotalMountMonth(targetMonth, targetYear),
      ]);
      setTotalMount(annualRes[0]?.total_mount ?? 0);
      setTotalMountMonth(monthlyRes[0]?.total_mount_month ?? 0);
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  const loadMovements = useCallback(
    async (targetMonth: number, targetYear: number, targetPage: number, targetLimit: number) => {
      setTableLoading(true);
      try {
        const res = await apiClient.workOrders.getListMovements(
          targetMonth,
          targetYear,
          targetPage,
          targetLimit,
        );
        setMovements(res.result);
        setTotalRows(res.pagination.total);
      } finally {
        setTableLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    let active = true;
    Promise.all([
      apiClient.workOrders.getTotalMount(year),
      apiClient.workOrders.getTotalMountMonth(month, year),
    ])
      .then(([annualRes, monthlyRes]) => {
        if (!active) {
          return;
        }
        setTotalMount(annualRes[0]?.total_mount ?? 0);
        setTotalMountMonth(monthlyRes[0]?.total_mount_month ?? 0);
      })
      .finally(() => {
        if (active) {
          setSummaryLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [month, year]);

  useEffect(() => {
    let active = true;
    apiClient.workOrders
      .getListMovements(month, year, page, rowsPerPage)
      .then((res) => {
        if (!active) {
          return;
        }
        setMovements(res.result);
        setTotalRows(res.pagination.total);
      })
      .finally(() => {
        if (active) {
          setTableLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [month, year, page, rowsPerPage]);

  const refreshAll = () => {
    loadSummary(month, year);
    loadMovements(month, year, page, rowsPerPage);
  };

  const handleConfirmDeleteExpense = async () => {
    if (!deleteExpenseId) {
      return;
    }
    const targetId = deleteExpenseId;
    setDeleteExpenseId(null);
    await apiClient.expenses.delete(targetId);
    refreshAll();
  };

  const rangeStart = totalRows === 0 ? 0 : page * rowsPerPage + 1;
  const rangeEnd = Math.min(totalRows, (page + 1) * rowsPerPage);

  return (
    <div className="space-y-6">
      <ExpensePaymentModal
        open={expenseModalOpen}
        onClose={(created) => {
          setExpenseModalOpen(false);
          if (created) {
            refreshAll();
          }
        }}
      />

      <ConfirmDialog
        open={deleteExpenseId !== null}
        message="¿Desea eliminar el gasto?"
        onConfirm={handleConfirmDeleteExpense}
        onCancel={() => setDeleteExpenseId(null)}
      />

      {/* Summary + Filters Paper (matching movements.jsx) */}
      <div className="mui-paper p-5">
        {summaryLoading && (
          <div className="mb-4">
            <MuiLinearProgress />
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
          {/* Total Mensual Accordion */}
          <div className="rounded-lg border border-black/40 p-2 sm:col-span-5 sm:col-start-2">
            <button
              type="button"
              onClick={() => setMonthAccordionOpen((prev) => !prev)}
              className="flex w-full cursor-pointer items-center justify-between px-2 py-1"
            >
              <h2 className="flex-1 text-center text-lg font-bold text-black/85">
                Total Mensual:
              </h2>
              <i
                className={`material-icons transition-transform ${
                  monthAccordionOpen ? 'rotate-180' : ''
                }`}
              >
                expand_more
              </i>
            </button>
            {monthAccordionOpen && (
              <div className="pt-2 text-center">
                <span className="text-2xl font-bold text-green-700">
                  ${formatCurrencyAR(totalMountMonth)}
                </span>
              </div>
            )}
          </div>

          {/* Total Anual Accordion */}
          <div className="rounded-lg border border-black/40 p-2 sm:col-span-5">
            <button
              type="button"
              onClick={() => setYearAccordionOpen((prev) => !prev)}
              className="flex w-full cursor-pointer items-center justify-between px-2 py-1"
            >
              <h2 className="flex-1 text-center text-lg font-bold text-black/85">
                Total Anual:
              </h2>
              <i
                className={`material-icons transition-transform ${
                  yearAccordionOpen ? 'rotate-180' : ''
                }`}
              >
                expand_more
              </i>
            </button>
            {yearAccordionOpen && (
              <div className="pt-2 text-center">
                <span className="text-2xl font-bold text-green-700">
                  ${formatCurrencyAR(totalMount)}
                </span>
              </div>
            )}
          </div>

          {/* Month & Year selectors */}
          <div className="sm:col-span-3 sm:col-start-4">
            <MuiSelect
              id="filter_month"
              name="filter_month"
              label="Mes"
              value={month}
              options={MONTHS.map((m) => ({ value: m, label: String(m) }))}
              onChange={(val) => {
                setMonth(Number(val));
                setPage(0);
              }}
            />
          </div>

          <div className="sm:col-span-3">
            <MuiSelect
              id="filter_year"
              name="filter_year"
              label="Año"
              value={year}
              options={YEARS.map((y) => ({ value: y, label: String(y) }))}
              onChange={(val) => {
                setYear(Number(val));
                setPage(0);
              }}
            />
          </div>

          {/* Full-width Navy Ingresar gasto button */}
          <div className="sm:col-span-12">
            <MuiButton
              color="navy"
              size="large"
              className="w-full"
              onClick={() => setExpenseModalOpen(true)}
            >
              Ingresar gasto
            </MuiButton>
          </div>
        </div>
      </div>

      {/* Unified Movements Table (matching tableMovements.jsx) */}
      <div className="mui-paper overflow-hidden">
        {tableLoading ? (
          <div className="p-4">
            <MuiLinearProgress />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-black/12 bg-gray-50">
                    <th className="px-4 py-3 text-sm font-bold text-black/85">OT Relacionada</th>
                    <th className="px-4 py-3 text-sm font-bold text-black/85">Descripción</th>
                    <th className="px-4 py-3 text-right text-sm font-bold text-black/85">
                      $ Importe
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/10">
                  {movements.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-4 py-6 text-center text-sm text-black/55">
                        No hay movimientos registrados para este período
                      </td>
                    </tr>
                  ) : (
                    movements.map((row, idx) => {
                      const amount = row.final_amount ?? 0;
                      const isExpense = amount < 0;
                      return (
                        <tr
                          key={`${isExpense ? 'ep' : 'wo'}-${row.id}-${idx}`}
                          className="hover:bg-black/[0.03]"
                        >
                          <td className="px-4 py-3 text-sm text-black/85">{row.code || '-'}</td>
                          <td className="px-4 py-3 text-sm text-black/85">
                            {row.failure || '-'}
                          </td>
                          <td className="px-4 py-3 text-right text-sm text-black/85">
                            <div className="inline-flex items-center justify-end gap-2">
                              <span className={isExpense ? 'font-medium text-red-700' : ''}>
                                ${amount}
                              </span>
                              {isExpense && (
                                <button
                                  type="button"
                                  aria-label="Eliminar gasto"
                                  onClick={() => setDeleteExpenseId(row.id)}
                                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full hover:bg-black/8"
                                >
                                  <i className="material-icons !text-lg text-red-600">delete</i>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* TablePagination footer matching MUI TablePagination */}
            <div className="flex flex-wrap items-center justify-end gap-6 border-t border-black/10 px-4 py-2 text-sm text-black/75">
              <div className="flex items-center gap-2">
                <span>Items:</span>
                <select
                  value={rowsPerPage}
                  onChange={(e) => {
                    setRowsPerPage(Number(e.target.value));
                    setPage(0);
                  }}
                  className="rounded border border-black/20 bg-white px-2 py-1 text-sm"
                >
                  {[10, 25, 100].map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <span>
                {rangeStart}-{rangeEnd} de {totalRows}
              </span>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full hover:bg-black/10 disabled:cursor-not-allowed disabled:opacity-35"
                  aria-label="Página anterior"
                >
                  <i className="material-icons !text-lg">chevron_left</i>
                </button>
                <button
                  type="button"
                  disabled={(page + 1) * rowsPerPage >= totalRows}
                  onClick={() => setPage((p) => p + 1)}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full hover:bg-black/10 disabled:cursor-not-allowed disabled:opacity-35"
                  aria-label="Página siguiente"
                >
                  <i className="material-icons !text-lg">chevron_right</i>
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
