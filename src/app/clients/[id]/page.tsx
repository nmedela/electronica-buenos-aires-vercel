'use client';

import { useParams, useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import FormClient, { EMPTY_CLIENT_FORM } from '@/components/clients/FormClient';
import {
  ConfirmDialog,
  MuiBackdrop,
  MuiButton,
  MuiLinearProgress,
  MuiSnackbar,
} from '@/components/ui/MuiPrimitives';
import {
  apiClient,
  ApiClientError,
  type ClientFormPayload,
} from '@/lib/api-client';

export default function EditClientPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const clientId = Number(params?.id);
  const isValidClientId = Number.isInteger(clientId) && clientId > 0;

  const [client, setClient] = useState<ClientFormPayload>(EMPTY_CLIENT_FORM);
  const [editable, setEditable] = useState(true);
  const [isLoading, setIsLoading] = useState(isValidClientId);
  const [saving, setSaving] = useState(false);
  const [openConfirm, setOpenConfirm] = useState(false);
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error';
  }>({ open: false, message: '', severity: 'success' });

  useEffect(() => {
    if (!isValidClientId) {
      return;
    }

    let active = true;
    apiClient.clients
      .getById(clientId)
      .then((rows) => {
        const loaded = rows[0];
        if (active && loaded) {
          setClient({
            id: loaded.id,
            name: loaded.name ?? '',
            tel: loaded.tel ?? '',
            tel2: loaded.tel2 ?? '',
            mail: loaded.mail ?? '',
            mail2: loaded.mail2 ?? '',
            direction: loaded.direction ?? '',
            location: loaded.location ?? '',
          });
        }
      })
      .catch((err) => {
        if (active) {
          setSnackbar({
            open: true,
            message: err instanceof ApiClientError ? err.message : 'Error al cargar cliente',
            severity: 'error',
          });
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
  }, [clientId, isValidClientId]);

  const handleConfirmSave = async () => {
    setOpenConfirm(false);
    if (!client.name.trim()) {
      setSnackbar({
        open: true,
        message: 'El nombre del cliente es obligatorio',
        severity: 'error',
      });
      return;
    }

    setSaving(true);
    try {
      await apiClient.clients.update({ ...client, id: clientId });
      setSnackbar({
        open: true,
        message: 'Se modificó correctamente',
        severity: 'success',
      });
    } catch (err) {
      setSnackbar({
        open: true,
        message: err instanceof ApiClientError ? err.message : 'Error al modificar cliente',
        severity: 'error',
      });
    } finally {
      setSaving(false);
    }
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
      <MuiBackdrop open={saving} />

      <ConfirmDialog
        open={openConfirm}
        message="¿Desea modificar el cliente?"
        onConfirm={handleConfirmSave}
        onCancel={() => setOpenConfirm(false)}
      />

      <div className="mui-paper mt-2 p-5">
        <FormClient
          value={client}
          onChange={setClient}
          isNewClient={false}
          editable={editable}
          onEditableChange={setEditable}
          showEditSwitch
        />

        <div className="mt-6 flex items-center justify-center gap-4">
          <MuiButton color="secondary" onClick={() => router.back()}>
            Volver
          </MuiButton>
          <MuiButton
            color="primary"
            size="large"
            disabled={saving || !editable}
            onClick={() => setOpenConfirm(true)}
            startIcon={<i className="material-icons !text-lg">save</i>}
          >
            Modificar
          </MuiButton>
        </div>
      </div>

      <MuiSnackbar
        open={snackbar.open}
        message={snackbar.message}
        severity={snackbar.severity}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
      />
    </>
  );
}
