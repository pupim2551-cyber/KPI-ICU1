import * as XLSX from 'xlsx';
import {
  DimensionId,
  DriveItem,
  FiscalYear,
  FISCAL_YEARS,
  IncidentLogEntry,
  KPIDefinition,
  MonthlyUnitRecord,
  PatientUnitGroup,
  QualityInnovationEntry,
} from '../types/kpi';
import { DEFAULT_KPI_DEFINITIONS, DIMENSIONS } from '../data/kpiCatalog';

const DRIVE_API = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3';
const SHEETS_API = 'https://sheets.googleapis.com/v4/spreadsheets';

export const TAB_MONTHLY = 'Monthly_KPI_Data';
export const TAB_INCIDENTS = 'Incident_Complaint_Log';
export const TAB_QUALITY = 'Staff_Innovation_Log';
export const TAB_METADATA = 'KPI_Targets_Metadata';

async function apiFetch<T>(url: string, token: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    let message = `Google API Error (${res.status})`;
    try {
      const errJson = await res.json();
      if (errJson?.error?.message) {
        message = errJson.error.message;
      }
    } catch {
      // ignore non-json body
    }
    throw new Error(message);
  }

  if (res.status === 204) {
    return {} as T;
  }
  return (await res.json()) as T;
}

export async function listDriveFoldersAndSheets(token: string): Promise<{
  folders: DriveItem[];
  spreadsheets: DriveItem[];
}> {
  const q = encodeURIComponent(
    "trashed = false and (mimeType = 'application/vnd.google-apps.folder' or mimeType = 'application/vnd.google-apps.spreadsheet')"
  );
  const fields = encodeURIComponent('files(id, name, mimeType, webViewLink, modifiedTime, parents)');
  const data = await apiFetch<{ files: DriveItem[] }>(
    `${DRIVE_API}/files?q=${q}&fields=${fields}&orderBy=modifiedTime desc&pageSize=50`,
    token
  );
  const files = data.files || [];
  return {
    folders: files.filter((f) => f.mimeType === 'application/vnd.google-apps.folder'),
    spreadsheets: files.filter((f) => f.mimeType === 'application/vnd.google-apps.spreadsheet'),
  };
}

export async function createDriveFolder(
  token: string,
  name: string,
  parentId?: string
): Promise<DriveItem> {
  const body: Record<string, unknown> = {
    name,
    mimeType: 'application/vnd.google-apps.folder',
  };
  if (parentId) {
    body.parents = [parentId];
  }
  return apiFetch<DriveItem>(
    `${DRIVE_API}/files?fields=id,name,mimeType,webViewLink,modifiedTime`,
    token,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }
  );
}

const MONTHLY_HEADERS = [
  'Record_ID',
  'Fiscal_Year',
  'Month_Index',
  'Month_Name_TH',
  'Period_Label',
  'Unit_Name',
  'Patient_Days',
  'Ventilator_Days',
  'Foley_Days',
  'Admitted_Patients',
  'KPI01_NI_Count',
  'KPI02a_VAP_Count',
  'KPI02b_CAUTI_Count',
  'KPI02c_LRI_Pneumonia_Count',
  'KPI08_Staff_Infection_Count',
  'KPI03a_Extubation_NoReintub',
  'KPI03b_Extubation_Reintub',
  'KPI04_Pressure_Injury_2_4',
  'KPI05_ID_Error',
  'KPI06_Blood_Transfusion_Error',
  'KPI07a_Med_Error',
  'KPI07b_Repeat_Drug_Allergy',
  'KPI09_Wrong_Surg_Proc',
  'KPI10a_Phlebitis',
  'KPI10b_Extravasation',
  'KPI11_Lab_Delay_Error',
  'KPI12_Fall_Count',
  'KPI13_Satisfaction_Pct',
  'KPI13_Respondents',
  'KPI14_Staff_Complaints',
  'KPI17_Audit_Chart_Pct',
  'KPI17_Sample_Size',
  'Total_RN_Count',
  'KPI15_Trained_Critical_RN',
  'KPI16_Innovation_Count',
  'Calc_NI_per_1000_PD',
  'Calc_VAP_per_1000_PD',
  'Calc_CAUTI_per_1000_PD',
  'Calc_LRI_per_1000_PD',
  'Calc_PI_per_1000_PD',
  'Custom_KPI_Values_JSON',
];

const INCIDENT_HEADERS = [
  'Incident_ID',
  'Fiscal_Year',
  'Date',
  'KPI_Number',
  'KPI_SubType',
  'Patient_Group',
  'Staff_Name',
  'Severity',
  'Description',
  'Action_Taken',
  'Status',
];

const QUALITY_HEADERS = [
  'Entry_ID',
  'Fiscal_Year',
  'Date',
  'KPI_Number',
  'Title',
  'Owner_Or_Staff_Name',
  'Category',
  'Metric_Value',
  'Outcome_Summary',
  'Status',
];

const METADATA_HEADERS = [
  'KPI_Code',
  'KPI_No',
  'Dimension_Code',
  'Dimension_Name_TH',
  'KPI_Name_TH',
  'KPI_Name_EN',
  'Unit',
  'Target_Value',
  'Warn_Threshold',
  'Target_Direction',
  'Target_Display',
  'Is_Custom',
  'Aggregate_Mode',
];

function serializeMonthlyRow(r: MonthlyUnitRecord): (string | number)[] {
  const per1000 = (n: number) =>
    r.patientDays > 0 ? Number(((n / r.patientDays) * 1000).toFixed(3)) : 0;
  return [
    r.id,
    r.fiscalYear,
    r.monthIndex,
    r.monthLabelTh,
    r.calendarMonthYear,
    r.unitName || 'ICU 1',
    r.patientDays,
    r.ventilatorDays,
    r.foleyDays,
    r.admittedPatients,
    r.niCount,
    r.vapCount,
    r.cautiCount,
    r.lriPneumoniaCount,
    r.staffInfectionCount,
    r.extubationNoReintubation,
    r.extubationReintubation,
    r.pressureInjuryStage2to4,
    r.idErrorCount,
    r.bloodTransfusionErrorCount,
    r.medErrorCount,
    r.repeatDrugAllergyCount,
    r.wrongSurgeryProcedureCount,
    r.phlebitisCount,
    r.extravasationCount,
    r.labDelayOrErrorCount,
    r.fallCount,
    r.satisfactionPercent,
    r.satisfactionRespondents,
    r.staffComplaintCount,
    r.auditChartPercent,
    r.auditChartSampleSize,
    r.totalRegisteredNurses,
    r.trainedCriticalCareNurses,
    r.innovationProjectCount,
    per1000(r.niCount),
    per1000(r.vapCount),
    per1000(r.cautiCount),
    per1000(r.lriPneumoniaCount),
    per1000(r.pressureInjuryStage2to4),
    JSON.stringify(r.customValues ?? {}),
  ];
}

function serializeIncidentRow(i: IncidentLogEntry): (string | number)[] {
  return [
    i.id,
    i.fiscalYear,
    i.date,
    i.kpiNumber,
    i.kpiSubType,
    i.patientGroup,
    i.staffName,
    i.severity,
    i.description,
    i.actionTaken,
    i.status,
  ];
}

function serializeQualityRow(q: QualityInnovationEntry): (string | number)[] {
  return [
    q.id,
    q.fiscalYear,
    q.date,
    q.kpiNumber,
    q.title,
    q.ownerOrStaffName,
    q.category,
    q.metricValue,
    q.outcomeSummary,
    q.status,
  ];
}

function serializeMetadataRows(definitions: KPIDefinition[]): (string | number)[][] {
  return definitions.map((def) => {
    const dim = DIMENSIONS.find((d) => d.id === def.dimension);
    return [
      def.code,
      def.id,
      dim?.code ?? `D${def.dimension}`,
      dim?.titleTh ?? '',
      def.nameTh,
      def.nameEn,
      def.unitLabel,
      def.targetValue,
      def.warnThreshold,
      def.direction,
      def.targetDisplay,
      def.isCustom ? 'TRUE' : 'FALSE',
      def.aggregateMode || (def.isRatePer1000Days ? 'rate_per_1000_pd' : 'sum'),
    ];
  });
}

export async function createFiscalYearSpreadsheet(
  token: string,
  fiscalYear: FiscalYear,
  folderId: string | undefined,
  monthlyRecords: MonthlyUnitRecord[],
  incidents: IncidentLogEntry[],
  qualityLogs: QualityInnovationEntry[],
  kpiDefinitions: KPIDefinition[] = DEFAULT_KPI_DEFINITIONS
): Promise<{ spreadsheetId: string; title: string; webViewLink: string }> {
  const title = `ICU1_KPI_FY${fiscalYear}_Data`;
  const created = await apiFetch<{
    spreadsheetId: string;
    spreadsheetUrl: string;
    sheets: { properties: { sheetId: number; title: string } }[];
  }>(SHEETS_API, token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      properties: { title, locale: 'th_TH' },
      sheets: [
        { properties: { title: TAB_MONTHLY, gridProperties: { frozenRowCount: 1 } } },
        { properties: { title: TAB_INCIDENTS, gridProperties: { frozenRowCount: 1 } } },
        { properties: { title: TAB_QUALITY, gridProperties: { frozenRowCount: 1 } } },
        { properties: { title: TAB_METADATA, gridProperties: { frozenRowCount: 1 } } },
      ],
    }),
  });

  const spreadsheetId = created.spreadsheetId;

  if (folderId) {
    const meta = await apiFetch<{ parents?: string[] }>(
      `${DRIVE_API}/files/${spreadsheetId}?fields=parents`,
      token
    );
    const previousParents = (meta.parents || []).join(',');
    await apiFetch(
      `${DRIVE_API}/files/${spreadsheetId}?addParents=${encodeURIComponent(folderId)}&removeParents=${encodeURIComponent(previousParents)}&fields=id,parents`,
      token,
      { method: 'PATCH' }
    );
  }

  await syncFiscalYearToSheet(
    token,
    spreadsheetId,
    monthlyRecords,
    incidents,
    qualityLogs,
    kpiDefinitions
  );

  return {
    spreadsheetId,
    title,
    webViewLink: created.spreadsheetUrl,
  };
}

export async function readSpreadsheetMetadata(
  token: string,
  spreadsheetId: string
): Promise<{ title: string; sheetTitles: string[]; spreadsheetUrl: string }> {
  const data = await apiFetch<{
    spreadsheetUrl: string;
    properties: { title: string };
    sheets: { properties: { title: string } }[];
  }>(
    `${SHEETS_API}/${spreadsheetId}?fields=spreadsheetUrl,properties.title,sheets.properties.title`,
    token
  );
  return {
    title: data.properties?.title || 'Untitled Spreadsheet',
    sheetTitles: (data.sheets || []).map((s) => s.properties.title),
    spreadsheetUrl: data.spreadsheetUrl,
  };
}

export async function syncFiscalYearToSheet(
  token: string,
  spreadsheetId: string,
  monthlyRecords: MonthlyUnitRecord[],
  incidents: IncidentLogEntry[],
  qualityLogs: QualityInnovationEntry[],
  kpiDefinitions: KPIDefinition[] = DEFAULT_KPI_DEFINITIONS
): Promise<void> {
  const meta = await readSpreadsheetMetadata(token, spreadsheetId);
  const requiredTabs = [TAB_MONTHLY, TAB_INCIDENTS, TAB_QUALITY, TAB_METADATA];
  const missingTabs = requiredTabs.filter((t) => !meta.sheetTitles.includes(t));

  if (missingTabs.length > 0) {
    await apiFetch(`${SHEETS_API}/${spreadsheetId}:batchUpdate`, token, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        requests: missingTabs.map((title) => ({
          addSheet: { properties: { title, gridProperties: { frozenRowCount: 1 } } },
        })),
      }),
    });
  }

  await apiFetch(`${SHEETS_API}/${spreadsheetId}/values:batchClear`, token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ranges: [
        `${TAB_MONTHLY}!A1:AP500`,
        `${TAB_INCIDENTS}!A1:K1000`,
        `${TAB_QUALITY}!A1:J1000`,
        `${TAB_METADATA}!A1:M200`,
      ],
    }),
  });

  const dataPayload = [
    {
      range: `${TAB_MONTHLY}!A1`,
      values: [MONTHLY_HEADERS, ...monthlyRecords.map(serializeMonthlyRow)],
    },
    {
      range: `${TAB_INCIDENTS}!A1`,
      values: [INCIDENT_HEADERS, ...incidents.map(serializeIncidentRow)],
    },
    {
      range: `${TAB_QUALITY}!A1`,
      values: [QUALITY_HEADERS, ...qualityLogs.map(serializeQualityRow)],
    },
    {
      range: `${TAB_METADATA}!A1`,
      values: [METADATA_HEADERS, ...serializeMetadataRows(kpiDefinitions)],
    },
  ];

  await apiFetch(`${SHEETS_API}/${spreadsheetId}/values:batchUpdate`, token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      valueInputOption: 'USER_ENTERED',
      data: dataPayload,
    }),
  });
}

function normalizeFiscalYear(raw: string): FiscalYear {
  return (FISCAL_YEARS as readonly string[]).includes(raw)
    ? (raw as FiscalYear)
    : '2570';
}

export async function loadFiscalYearFromSheet(
  token: string,
  spreadsheetId: string
): Promise<{
  title: string;
  spreadsheetUrl: string;
  records: MonthlyUnitRecord[];
  incidents: IncidentLogEntry[];
  qualityLogs: QualityInnovationEntry[];
  customDefinitions?: KPIDefinition[];
}> {
  const meta = await readSpreadsheetMetadata(token, spreadsheetId);
  if (!meta.sheetTitles.includes(TAB_MONTHLY)) {
    throw new Error(
      `ไม่พบแท็บ "${TAB_MONTHLY}" ในไฟล์ "${meta.title}" กรุณาเลือกไฟล์ที่สร้างจากระบบ ICU 1 หรือกดสร้างสเปรดชีตใหม่`
    );
  }

  const hasIncidents = meta.sheetTitles.includes(TAB_INCIDENTS);
  const hasQuality = meta.sheetTitles.includes(TAB_QUALITY);
  const hasMetadata = meta.sheetTitles.includes(TAB_METADATA);

  const ranges = [`${TAB_MONTHLY}!A2:AP500`];
  if (hasIncidents) ranges.push(`${TAB_INCIDENTS}!A2:K1000`);
  if (hasQuality) ranges.push(`${TAB_QUALITY}!A2:J1000`);
  if (hasMetadata) ranges.push(`${TAB_METADATA}!A2:M200`);

  const rangeQuery = ranges.map((r) => `ranges=${encodeURIComponent(r)}`).join('&');
  const res = await apiFetch<{
    valueRanges: { range: string; values?: string[][] }[];
  }>(`${SHEETS_API}/${spreadsheetId}/values:batchGet?${rangeQuery}`, token);

  let cursor = 0;
  const monthlyRows = res.valueRanges?.[cursor++]?.values ?? [];
  const incidentRows = hasIncidents ? res.valueRanges?.[cursor++]?.values ?? [] : [];
  const qualityRows = hasQuality ? res.valueRanges?.[cursor++]?.values ?? [] : [];
  const metadataRows = hasMetadata ? res.valueRanges?.[cursor++]?.values ?? [] : [];

  const toNum = (val: unknown) => {
    const n = Number(val);
    return Number.isFinite(n) ? n : 0;
  };

  const parseCustomJson = (raw: unknown): Record<string, number> => {
    if (typeof raw !== 'string' || !raw.trim()) return {};
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        const clean: Record<string, number> = {};
        for (const [k, v] of Object.entries(parsed)) {
          clean[k] = toNum(v);
        }
        return clean;
      }
    } catch {
      // ignore invalid JSON
    }
    return {};
  };

  const records: MonthlyUnitRecord[] = monthlyRows
    .filter((row) => row.length >= 6 && row[0])
    .map((row) => ({
      id: String(row[0]),
      fiscalYear: normalizeFiscalYear(String(row[1])),
      monthIndex: toNum(row[2]) || 1,
      monthLabelTh: String(row[3] || ''),
      calendarMonthYear: String(row[4] || ''),
      unitName: String(row[5] || 'ICU 1'),
      patientDays: toNum(row[6]),
      ventilatorDays: toNum(row[7]),
      foleyDays: toNum(row[8]),
      admittedPatients: toNum(row[9]),
      niCount: toNum(row[10]),
      vapCount: toNum(row[11]),
      cautiCount: toNum(row[12]),
      lriPneumoniaCount: toNum(row[13]),
      staffInfectionCount: toNum(row[14]),
      extubationNoReintubation: toNum(row[15]),
      extubationReintubation: toNum(row[16]),
      pressureInjuryStage2to4: toNum(row[17]),
      idErrorCount: toNum(row[18]),
      bloodTransfusionErrorCount: toNum(row[19]),
      medErrorCount: toNum(row[20]),
      repeatDrugAllergyCount: toNum(row[21]),
      wrongSurgeryProcedureCount: toNum(row[22]),
      phlebitisCount: toNum(row[23]),
      extravasationCount: toNum(row[24]),
      labDelayOrErrorCount: toNum(row[25]),
      fallCount: toNum(row[26]),
      satisfactionPercent: toNum(row[27]),
      satisfactionRespondents: toNum(row[28]),
      staffComplaintCount: toNum(row[29]),
      auditChartPercent: toNum(row[30]),
      auditChartSampleSize: toNum(row[31]),
      totalRegisteredNurses: toNum(row[32]),
      trainedCriticalCareNurses: toNum(row[33]),
      innovationProjectCount: toNum(row[34]),
      customValues: parseCustomJson(row[40]),
    }));

  const incidents: IncidentLogEntry[] = incidentRows
    .filter((row) => row.length >= 5 && row[0])
    .map((row) => ({
      id: String(row[0]),
      fiscalYear: normalizeFiscalYear(String(row[1])),
      date: String(row[2] || ''),
      kpiNumber: (toNum(row[3]) || 14) as IncidentLogEntry['kpiNumber'],
      kpiSubType: String(row[4] || ''),
      patientGroup: (String(row[5]) as PatientUnitGroup) || 'general',
      staffName: String(row[6] || ''),
      severity: (String(row[7]) as IncidentLogEntry['severity']) || 'ระดับต่ำ (A-B)',
      description: String(row[8] || ''),
      actionTaken: String(row[9] || ''),
      status: (String(row[10]) as IncidentLogEntry['status']) || 'แก้ไขแล้วเสร็จ',
    }));

  const qualityLogs: QualityInnovationEntry[] = qualityRows
    .filter((row) => row.length >= 5 && row[0])
    .map((row) => ({
      id: String(row[0]),
      fiscalYear: normalizeFiscalYear(String(row[1])),
      date: String(row[2] || ''),
      kpiNumber: (toNum(row[3]) || 16) as QualityInnovationEntry['kpiNumber'],
      title: String(row[4] || ''),
      ownerOrStaffName: String(row[5] || ''),
      category: (String(row[6]) as QualityInnovationEntry['category']) || 'CQI / นวัตกรรมหน่วยงาน',
      metricValue: String(row[7] || ''),
      outcomeSummary: String(row[8] || ''),
      status: (String(row[9]) as QualityInnovationEntry['status']) || 'กำลังดำเนินการ',
    }));

  let customDefinitions: KPIDefinition[] | undefined;
  if (metadataRows.length > 0) {
    const defaultIds = new Set(DEFAULT_KPI_DEFINITIONS.map((d) => d.id));
    const updatedDefaults = DEFAULT_KPI_DEFINITIONS.map((def) => {
      const match = metadataRows.find((r) => toNum(r[1]) === def.id);
      if (!match || match.length < 11) return def;
      const dir = match[9] as KPIDefinition['direction'];
      return {
        ...def,
        targetValue: toNum(match[7]),
        warnThreshold: toNum(match[8]),
        direction: ['lte', 'gte', 'eq_zero'].includes(dir) ? dir : def.direction,
        targetDisplay: String(match[10] || def.targetDisplay),
      };
    });

    const extraCustomDefs: KPIDefinition[] = metadataRows
      .filter((r) => r.length >= 11 && !defaultIds.has(toNum(r[1])) && toNum(r[1]) > 0)
      .map((r) => {
        const dir = r[9] as KPIDefinition['direction'];
        const dimNum = Number(String(r[2] || 'D1').replace(/[^0-9]/g, '')) || 1;
        const dimId = ([1, 2, 3, 4].includes(dimNum) ? dimNum : 1) as DimensionId;
        const agg = String(r[12] || 'sum') as NonNullable<KPIDefinition['aggregateMode']>;
        return {
          id: toNum(r[1]),
          code: String(r[0] || `KPI-${r[1]}`),
          dimension: dimId,
          nameTh: String(r[4] || ''),
          nameEn: String(r[5] || ''),
          unitLabel: String(r[6] || 'ครั้ง'),
          formulaDescription: 'ตัวชี้วัดเพิ่มเติมของหน่วยงาน ICU 1',
          targetValue: toNum(r[7]),
          warnThreshold: toNum(r[8]),
          direction: ['lte', 'gte', 'eq_zero'].includes(dir) ? dir : 'lte',
          targetDisplay: String(r[10] || ''),
          isRatePer1000Days: agg === 'rate_per_1000_pd',
          isCustom: true,
          aggregateMode: ['sum', 'avg', 'rate_per_1000_pd', 'latest'].includes(agg) ? agg : 'sum',
        };
      });

    customDefinitions = [...updatedDefaults, ...extraCustomDefs];
  }

  return {
    title: meta.title,
    spreadsheetUrl: meta.spreadsheetUrl,
    records,
    incidents,
    qualityLogs,
    customDefinitions,
  };
}

export function exportFiscalYearToExcel(
  fiscalYear: FiscalYear,
  records: MonthlyUnitRecord[],
  incidents: IncidentLogEntry[],
  qualityLogs: QualityInnovationEntry[],
  kpiDefinitions: KPIDefinition[] = DEFAULT_KPI_DEFINITIONS
): void {
  const customDefs = kpiDefinitions.filter((d) => d.isCustom);
  const monthlyHeaderRow = [
    ...MONTHLY_HEADERS.slice(0, -1),
    ...customDefs.map((d) => `${d.code}_${d.nameTh} (${d.unitLabel})`),
  ];

  const monthlyDataRows = records.map((r) => {
    const baseRow = serializeMonthlyRow(r).slice(0, -1);
    const customCols = customDefs.map((d) => Number(r.customValues?.[String(d.id)] ?? 0));
    return [...baseRow, ...customCols];
  });

  const wb = XLSX.utils.book_new();

  const wsMonthly = XLSX.utils.aoa_to_sheet([monthlyHeaderRow, ...monthlyDataRows]);
  XLSX.utils.book_append_sheet(wb, wsMonthly, TAB_MONTHLY);

  const wsIncidents = XLSX.utils.aoa_to_sheet([
    INCIDENT_HEADERS,
    ...incidents.map(serializeIncidentRow),
  ]);
  XLSX.utils.book_append_sheet(wb, wsIncidents, TAB_INCIDENTS);

  const wsQuality = XLSX.utils.aoa_to_sheet([
    QUALITY_HEADERS,
    ...qualityLogs.map(serializeQualityRow),
  ]);
  XLSX.utils.book_append_sheet(wb, wsQuality, TAB_QUALITY);

  const wsMetadata = XLSX.utils.aoa_to_sheet([
    METADATA_HEADERS,
    ...serializeMetadataRows(kpiDefinitions),
  ]);
  XLSX.utils.book_append_sheet(wb, wsMetadata, TAB_METADATA);

  XLSX.writeFile(wb, `ICU1_KPI_FY${fiscalYear}_RawData.xlsx`);
}

export function buildCsvContent(records: MonthlyUnitRecord[]): string {
  const rows = [MONTHLY_HEADERS, ...records.map(serializeMonthlyRow)];
  return (
    '\uFEFF' +
    rows
      .map((row) =>
        row
          .map((cell) => {
            const s = String(cell ?? '');
            return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
          })
          .join(',')
      )
      .join('\n')
  );
}

export async function uploadCsvBackupToDrive(
  token: string,
  fileName: string,
  csvContent: string,
  folderId?: string
): Promise<DriveItem> {
  const metadata: Record<string, unknown> = {
    name: fileName,
    mimeType: 'text/csv',
  };
  if (folderId) {
    metadata.parents = [folderId];
  }

  const boundary = 'icu1_kpi_boundary_' + Date.now();
  const multipartBody =
    `--${boundary}\r\n` +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    JSON.stringify(metadata) +
    `\r\n--${boundary}\r\n` +
    'Content-Type: text/csv; charset=UTF-8\r\n\r\n' +
    csvContent +
    `\r\n--${boundary}--`;

  return apiFetch<DriveItem>(
    `${DRIVE_UPLOAD_API}/files?uploadType=multipart&fields=id,name,webViewLink,modifiedTime`,
    token,
    {
      method: 'POST',
      headers: {
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: multipartBody,
    }
  );
}
