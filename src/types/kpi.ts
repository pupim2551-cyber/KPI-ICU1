export const FISCAL_YEARS = [
  '2570',
  '2571',
  '2572',
  '2573',
  '2574',
  '2575',
  '2576',
  '2577',
  '2578',
  '2579',
  '2580',
  '2581',
  '2582',
  '2583',
  '2584',
] as const;

export type FiscalYear = (typeof FISCAL_YEARS)[number];

// Optional patient type tag used strictly in individual Incident/Complaint logs
export type PatientUnitGroup = 'med' | 'surg' | 'covid_airborne' | 'general';

export type DimensionId = 1 | 2 | 3 | 4;

export type KPIStatus = 'pass' | 'watch' | 'alert' | 'pending';

export interface DimensionMeta {
  id: DimensionId;
  code: string;
  titleTh: string;
  titleEn: string;
  description: string;
}

export interface KPIDefinition {
  id: number;
  code: string;
  dimension: DimensionId;
  nameTh: string;
  nameEn: string;
  unitLabel: string;
  formulaDescription: string;
  targetValue: number;
  targetDisplay: string;
  direction: 'lte' | 'gte' | 'eq_zero';
  warnThreshold: number;
  isRatePer1000Days?: boolean;
  subItems?: string[];
  isCustom?: boolean;
  aggregateMode?: 'sum' | 'avg' | 'rate_per_1000_pd' | 'latest';
}

export interface MonthlyUnitRecord {
  id: string;
  fiscalYear: FiscalYear;
  monthIndex: number; // 1 = ต.ค., ..., 12 = ก.ย.
  monthLabelTh: string;
  calendarMonthYear: string; // e.g., "ต.ค. 69"
  unitName: string; // "ICU 1"

  // Denominators
  patientDays: number;
  ventilatorDays: number;
  foleyDays: number;
  admittedPatients: number;

  // Dimension 1: Infection Control (KPI 1, 2, 8)
  niCount: number; // KPI 1: Total NI count
  vapCount: number; // KPI 2a: VAP
  cautiCount: number; // KPI 2b: CAUTI
  lriPneumoniaCount: number; // KPI 2c: LRI / Non-VAP Pneumonia
  staffInfectionCount: number; // KPI 8: บุคลากรติดเชื้อ (ราย)

  // Dimension 2: Patient Safety & Incidents (KPI 3, 4, 5, 6, 7, 9, 10, 11, 12)
  extubationNoReintubation: number; // KPI 3a: ดึงท่อช่วยหายใจ ไม่ต้องใส่ใหม่ (ครั้ง)
  extubationReintubation: number; // KPI 3b: ดึงท่อช่วยหายใจ ต้องใส่ใหม่ (ครั้ง)
  pressureInjuryStage2to4: number; // KPI 4: แผลกดทับระดับ 2-4 (ครั้ง/ราย)
  idErrorCount: number; // KPI 5: การระบุตัวตนผิดพลาด (ครั้ง)
  bloodTransfusionErrorCount: number; // KPI 6: การให้เลือดผิดคน/ผิดหมู่/ผิดชนิด (ครั้ง)
  medErrorCount: number; // KPI 7a: Medication Error (ครั้ง)
  repeatDrugAllergyCount: number; // KPI 7b: การแพ้ยาซ้ำ (ครั้ง)
  wrongSurgeryProcedureCount: number; // KPI 9: ผ่าตัด/หัตถการผิดคน ผิดข้าง ผิดหัตถการ (ครั้ง)
  phlebitisCount: number; // KPI 10a: Phlebitis (ครั้ง)
  extravasationCount: number; // KPI 10b: Extravasation (ครั้ง)
  labDelayOrErrorCount: number; // KPI 11: รายงาน Lab ล่าช้า/ไม่ถูกต้อง (ครั้ง)
  fallCount: number; // KPI 12: พลัดตกหกล้ม (ครั้ง)

  // Dimension 3: Service Quality & Satisfaction (KPI 13, 14, 17)
  satisfactionPercent: number; // KPI 13: ความพึงพอใจของผู้รับบริการ (%)
  satisfactionRespondents: number; // จำนวนผู้ตอบแบบสอบถาม
  staffComplaintCount: number; // KPI 14: ข้อร้องเรียนพฤติกรรมบริการ (ครั้ง)
  auditChartPercent: number; // KPI 17: ความสมบูรณ์ของเวชระเบียน (%)
  auditChartSampleSize: number; // จำนวนเวชระเบียนที่ตรวจประเมิน

  // Dimension 4: Staff Development & Innovation (KPI 15, 16)
  totalRegisteredNurses: number; // จำนวนพยาบาลวิชาชีพทั้งหมดในหน่วยงาน
  trainedCriticalCareNurses: number; // KPI 15: พยาบาลที่อบรมเฉพาะทางผู้ป่วยวิกฤติ (สะสมถึงเดือนนั้น)
  innovationProjectCount: number; // KPI 16: จำนวนงานคุณภาพและนวัตกรรมที่ดำเนินการ/แล้วเสร็จในเดือน

  // Dynamic Custom Unit KPIs keyed by String(KPIDefinition.id)
  customValues?: Record<string, number>;
}

export interface IncidentLogEntry {
  id: string;
  fiscalYear: FiscalYear;
  date: string; // YYYY-MM-DD
  kpiNumber: 3 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 14;
  kpiSubType: string;
  patientGroup: PatientUnitGroup;
  staffName: string; // Mandatory for KPI 14 complaints
  severity: 'ระดับต่ำ (A-B)' | 'ระดับปานกลาง (C-D)' | 'ระดับรุนแรง (E-I)' | 'ข้อร้องเรียนบริการ';
  description: string;
  actionTaken: string;
  status: 'กำลังดำเนินการ' | 'แก้ไขแล้วเสร็จ' | 'ติดตามต่อเนื่อง';
}

export interface QualityInnovationEntry {
  id: string;
  fiscalYear: FiscalYear;
  date: string;
  kpiNumber: 15 | 16 | 17;
  title: string;
  ownerOrStaffName: string;
  category: 'อบรมเฉพาะทาง ICU' | 'CQI / นวัตกรรมหน่วยงาน' | 'Audit Chart';
  metricValue: string;
  outcomeSummary: string;
  status: 'กำลังดำเนินการ' | 'เสร็จสมบูรณ์' | 'ผ่านการรับรอง';
}

export interface KPISubMetric {
  code: string;
  labelTh: string;
  shortLabel: string;
  displayValue: string;
  rawNumeric: number;
  count: number;
  secondaryDetail: string;
  status: KPIStatus;
}

export interface CalculatedKPIMetric {
  definition: KPIDefinition;
  displayValue: string;
  rawNumeric: number;
  numerator: number;
  denominator: number;
  secondaryDetail?: string;
  status: KPIStatus;
  subMetrics?: KPISubMetric[];
}

export interface DriveItem {
  id: string;
  name: string;
  mimeType: string;
  webViewLink?: string;
  modifiedTime?: string;
  parents?: string[];
}

export interface PendingConfirmation {
  title: string;
  description: string;
  details: string[];
  confirmLabel: string;
  onConfirm: () => Promise<void>;
}
