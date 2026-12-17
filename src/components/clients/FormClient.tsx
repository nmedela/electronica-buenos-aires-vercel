'use client';

import React, { useState } from 'react';
import type { ClientFormPayload } from '@/lib/api-client';
import { MuiSwitch, MuiTextField } from '@/components/ui/MuiPrimitives';

export const EMPTY_CLIENT_FORM: ClientFormPayload = {
  id: null,
  name: '',
  tel: '',
  tel2: '',
  mail: '',
  mail2: '',
  direction: '',
  location: '',
};

interface FormClientProps {
  value: ClientFormPayload;
  onChange: (next: ClientFormPayload) => void;
  isNewClient: boolean;
  editable: boolean;
  onEditableChange: (editable: boolean) => void;
  showEditSwitch: boolean;
}

export default function FormClient({
  value,
  onChange,
  isNewClient,
  editable,
  onEditableChange,
  showEditSwitch,
}: FormClientProps) {
  const [telExpanded, setTelExpanded] = useState(false);
  const [mailExpanded, setMailExpanded] = useState(false);

  const disabled = !isNewClient && !editable;

  const updateField = (field: keyof ClientFormPayload, fieldValue: string) => {
    onChange({
      ...value,
      [field]: fieldValue,
    });
  };

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
      {/* Señor/a */}
      <div className="flex items-start sm:col-span-4">
        <MuiTextField
          id="client-name"
          name="name"
          label="Señor/a"
          value={value.name}
          disabled={disabled}
          onChange={(v) => updateField('name', v)}
        />
      </div>

      {/* Teléfono + Teléfono 2 Accordion (matching MUI v4 FormClient) */}
      <div className="sm:col-span-4">
        <div className="rounded border border-black/12 bg-white shadow-xs">
          <div className="flex items-center gap-1 p-2">
            <MuiTextField
              id="client-tel"
              name="tel"
              label="Teléfono"
              value={value.tel}
              disabled={disabled}
              onChange={(v) => updateField('tel', v)}
            />
            <button
              type="button"
              onClick={() => setTelExpanded((prev) => !prev)}
              aria-label="Mostrar teléfono alternativo"
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-black/60 hover:bg-black/5"
            >
              <i
                className={`material-icons transition-transform ${
                  telExpanded ? 'rotate-180' : ''
                }`}
              >
                expand_more
              </i>
            </button>
          </div>
          {telExpanded && (
            <div className="border-t border-black/10 p-2 pt-3">
              <MuiTextField
                id="client-tel2"
                name="tel2"
                label="Teléfono 2"
                value={value.tel2}
                disabled={disabled}
                onChange={(v) => updateField('tel2', v)}
              />
            </div>
          )}
        </div>
      </div>

      {/* Mail + Mail 2 Accordion */}
      <div className="sm:col-span-4">
        <div className="rounded border border-black/12 bg-white shadow-xs">
          <div className="flex items-center gap-1 p-2">
            <MuiTextField
              id="client-mail"
              name="mail"
              label="Mail"
              type="email"
              value={value.mail}
              disabled={disabled}
              onChange={(v) => updateField('mail', v)}
            />
            <button
              type="button"
              onClick={() => setMailExpanded((prev) => !prev)}
              aria-label="Mostrar mail alternativo"
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-black/60 hover:bg-black/5"
            >
              <i
                className={`material-icons transition-transform ${
                  mailExpanded ? 'rotate-180' : ''
                }`}
              >
                expand_more
              </i>
            </button>
          </div>
          {mailExpanded && (
            <div className="border-t border-black/10 p-2 pt-3">
              <MuiTextField
                id="client-mail2"
                name="mail2"
                label="Mail 2"
                type="email"
                value={value.mail2}
                disabled={disabled}
                onChange={(v) => updateField('mail2', v)}
              />
            </div>
          )}
        </div>
      </div>

      {/* Dirección */}
      <div className="sm:col-span-5">
        <MuiTextField
          id="client-direction"
          name="direction"
          label="Dirección"
          multiline
          rows={2}
          value={value.direction}
          disabled={disabled}
          onChange={(v) => updateField('direction', v)}
        />
      </div>

      {/* Ciudad */}
      <div className="sm:col-span-4">
        <MuiTextField
          id="client-location"
          name="location"
          label="Ciudad"
          value={value.location}
          disabled={disabled}
          onChange={(v) => updateField('location', v)}
        />
      </div>

      {/* Switch Editar (only shown when editing existing client) */}
      {showEditSwitch && (
        <div className="flex items-center sm:col-span-3">
          <MuiSwitch
            label="Editar"
            checked={editable}
            onChange={onEditableChange}
          />
        </div>
      )}
    </div>
  );
}
