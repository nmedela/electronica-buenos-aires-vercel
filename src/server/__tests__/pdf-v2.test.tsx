import path from 'path';
import React from 'react';
import { renderToBuffer } from '@react-pdf/renderer';
import { describe, expect, it } from 'vitest';
import { WorkOrderDocumentV2 } from '@/components/pdf/WorkOrderPdfV2Document';
import type { ClientModel, WorkOrderModel } from '@/server/domain/models';

describe('WorkOrderDocumentV2 PDF generation', () => {
  it('renders a valid single-page A4 PDF buffer with available work order & client fields', async () => {
    const client: ClientModel = {
      id: 1,
      name: 'Juan Pérez',
      tel: '11 5555-1234',
      tel2: '11 4444-5678',
      mail: 'juan@ejemplo.com',
      mail2: null,
      direction: 'Av. de las Industrias 1234',
      location: 'Gral. Pacheco',
      cancel: false,
    };

    const wo: WorkOrderModel = {
      id: 12,
      insert_time: '2026-12-17T10:00:00.000Z',
      code: 'EBSAS312',
      client_id: 1,
      client_name: 'Juan Pérez',
      admission_date: '17/12/2026',
      equipment_id: 0,
      brand: 'Samsung',
      model: 'UN43T5300',
      serial_number: 'SN-998877',
      failure: 'No enciende, titila el LED rojo de standby',
      last_status: 3,
      last_observation: 'Se reemplazaron tiras LED completas y se probó 24 hs',
      deliver_date: '20/12/2026',
      warranty: '3',
      final_amount: 85000,
      cancel: false,
      approximate_amount: '$ 80.000',
      is_pickup: true,
      picked_up: true,
      is_delivery: true,
      delivered: false,
    };

    const logoPath = path.resolve(process.cwd(), 'public/assets/logoEmpresa.png');
    const buffer = await renderToBuffer(
      <WorkOrderDocumentV2 wo={wo} client={client} logoSrc={logoPath} />,
    );
    expect(buffer).toBeInstanceOf(Buffer);
    expect(buffer.length).toBeGreaterThan(2000);

    const pdfHeader = buffer.subarray(0, 5).toString('utf8');
    expect(pdfHeader).toBe('%PDF-');

    // Confirm single-page output (only one /Type /Page object, excluding /Pages)
    const raw = buffer.toString('latin1');
    const pageMatches = raw.match(/\/Type\s*\/Page\b(?!s)/g) ?? [];
    expect(pageMatches).toHaveLength(1);
  });
});
