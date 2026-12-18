'use client';

import Link from 'next/link';
import React, { useEffect, useRef, useState } from 'react';
import FormClient, { EMPTY_CLIENT_FORM } from '@/components/clients/FormClient';
import {
  MuiBackdrop,
  MuiButton,
  MuiDialog,
  MuiLinearProgress,
  MuiSelect,
  MuiSnackbar,
  MuiTextField,
} from '@/components/ui/MuiPrimitives';
import {
  apiClient,
  ApiClientError,
  type ClientFormPayload,
} from '@/lib/api-client';
import {
  EQUIPMENTS,
  STATUSES,
  todayInputDate,
  viewDateToInputDate,
} from '@/lib/catalogs';

interface FormWorkOrderProps {
  isNew: boolean;
  workOrderId?: number | null;
  initialClientId?: number | null;
  onSuccess: () => void;
}

const CHANGE_STATUS_IDS = new Set([2, 3, 4, 5, 6]);
const DELIVER_DATE_STATUS_IDS = new Set([2, 3, 5, 6]);

export default function FormWorkOrder({
  isNew,
  workOrderId = null,
  initialClientId = null,
  onSuccess,
}: FormWorkOrderProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  // Client state
  const [client, setClient] = useState<ClientFormPayload>(EMPTY_CLIENT_FORM);
  const [clientEditable, setClientEditable] = useState(false);

  // WorkOrder state
  const [woId, setWoId] = useState<number | null>(workOrderId);
  const [admissionDate, setAdmissionDate] = useState<string>(todayInputDate());
  const [equipmentId, setEquipmentId] = useState<number>(0);
  const [brand, setBrand] = useState<string>('');
  const [model, setModel] = useState<string>('');
  const [approximateAmount, setApproximateAmount] = useState<string>('');
  const [failure, setFailure] = useState<string>('');
  const [observation, setObservation] = useState<string>('');
  const [lastStatus, setLastStatus] = useState<number>(0);
  const [statusDate, setStatusDate] = useState<string>(todayInputDate());
  const [warranty, setWarranty] = useState<string>('');
  const [finalAmount, setFinalAmount] = useState<string>('');
  const [isPickup, setIsPickup] = useState<boolean>(true);
  const [pickedUp, setPickedUp] = useState<boolean>(false);
  const [isDelivery, setIsDelivery] = useState<boolean>(true);
  const [delivered, setDelivered] = useState<boolean>(false);

  // Feedback dialogs
  const [savedWoId, setSavedWoId] = useState<number | null>(workOrderId);
  const [openPdfConfirm, setOpenPdfConfirm] = useState(false);
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error';
  }>({ open: false, message: '', severity: 'success' });

  useEffect(() => {
    let active = true;

    async function loadInitialData() {
      setIsLoading(true);
      try {
        if (!isNew && workOrderId) {
          const woRes = await apiClient.workOrders.getById(workOrderId);
          const loaded = woRes.result[0];
          if (!active || !loaded) {
            return;
          }

          setWoId(loaded.id);
          setSavedWoId(loaded.id);
          setAdmissionDate(viewDateToInputDate(loaded.admission_date));
          setEquipmentId(loaded.equipment_id);
          setBrand(loaded.brand ?? '');
          setModel(loaded.model ?? '');
          setApproximateAmount(loaded.approximate_amount ?? '');
          setFailure(loaded.failure ?? '');
          setObservation(loaded.last_observation ?? '');
          setLastStatus(loaded.last_status);
          setStatusDate(
            loaded.deliver_date ? viewDateToInputDate(loaded.deliver_date) : todayInputDate(),
          );
          setWarranty(loaded.warranty ?? '');
          setFinalAmount(loaded.final_amount !== null ? String(loaded.final_amount) : '');
          setIsPickup(loaded.is_pickup);
          setPickedUp(loaded.picked_up);
          setIsDelivery(loaded.is_delivery);
          setDelivered(loaded.delivered);

          const clientRes = await apiClient.clients.getById(loaded.client_id);
          const loadedClient = clientRes[0];
          if (active && loadedClient) {
            setClient({
              id: loadedClient.id,
              name: loadedClient.name ?? '',
              tel: loadedClient.tel ?? '',
              tel2: loadedClient.tel2 ?? '',
              mail: loadedClient.mail ?? '',
              mail2: loadedClient.mail2 ?? '',
              direction: loadedClient.direction ?? '',
              location: loadedClient.location ?? '',
            });
          }
          return;
        }

        if (initialClientId && initialClientId > 0) {
          const clientRes = await apiClient.clients.getById(initialClientId);
          const loadedClient = clientRes[0];
          if (active && loadedClient) {
            setClient({
              id: loadedClient.id,
              name: loadedClient.name ?? '',
              tel: loadedClient.tel ?? '',
              tel2: loadedClient.tel2 ?? '',
              mail: loadedClient.mail ?? '',
              mail2: loadedClient.mail2 ?? '',
              direction: loadedClient.direction ?? '',
              location: loadedClient.location ?? '',
            });
          }
        }
      } catch (err) {
        if (active) {
          const message =
            err instanceof ApiClientError ? err.message : 'Error al cargar la orden de trabajo';
          setSnackbar({ open: true, message, severity: 'error' });
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    loadInitialData();
    return () => {
      active = false;
    };
  }, [isNew, workOrderId, initialClientId]);

  const showStatusExtraFields = CHANGE_STATUS_IDS.has(lastStatus);
  const showDeliveredFields = lastStatus === 3;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) {
      return;
    }
    if (!client.name.trim()) {
      setSnackbar({
        open: true,
        message: 'El nombre del cliente (Señor/a) es obligatorio',
        severity: 'error',
      });
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    try {
      let resolvedClientId = client.id;

      if (!resolvedClientId) {
        const createdClient = await apiClient.clients.create(client);
        resolvedClientId = createdClient.insertId ?? null;
        if (resolvedClientId) {
          setClient((prev) => ({ ...prev, id: resolvedClientId }));
        }
      } else if (clientEditable) {
        await apiClient.clients.update(client);
      }

      if (!resolvedClientId) {
        throw new Error('No se pudo obtener el ID del cliente');
      }

      const deliverDate = DELIVER_DATE_STATUS_IDS.has(lastStatus) ? statusDate : null;
      const parsedFinalAmount =
        finalAmount.trim() !== '' && Number.isFinite(Number(finalAmount))
          ? Number(finalAmount)
          : null;

      const payload = {
        id: woId,
        client_id: resolvedClientId,
        admission_date: admissionDate || todayInputDate(),
        equipment_id: equipmentId,
        brand: brand.trim() || null,
        model: model.trim() || null,
        approximate_amount: approximateAmount.trim() || null,
        failure: failure.trim() || null,
        last_status: lastStatus,
        last_observation: observation.trim() || null,
        deliver_date: deliverDate,
        warranty: warranty.trim() || null,
        final_amount: parsedFinalAmount,
        is_pickup: isPickup,
        picked_up: pickedUp,
        is_delivery: isDelivery,
        delivered,
      };

      if (isNew && !woId) {
        const res = await apiClient.workOrders.create(payload, statusDate);
        const createdId = res.insertId ?? null;
        setWoId(createdId);
        setSavedWoId(createdId);
        setSnackbar({ open: true, message: 'Se ingresó correctamente', severity: 'success' });
      } else {
        await apiClient.workOrders.update(payload, statusDate);
        setSavedWoId(woId);
        setSnackbar({ open: true, message: 'Se modificó correctamente', severity: 'success' });
      }

      setOpenPdfConfirm(true);
    } catch (err) {
      const message =
        err instanceof ApiClientError ? err.message : 'Hubo un problema al guardar la orden';
      setSnackbar({ open: true, message, severity: 'error' });
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const handleClosePdfConfirm = () => {
    setOpenPdfConfirm(false);
    onSuccess();
  };

  if (isLoading) {
    return (
      <div className="mui-paper p-4">
        <MuiLinearProgress />
      </div>
    );
  }

  return (
    <>
      <MuiBackdrop open={submitting} />

      <MuiDialog
        open={openPdfConfirm}
        title="Atención"
        onClose={handleClosePdfConfirm}
        maxWidth="sm"
        actions={
          <>
            <MuiButton variant="text" color="primary" onClick={handleClosePdfConfirm}>
              No
            </MuiButton>
            {savedWoId && (
              <Link href={`/lector/${savedWoId}`}>
                <MuiButton variant="text" color="primary">
                  Sí
                </MuiButton>
              </Link>
            )}
          </>
        }
      >
        <p className="text-sm text-black/75">
          ¿Desea generar el PDF correspondiente a la orden de trabajo?
        </p>
      </MuiDialog>

      <form onSubmit={handleSubmit} noValidate>
        <div className="mui-paper p-5">
          <div className="space-y-6">
            {/* Embedded client section */}
            <FormClient
              value={client}
              onChange={setClient}
              isNewClient={isNew && !client.id}
              editable={clientEditable}
              onEditableChange={setClientEditable}
              showEditSwitch={!isNew || Boolean(client.id)}
            />

            <hr className="border-black/10" />

            {/* Work Order fields */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
              <div className="flex items-center gap-2 sm:col-span-2">
                <label className="flex cursor-pointer items-center gap-2 text-sm text-black/80">
                  <span>Se debe retirar</span>
                  <input
                    type="checkbox"
                    checked={isPickup}
                    onChange={(e) => setIsPickup(e.target.checked)}
                    className="h-4 w-4 accent-[#3f51b5]"
                  />
                </label>
              </div>

              <div className="sm:col-span-3">
                <MuiTextField
                  id="admission_date"
                  name="admission_date"
                  label="Fecha de ingreso"
                  type="date"
                  value={admissionDate}
                  disabled={!isNew}
                  onChange={setAdmissionDate}
                />
              </div>

              <div className="sm:col-span-2">
                <MuiSelect
                  id="equipment_id"
                  name="equipment_id"
                  label="Equipo"
                  value={equipmentId}
                  options={EQUIPMENTS.map((eq) => ({ value: eq.id, label: eq.title }))}
                  onChange={(val) => setEquipmentId(Number(val))}
                />
              </div>

              <div className="sm:col-span-2">
                <MuiTextField
                  id="brand"
                  name="brand"
                  label="Marca"
                  value={brand}
                  onChange={setBrand}
                />
              </div>

              <div className="sm:col-span-3">
                <MuiTextField
                  id="model"
                  name="model"
                  label="Modelo"
                  value={model}
                  onChange={setModel}
                />
              </div>

              <div className="sm:col-span-4">
                <MuiTextField
                  id="approximate_amount"
                  name="approximate_amount"
                  label="Monto aproximado"
                  value={approximateAmount}
                  onChange={setApproximateAmount}
                />
              </div>

              <div className="sm:col-span-8">
                <MuiTextField
                  id="failure"
                  name="failure"
                  label="Falla"
                  value={failure}
                  onChange={setFailure}
                />
              </div>

              <div className={showStatusExtraFields ? 'sm:col-span-9' : 'sm:col-span-12'}>
                <MuiTextField
                  id="observation"
                  name="observation"
                  label="Observaciones"
                  multiline
                  rows={3}
                  value={observation}
                  onChange={setObservation}
                />
              </div>

              {showStatusExtraFields && (
                <div className="sm:col-span-3">
                  <MuiTextField
                    id="status_date"
                    name="status_date"
                    label="Fecha"
                    type="date"
                    value={statusDate}
                    onChange={setStatusDate}
                  />
                </div>
              )}

              {showStatusExtraFields && (
                <div className="flex items-center gap-2 sm:col-span-3">
                  <label className="flex cursor-pointer items-center gap-2 text-sm text-black/80">
                    <span>Se debe enviar</span>
                    <input
                      type="checkbox"
                      checked={isDelivery}
                      onChange={(e) => setIsDelivery(e.target.checked)}
                      className="h-4 w-4 accent-[#3f51b5]"
                    />
                  </label>
                </div>
              )}

              <div className={showStatusExtraFields ? 'sm:col-span-9' : 'sm:col-span-6'}>
                <MuiSelect
                  id="last_status"
                  name="last_status"
                  label="Estado"
                  value={lastStatus}
                  options={STATUSES.map((st) => ({ value: st.id, label: st.title }))}
                  onChange={(val) => setLastStatus(Number(val))}
                />
              </div>

              {showDeliveredFields && (
                <>
                  <div className="sm:col-span-6">
                    <MuiTextField
                      id="warranty"
                      name="warranty"
                      label="Garantía"
                      type="number"
                      min="0"
                      startAdornment="Meses"
                      value={warranty}
                      onChange={setWarranty}
                    />
                  </div>
                  <div className="sm:col-span-6">
                    <MuiTextField
                      id="final_amount"
                      name="final_amount"
                      label="Importe final"
                      type="number"
                      min="0"
                      startAdornment="$"
                      value={finalAmount}
                      onChange={setFinalAmount}
                    />
                  </div>
                </>
              )}
            </div>

            <div className="flex justify-center pt-2">
              <MuiButton
                type="submit"
                size="large"
                color="primary"
                disabled={submitting}
                startIcon={<i className="material-icons !text-lg">save</i>}
              >
                {isNew ? 'Generar' : 'Modificar'}
              </MuiButton>
            </div>
          </div>
        </div>
      </form>

      <MuiSnackbar
        open={snackbar.open}
        message={snackbar.message}
        severity={snackbar.severity}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
      />
    </>
  );
}
