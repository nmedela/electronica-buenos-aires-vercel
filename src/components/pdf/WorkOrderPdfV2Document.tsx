'use client';

import React from 'react';
import {
  Document,
  Image,
  Page,
  Path,
  StyleSheet,
  Svg,
  Text,
  View,
} from '@react-pdf/renderer';
import {
  findEquipmentTitle,
  findStatusMeta,
  formatCurrencyAR,
  todayDDMMYYYY,
} from '@/lib/catalogs';
import type { ClientModel, WorkOrderModel } from '@/server/domain/models';

const NAVY = '#143c75';
const ACCENT_BLUE = '#1d5fa7';
const RED_CODE = '#c62828';
const TEXT_DARK = '#1f2937';
const TEXT_MUTED = '#4b5563';
const BORDER_DOTTED = '#9ca3af';

const styles = StyleSheet.create({
  page: {
    backgroundColor: '#ffffff',
    paddingTop: 22,
    paddingBottom: 18,
    paddingHorizontal: 26,
    fontFamily: 'Helvetica',
    color: TEXT_DARK,
    flexDirection: 'column',
    justifyContent: 'space-between',
  },
  card: {
    borderWidth: 1.5,
    borderColor: NAVY,
    borderStyle: 'solid',
    borderRadius: 8,
    paddingTop: 11,
    paddingBottom: 10,
    paddingHorizontal: 14,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1.4,
    borderBottomColor: NAVY,
    borderBottomStyle: 'solid',
    paddingBottom: 7,
    marginBottom: 8,
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingRight: 10,
  },
  headerLogo: {
    width: 40,
    height: 40,
    objectFit: 'contain',
  },
  headerTextCol: {
    flex: 1,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  brandTitle: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 13.5,
    color: NAVY,
    letterSpacing: 0.2,
  },
  badgeTaller: {
    backgroundColor: '#e2ecf7',
    color: NAVY,
    fontFamily: 'Helvetica-Bold',
    fontSize: 7.5,
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 3,
  },
  badgeCliente: {
    backgroundColor: '#ddf0fc',
    color: '#135589',
    fontFamily: 'Helvetica-Bold',
    fontSize: 7.5,
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 3,
  },
  subtitle: {
    fontSize: 8.2,
    color: TEXT_MUTED,
  },
  contactLine: {
    fontSize: 7.2,
    color: '#6b7280',
    marginTop: 2,
  },
  orderBox: {
    borderWidth: 1.2,
    borderColor: ACCENT_BLUE,
    borderStyle: 'solid',
    borderRadius: 5,
    backgroundColor: '#edf5fd',
    paddingHorizontal: 10,
    paddingVertical: 5,
    alignItems: 'center',
    minWidth: 108,
  },
  orderBoxTitle: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 7.5,
    color: ACCENT_BLUE,
    marginBottom: 2,
  },
  orderBoxCode: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 12.5,
    color: RED_CODE,
  },
  sectionBanner: {
    backgroundColor: '#eef3f8',
    borderLeftWidth: 3,
    borderLeftColor: ACCENT_BLUE,
    borderLeftStyle: 'solid',
    paddingVertical: 3.5,
    paddingHorizontal: 7,
    marginTop: 5,
    marginBottom: 6,
  },
  sectionTitle: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 8.5,
    color: NAVY,
    letterSpacing: 0.2,
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    marginBottom: 6,
  },
  fieldGroup: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    flex: 1,
  },
  fieldLabel: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 8.5,
    color: TEXT_DARK,
    marginRight: 4,
    paddingBottom: 1.5,
  },
  fieldValueLine: {
    flex: 1,
    borderBottomWidth: 0.8,
    borderBottomColor: BORDER_DOTTED,
    borderBottomStyle: 'dotted',
    paddingBottom: 1.5,
    paddingHorizontal: 2,
    minHeight: 12,
  },
  fieldValueText: {
    fontSize: 8.5,
    color: TEXT_DARK,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkboxItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3.5,
  },
  checkboxBox: {
    width: 9,
    height: 9,
    borderWidth: 1,
    borderColor: '#4b5563',
    borderStyle: 'solid',
    borderRadius: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxBoxChecked: {
    backgroundColor: NAVY,
    borderColor: NAVY,
  },
  checkboxText: {
    fontSize: 8.2,
    color: TEXT_DARK,
  },
  signaturesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 44,
    marginTop: 18,
    paddingHorizontal: 14,
  },
  signatureBlock: {
    flex: 1,
    alignItems: 'center',
  },
  signatureLine: {
    width: '100%',
    borderBottomWidth: 0.9,
    borderBottomColor: '#6b7280',
    borderBottomStyle: 'solid',
    marginBottom: 3,
  },
  signatureLabel: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 7.8,
    color: TEXT_MUTED,
  },
  cutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 9,
    gap: 8,
  },
  cutLine: {
    flex: 1,
    borderBottomWidth: 1,
    borderBottomColor: '#9ca3af',
    borderBottomStyle: 'dashed',
  },
  cutTextWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  cutText: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 7.5,
    color: '#6b7280',
    letterSpacing: 0.4,
  },
  conditionsBox: {
    backgroundColor: '#f6f8fb',
    borderWidth: 0.8,
    borderColor: '#dbe3ee',
    borderStyle: 'solid',
    borderRadius: 5,
    paddingVertical: 7,
    paddingHorizontal: 9,
    marginTop: 5,
  },
  conditionsTitle: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 7.5,
    color: NAVY,
    marginBottom: 3.5,
  },
  conditionItem: {
    fontSize: 7.2,
    lineHeight: 1.35,
    color: '#374151',
    marginBottom: 2,
  },
  conditionBold: {
    fontFamily: 'Helvetica-Bold',
    color: '#1f2937',
  },
  conditionUnderline: {
    textDecoration: 'underline',
  },
  footer: {
    textAlign: 'center',
    fontSize: 7.5,
    color: '#6b7280',
    marginTop: 4,
  },
});

function PdfCheckbox({ label, checked }: { label: string; checked: boolean }) {
  return (
    <View style={styles.checkboxItem}>
      <View style={[styles.checkboxBox, checked ? styles.checkboxBoxChecked : {}]}>
        {checked && (
          <Svg width="7" height="7" viewBox="0 0 12 12">
            <Path
              d="M2 6.5 L4.8 9.2 L10 3"
              stroke="#ffffff"
              strokeWidth="2"
              fill="none"
            />
          </Svg>
        )}
      </View>
      <Text style={styles.checkboxText}>{label}</Text>
    </View>
  );
}

function ScissorIcon() {
  return (
    <Svg width="10" height="10" viewBox="0 0 24 24">
      <Path
        d="M6 6a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm0 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm2.5-9.5L20 18M20 6L8.5 15.5"
        stroke="#6b7280"
        strokeWidth="2"
        fill="none"
      />
    </Svg>
  );
}

function DottedField({
  label,
  value,
  flex = 1,
}: {
  label: string;
  value?: string | null;
  flex?: number;
}) {
  return (
    <View style={[styles.fieldGroup, { flex }]}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.fieldValueLine}>
        <Text style={styles.fieldValueText}>{value?.trim() || ' '}</Text>
      </View>
    </View>
  );
}

function formatPhones(client: ClientModel): string {
  return [client.tel, client.tel2].filter((v) => v && v.trim() !== '').join(' / ');
}

function formatEmails(client: ClientModel): string {
  return [client.mail, client.mail2].filter((v) => v && v.trim() !== '').join(' / ');
}

function formatAddress(client: ClientModel): string {
  return [client.direction, client.location].filter((v) => v && v.trim() !== '').join(' - ');
}

function formatBrandModel(wo: WorkOrderModel): string {
  return [wo.brand, wo.model].filter((v) => v && v.trim() !== '').join(' / ');
}

function formatApproximate(raw: string | null): string {
  if (!raw || raw.trim() === '') {
    return '';
  }
  const trimmed = raw.trim();
  return trimmed.startsWith('$') ? trimmed : `$ ${trimmed}`;
}

export function WorkOrderDocumentV2({
  wo,
  client,
  logoSrc = '/assets/logoEmpresa.png',
}: {
  wo: WorkOrderModel;
  client: ClientModel;
  logoSrc?: string;
}) {
  const statusTitle = findStatusMeta(wo.last_status).title;
  const equipmentTitle = findEquipmentTitle(wo.equipment_id);
  const phones = formatPhones(client);
  const emails = formatEmails(client);
  const address = formatAddress(client);
  const brandModel = formatBrandModel(wo);
  const equipmentSummary = [equipmentTitle, brandModel].filter(Boolean).join(' — ');
  const approxText = formatApproximate(wo.approximate_amount);
  const finalAmountText =
    wo.final_amount !== null ? `$ ${formatCurrencyAR(wo.final_amount)}` : '';
  const warrantyText = wo.warranty ? `${wo.warranty} Meses` : '';
  const today = todayDDMMYYYY();

  const isTaller = !wo.is_pickup && !wo.is_delivery;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View>
          {/* ================= COPIA TALLER ================= */}
          <View style={styles.card}>
            <View style={styles.headerRow}>
              <View style={styles.headerLeft}>
                {/* eslint-disable-next-line jsx-a11y/alt-text */}
                <Image src={logoSrc} style={styles.headerLogo} />
                <View style={styles.headerTextCol}>
                  <View style={styles.brandRow}>
                    <Text style={styles.brandTitle}>ELECTRÓNICA BUENOS AIRES</Text>
                    <Text style={styles.badgeTaller}>COPIA TALLER</Text>
                  </View>
                  <Text style={styles.subtitle}>
                    Servicio Técnico Especializado • Reparación de Smart TV, Audio y Microondas
                  </Text>
                  <Text style={styles.contactLine}>
                    Av. de las Industrias 3770 - Gral. Pacheco • Tel.: 15 5523-4672 • CUIT: 20-14621889-0
                  </Text>
                </View>
              </View>
              <View style={styles.orderBox}>
                <Text style={styles.orderBoxTitle}>ORDEN DE INGRESO</Text>
                <Text style={styles.orderBoxCode}>N° {wo.code}</Text>
              </View>
            </View>

            {/* 1. DATOS DEL CLIENTE Y RECEPCIÓN */}
            <View style={styles.sectionBanner}>
              <Text style={styles.sectionTitle}>1. DATOS DEL CLIENTE Y RECEPCIÓN</Text>
            </View>

            <View style={styles.fieldRow}>
              <DottedField label="Fecha Ingreso:" value={wo.admission_date} flex={1.1} />
              <DottedField label="Estado:" value={statusTitle} flex={1} />
              <View style={[styles.checkboxRow, { flex: 1.7, justifyContent: 'flex-end' }]}>
                <Text style={styles.fieldLabel}>Modalidad:</Text>
                <PdfCheckbox label="Taller" checked={isTaller} />
                <PdfCheckbox label="Retiro" checked={wo.is_pickup} />
                <PdfCheckbox label="Envío" checked={wo.is_delivery} />
              </View>
            </View>

            <View style={styles.fieldRow}>
              <DottedField label="Cliente:" value={client.name} flex={1.3} />
              <DottedField label="Tel / WhatsApp:" value={phones} flex={1} />
            </View>

            <View style={styles.fieldRow}>
              <DottedField label="Domicilio:" value={address} flex={1.4} />
              <DottedField label="Mail:" value={emails} flex={1} />
            </View>

            {/* 2. DATOS DEL DISPOSITIVO */}
            <View style={styles.sectionBanner}>
              <Text style={styles.sectionTitle}>2. DATOS DEL DISPOSITIVO</Text>
            </View>

            <View style={styles.fieldRow}>
              <DottedField label="Tipo:" value={equipmentTitle} flex={1} />
              <DottedField label="Marca / Modelo:" value={brandModel} flex={1.5} />
              <DottedField label="N° Serie:" value={wo.serial_number} flex={1} />
            </View>

            <View style={styles.fieldRow}>
              <DottedField label="Fecha de Entrega:" value={wo.deliver_date} flex={1} />
              <DottedField label="Garantía:" value={warrantyText} flex={0.9} />
              <DottedField label="Fecha Emisión:" value={today} flex={0.9} />
            </View>

            {/* 3. FALLA MANIFESTADA, OBSERVACIONES E IMPORTES */}
            <View style={styles.sectionBanner}>
              <Text style={styles.sectionTitle}>
                3. FALLA MANIFESTADA, OBSERVACIONES E IMPORTES
              </Text>
            </View>

            <View style={styles.fieldRow}>
              <DottedField label="Falla declarada:" value={wo.failure} />
            </View>

            <View style={styles.fieldRow}>
              <DottedField label="Observaciones:" value={wo.last_observation} />
            </View>

            <View style={styles.fieldRow}>
              <DottedField label="Presupuesto est.:" value={approxText} flex={1} />
              <DottedField label="Importe Final:" value={finalAmountText} flex={1} />
            </View>

            <View style={styles.signaturesRow}>
              <View style={styles.signatureBlock}>
                <View style={styles.signatureLine} />
                <Text style={styles.signatureLabel}>Firma y Aclaración del Cliente</Text>
              </View>
              <View style={styles.signatureBlock}>
                <View style={styles.signatureLine} />
                <Text style={styles.signatureLabel}>Recepción / Técnico Responsable</Text>
              </View>
            </View>
          </View>

          {/* ================= LÍNEA DE CORTE ================= */}
          <View style={styles.cutRow}>
            <View style={styles.cutLine} />
            <View style={styles.cutTextWrap}>
              <ScissorIcon />
              <Text style={styles.cutText}>
                CORTAR AQUÍ — ENTREGAR COMPROBANTE AL CLIENTE
              </Text>
              <ScissorIcon />
            </View>
            <View style={styles.cutLine} />
          </View>

          {/* ================= COMPROBANTE CLIENTE ================= */}
          <View style={styles.card}>
            <View style={styles.headerRow}>
              <View style={styles.headerLeft}>
                {/* eslint-disable-next-line jsx-a11y/alt-text */}
                <Image src={logoSrc} style={styles.headerLogo} />
                <View style={styles.headerTextCol}>
                  <View style={styles.brandRow}>
                    <Text style={styles.brandTitle}>ELECTRÓNICA BUENOS AIRES</Text>
                    <Text style={styles.badgeCliente}>COMPROBANTE CLIENTE</Text>
                  </View>
                  <Text style={styles.subtitle}>
                    Servicio Técnico Especializado • Garantía Escrita en Reparaciones
                  </Text>
                  <Text style={styles.contactLine}>
                    www.elecbuenosaires.com.ar • Tel.: 15 5523-4672 / 15 2459-9666 • Av. de las Industrias 3770 - Gral. Pacheco
                  </Text>
                </View>
              </View>
              <View style={styles.orderBox}>
                <Text style={styles.orderBoxTitle}>ORDEN DE INGRESO</Text>
                <Text style={styles.orderBoxCode}>N° {wo.code}</Text>
              </View>
            </View>

            <View style={styles.fieldRow}>
              <DottedField label="Fecha:" value={wo.admission_date} flex={0.75} />
              <DottedField label="Cliente:" value={client.name} flex={1.2} />
              <DottedField label="Teléfono:" value={phones} flex={1.35} />
            </View>

            <View style={styles.fieldRow}>
              <DottedField label="Equipo:" value={equipmentSummary} flex={1.7} />
              <DottedField label="Estado:" value={statusTitle} flex={0.9} />
              <DottedField label="N° Serie:" value={wo.serial_number} flex={0.9} />
            </View>

            <View style={styles.fieldRow}>
              <DottedField label="Falla declarada:" value={wo.failure} />
            </View>

            <View style={styles.fieldRow}>
              <DottedField label="Observaciones:" value={wo.last_observation} />
            </View>

            <View style={styles.fieldRow}>
              <DottedField label="Presupuesto est.:" value={approxText} flex={1} />
              <DottedField label="Fecha Entrega:" value={wo.deliver_date} flex={0.9} />
              <DottedField label="Garantía:" value={warrantyText} flex={0.8} />
              <DottedField label="Importe Final:" value={finalAmountText} flex={1} />
            </View>

            <View style={styles.conditionsBox}>
              <Text style={styles.conditionsTitle}>CONDICIONES DEL SERVICIO Y GARANTÍA:</Text>
              <Text style={styles.conditionItem}>
                <Text style={styles.conditionBold}>1. Diagnóstico: </Text>
                El tiempo estimado para la elaboración del presupuesto o revisión es de 24 a 72 hs
                hábiles.
              </Text>
              <Text style={styles.conditionItem}>
                <Text style={styles.conditionBold}>2. Retiro: </Text>
                Para retirar el equipo reparado o revisado es{' '}
                <Text style={styles.conditionUnderline}>
                  imprescindible presentar este comprobante
                </Text>
                .
              </Text>
              <Text style={styles.conditionItem}>
                <Text style={styles.conditionBold}>3. Garantía: </Text>
                Todas las reparaciones cuentan con{' '}
                <Text style={styles.conditionBold}>garantía escrita</Text> (cubriendo exclusivamente
                mano de obra y repuestos reemplazados detallados en factura/recibo).
              </Text>
              <Text style={styles.conditionItem}>
                <Text style={styles.conditionBold}>4. Guarda y Custodia: </Text>
                Pasados los 60 días corridos a partir de la notificación de presupuesto o
                finalización del trabajo, los equipos no retirados devengarán costos de
                almacenamiento o se considerarán en abandono según la normativa vigente.
              </Text>
            </View>

            <View style={styles.signaturesRow}>
              <View style={styles.signatureBlock}>
                <View style={styles.signatureLine} />
                <Text style={styles.signatureLabel}>Firma y Aclaración del Cliente</Text>
              </View>
              <View style={styles.signatureBlock}>
                <View style={styles.signatureLine} />
                <Text style={styles.signatureLabel}>
                  Guillermo Medela — Firma y Sello del Taller
                </Text>
              </View>
            </View>
          </View>
        </View>

        <Text style={styles.footer}>Página 1 de 1</Text>
      </Page>
    </Document>
  );
}
