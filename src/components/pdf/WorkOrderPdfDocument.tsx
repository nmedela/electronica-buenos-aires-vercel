'use client';

import React, { useState } from 'react';
import {
  Document,
  Font,
  Image,
  Page,
  PDFDownloadLink,
  PDFViewer,
  StyleSheet,
  Text,
  View,
} from '@react-pdf/renderer';
import { findEquipmentTitle, findStatusMeta, todayDDMMYYYY } from '@/lib/catalogs';
import type { ClientModel, WorkOrderModel } from '@/server/domain/models';
import { WorkOrderDocumentV2 } from './WorkOrderPdfV2Document';

Font.register({
  family: 'Roboto',
  fonts: [
    { src: '/fonts/Roboto-Regular.ttf' },
    { src: '/fonts/Roboto-Regular.ttf', fontWeight: 'bold' },
  ],
});

const styles = StyleSheet.create({
  page: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    width: '95%',
    margin: 5,
    marginLeft: 20,
    marginRight: 20,
    padding: 1,
    flexGrow: 1,
    borderBottomWidth: 1,
    borderBottomColor: '#112131',
    borderBottomStyle: 'solid',
  },
  sectionCol: {
    flexDirection: 'column',
    margin: 5,
    padding: 1,
    flexGrow: 1,
  },
  sectionRow: {
    flexDirection: 'row',
    margin: 5,
    padding: 1,
    flexGrow: 1,
  },
  subSection: {
    margin: 8,
    padding: 1,
    flexGrow: 1,
  },
  container: {
    flexDirection: 'column',
    margin: 5,
    alignItems: 'stretch',
    width: '100%',
  },
  divisor: {
    flexDirection: 'row',
    width: '95%',
    marginLeft: 20,
    marginRight: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#aaaaaa',
    borderBottomStyle: 'solid',
    alignItems: 'stretch',
  },
  title: {
    marginLeft: -10,
    fontSize: 22,
    fontFamily: 'Roboto',
  },
  subtitle: {
    marginLeft: -10,
    flexWrap: 'wrap',
    fontSize: 11,
    fontFamily: 'Roboto',
  },
  itemText: {
    marginLeft: 10,
    marginTop: 10,
    flexWrap: 'wrap',
    color: '#555555',
    fontFamily: 'Roboto',
    fontSize: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#555555',
    borderBottomStyle: 'solid',
  },
  valueText: {
    marginRight: 5,
    marginLeft: 5,
    marginTop: 10,
    backgroundColor: '#eeeeee',
    flexWrap: 'wrap',
    fontSize: 12,
    fontFamily: 'Roboto',
    paddingHorizontal: 4,
  },
});

function WorkOrderDocument({ wo, client }: { wo: WorkOrderModel; client: ClientModel }) {
  const statusDate = todayDDMMYYYY();
  const statusTitle = findStatusMeta(wo.last_status).title;
  const equipmentTitle = findEquipmentTitle(wo.equipment_id);

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.container}>
          <View style={styles.header}>
            <View style={{ margin: 8, padding: 1 }}>
              {/* eslint-disable-next-line jsx-a11y/alt-text */}
              <Image
                src="/assets/logoEmpresa.png"
                style={{ width: 110, height: 110, padding: 8, backgroundColor: 'white' }}
              />
            </View>

            <View style={styles.subSection}>
              <Text style={styles.title}>Electrónica Buenos Aires</Text>
              <Text style={styles.subtitle}>
                Servicio técnico - Service TV - Service Microondas
              </Text>
              <Text style={styles.subtitle}>www.elecbuenosaires.com.ar</Text>
              <Text style={styles.subtitle}>
                Tel.: 15 5523-4672 - Av. de las industrias 3770 - Gral. Pacheco.
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
                {/* eslint-disable-next-line jsx-a11y/alt-text */}
                <Image
                  src="/assets/electrosaturno-logo.png"
                  style={{ width: 120, height: 40, marginRight: 10, backgroundColor: 'white' }}
                />
                <Text style={{ fontSize: 11, fontFamily: 'Roboto' }}>
                  Tel.: 15 2459-9666 - www.electrosaturno.com.ar
                </Text>
              </View>
              <View style={{ marginTop: 4, alignItems: 'flex-end', paddingRight: 16 }}>
                <Text style={{ fontSize: 11, fontFamily: 'Roboto' }}>CUIT: 20-14621889-0</Text>
              </View>
            </View>
          </View>

          <View style={styles.sectionRow}>
            <View style={styles.sectionRow}>
              <Text style={styles.itemText}>Código de orden:</Text>
              <Text style={styles.valueText}>{wo.code}</Text>
            </View>
            <View style={styles.sectionRow}>
              <Text style={styles.itemText}>Estado orden:</Text>
              <Text style={styles.valueText}>{statusTitle}</Text>
            </View>
            <View style={styles.sectionRow}>
              <Text style={styles.itemText}>Fecha de Ingreso:</Text>
              {wo.admission_date && <Text style={styles.valueText}>{wo.admission_date}</Text>}
            </View>
          </View>

          <View style={styles.divisor} />

          <View style={styles.sectionRow}>
            <Text style={styles.itemText}>Señor/a:</Text>
            <Text style={styles.valueText}>{client.name}</Text>
          </View>

          <View style={styles.sectionRow}>
            <View style={styles.sectionRow}>
              <Text style={styles.itemText}>Teléfono:</Text>
              {client.tel && <Text style={styles.valueText}>{client.tel}</Text>}
            </View>
            <View style={styles.sectionRow}>
              <Text style={styles.itemText}>Tel. 2:</Text>
              {client.tel2 && <Text style={styles.valueText}>{client.tel2}</Text>}
            </View>
          </View>

          <View style={styles.sectionRow}>
            <View style={styles.sectionRow}>
              <Text style={styles.itemText}>Mail:</Text>
              {client.mail && <Text style={styles.valueText}>{client.mail}</Text>}
            </View>
            <View style={styles.sectionRow}>
              <Text style={styles.itemText}>Mail 2:</Text>
              {client.mail2 && <Text style={styles.valueText}>{client.mail2}</Text>}
            </View>
          </View>

          <View style={styles.sectionRow}>
            <Text style={styles.itemText}>Domicilio:</Text>
            {client.direction && <Text style={styles.valueText}>{client.direction}</Text>}
            {client.location && <Text style={styles.valueText}>{client.location}</Text>}
          </View>

          <View style={styles.divisor} />

          <View style={styles.sectionRow}>
            <View style={styles.sectionRow}>
              <Text style={styles.itemText}>Equipo:</Text>
              <Text style={styles.valueText}>{equipmentTitle}</Text>
            </View>
            <View style={styles.sectionRow}>
              <Text style={styles.itemText}>Marca:</Text>
              {wo.brand && <Text style={styles.valueText}>{wo.brand}</Text>}
            </View>
            <View style={styles.sectionRow}>
              <Text style={styles.itemText}>Modelo:</Text>
              {wo.model && <Text style={styles.valueText}>{wo.model}</Text>}
            </View>
          </View>

          <View style={styles.sectionCol}>
            <View style={styles.sectionRow}>
              <Text style={styles.itemText}>Monto aproximado:</Text>
              {wo.approximate_amount && (
                <Text style={styles.valueText}>{wo.approximate_amount}</Text>
              )}
            </View>
            <View style={styles.sectionRow}>
              <Text style={styles.itemText}>Falla:</Text>
              {wo.failure && <Text style={styles.valueText}>{wo.failure}</Text>}
            </View>
            <View style={styles.sectionRow}>
              <Text style={styles.itemText}>Observaciones:</Text>
              {wo.last_observation && <Text style={styles.valueText}>{wo.last_observation}</Text>}
            </View>
          </View>

          <View style={styles.sectionRow}>
            <View style={styles.sectionRow}>
              <Text style={styles.itemText}>Fecha de entrega:</Text>
              {wo.deliver_date && <Text style={styles.valueText}>{wo.deliver_date}</Text>}
            </View>
            <View style={styles.sectionRow}>
              <Text style={styles.itemText}>Garantía:</Text>
              {wo.warranty && <Text style={styles.valueText}>{wo.warranty} Meses</Text>}
            </View>
          </View>

          <View style={styles.sectionRow}>
            <Text
              style={[styles.itemText, { borderBottomWidth: 0, fontSize: 16, color: '#000000' }]}
            >
              IMPORTE FINAL:
            </Text>
            {wo.final_amount !== null && (
              <Text style={[styles.valueText, { fontSize: 16 }]}>${wo.final_amount}</Text>
            )}
          </View>

          <View style={{ ...styles.sectionRow, marginTop: 28, justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={styles.itemText}>Fecha actual:</Text>
              <Text style={styles.valueText}>{statusDate}</Text>
            </View>
            <View style={{ alignItems: 'center', marginRight: 30 }}>
              <Text style={{ fontSize: 15, fontFamily: 'Roboto' }}>Guillermo Medela</Text>
              <Text style={{ fontSize: 12, color: '#555555', fontFamily: 'Roboto' }}>
                - Titular -
              </Text>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
}

export default function WorkOrderPdfViewer({
  wo,
  client,
}: {
  wo: WorkOrderModel;
  client: ClientModel;
}) {
  const [version, setVersion] = useState<'v2' | 'v1'>('v2');

  const activeDocument =
    version === 'v2' ? (
      <WorkOrderDocumentV2 wo={wo} client={client} />
    ) : (
      <WorkOrderDocument wo={wo} client={client} />
    );

  const fileSuffix = version === 'v2' ? '-talonario' : '';

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex overflow-hidden rounded border border-[#3f51b5] bg-white shadow-xs">
          <button
            type="button"
            onClick={() => setVersion('v2')}
            className={`cursor-pointer px-4 py-2 text-xs font-medium uppercase tracking-wider transition-colors ${
              version === 'v2'
                ? 'bg-[#0f2174] text-white'
                : 'text-[#0f2174] hover:bg-black/[0.04]'
            }`}
          >
            Versión 2 (Talonario)
          </button>
          <button
            type="button"
            onClick={() => setVersion('v1')}
            className={`cursor-pointer border-l border-[#3f51b5] px-4 py-2 text-xs font-medium uppercase tracking-wider transition-colors ${
              version === 'v1'
                ? 'bg-[#0f2174] text-white'
                : 'text-[#0f2174] hover:bg-black/[0.04]'
            }`}
          >
            Versión 1 (Clásica)
          </button>
        </div>

        <PDFDownloadLink
          key={version}
          document={activeDocument}
          fileName={`${wo.code || `OT-${wo.id}`}${fileSuffix}.pdf`}
          className="inline-flex items-center gap-2 rounded bg-[#3f51b5] px-4 py-2 text-sm font-medium uppercase tracking-wider text-white shadow hover:bg-[#303f9f]"
        >
          {({ loading }) => (
            <>
              <i className="material-icons !text-lg">download</i>
              <span>{loading ? 'Generando PDF...' : 'Descargar PDF'}</span>
            </>
          )}
        </PDFDownloadLink>
      </div>

      <div className="mui-paper overflow-hidden">
        <PDFViewer key={version} style={{ width: '100%', height: '780px', border: 'none' }}>
          {activeDocument}
        </PDFViewer>
      </div>
    </div>
  );
}
