'use client';

import React, { useState } from 'react';
import {
  MuiBackdrop,
  MuiButton,
  MuiDialog,
  MuiSnackbar,
  MuiTextField,
} from '@/components/ui/MuiPrimitives';
import { apiClient, ApiClientError } from '@/lib/api-client';
import { todayInputDate } from '@/lib/catalogs';

export default function ExpensePaymentModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: (created: boolean) => void;
}) {
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(todayInputDate());
  const [order, setOrder] = useState('');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error';
  }>({ open: false, message: '', severity: 'success' });

  const resetAndClose = (created: boolean) => {
    setDescription('');
    setDate(todayInputDate());
    setOrder('');
    setAmount('');
    onClose(created);
  };

  const handleConfirm = async () => {
    const parsedAmount = Number(amount);
    if (!description.trim() || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setSnackbar({
        open: true,
        message: 'Complete descripción y un importe mayor a 0',
        severity: 'error',
      });
      return;
    }

    setLoading(true);
    try {
      await apiClient.expenses.create({
        description: description.trim(),
        date: date || todayInputDate(),
        amount: parsedAmount,
        order: order.trim() || null,
      });
      setSnackbar({ open: true, message: 'Se ingresó correctamente', severity: 'success' });
      resetAndClose(true);
    } catch (err) {
      const msg = err instanceof ApiClientError ? err.message : 'Hubo un problema';
      setSnackbar({ open: true, message: msg, severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <MuiBackdrop open={loading} />
      <MuiDialog
        open={open}
        title={<span className="block text-center font-bold">Ingresar gasto</span>}
        onClose={() => resetAndClose(false)}
        maxWidth="md"
        actions={
          <>
            <MuiButton variant="text" color="primary" onClick={handleConfirm} disabled={loading}>
              Confirmar
            </MuiButton>
            <MuiButton
              variant="text"
              color="secondary"
              onClick={() => resetAndClose(false)}
              disabled={loading}
            >
              Cerrar
            </MuiButton>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-12">
          <div className="sm:col-span-6">
            <MuiTextField
              id="ep-description"
              name="description"
              label="Descripción"
              value={description}
              onChange={setDescription}
            />
          </div>
          <div className="sm:col-span-3">
            <MuiTextField
              id="ep-date"
              name="date"
              label="Fecha"
              type="date"
              value={date}
              onChange={setDate}
            />
          </div>
          <div className="sm:col-span-3">
            <MuiTextField
              id="ep-order"
              name="order"
              label="Orden"
              placeholder="Ej: EBSAS1234"
              value={order}
              onChange={setOrder}
            />
          </div>
          <div className="sm:col-span-6 sm:col-start-4">
            <MuiTextField
              id="ep-amount"
              name="amount"
              label="Importe final"
              type="number"
              min="0"
              startAdornment="$"
              value={amount}
              onChange={setAmount}
            />
          </div>
        </div>
      </MuiDialog>

      <MuiSnackbar
        open={snackbar.open}
        message={snackbar.message}
        severity={snackbar.severity}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
      />
    </>
  );
}
