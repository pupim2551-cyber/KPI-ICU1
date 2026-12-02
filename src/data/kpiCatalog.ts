import {
  CalculatedKPIMetric,
  DimensionMeta,
  FiscalYear,
  IncidentLogEntry,
  KPIDefinition,
  KPIStatus,
  MonthlyUnitRecord,
  PatientUnitGroup,
  QualityInnovationEntry,
} from '../types/kpi';

export const DIMENSIONS: DimensionMeta[] = [
  {
    id: 1,
    code: 'D1',
    titleTh: 'การควบคุมการติดเชื้อในสถานพยาบาล',
    titleEn: 'Infection Control & Surveillance',
    description:
      'ติดตามอัตราการติดเชื้อในโรงพยาบาลต่อ 1,000 วันนอน จำแนกตาม VAP, CAUTI, LRI/Pneumonia และการติดเชื้อของบุคลากร',
  },
  {
    id: 2,
    code: 'D2',
    titleTh: 'ความปลอดภัยของผู้ป่วยและอุบัติการณ์',
    titleEn: 'Patient Safety & Clinical Incidents',
    description:
      'เฝ้าระวังอุบัติการณ์ทางคลินิก การดึงท่อช่วยหายใจ แผลกดทับ ความคลาดเคลื่อนทางยา การให้เลือด การระบุตัวตน และผล Lab',
  },
  {
    id: 3,
    code: 'D3',
    titleTh: 'คุณภาพบริการและความพึงพอใจของผู้รับบริการ',
    titleEn: 'Service Quality & Patient Experience',
    description:
      'ประเมินระดับความพึงพอใจของผู้ป่วยและญาติ ข้อร้องเรียนพฤติกรรมบริการรายบุคคล และความสมบูรณ์ของเวชระเบียน (Audit Chart)',
  },
  {
    id: 4,
    code: 'D4',
    titleTh: 'การพัฒนาบุคลากรและนวัตกรรมหน่วยงาน',
    titleEn: 'Staff Development & Unit Innovation',
    description:
      'ติดตามสัดส่วนพยาบาลวิชาชีพที่ผ่านการอบรมเฉพาะทางผู้ป่วยวิกฤติ และโครงการพัฒนาคุณภาพ/นวัตกรรมของหน่วยงาน ICU 1',
  },
];

export const PATIENT_GROUP_LABELS: Record<PatientUnitGroup, string> = {
  general: 'ทั่วไป / ภาพรวม ICU 1',
  med: 'อายุรกรรม (Med)',
  surg: 'ศัลยกรรม (Surg)',
  covid_airborne: 'Covid-19 / Airborne',
};

export const FISCAL_MONTHS: {
  index: number;
  labelTh: string;
  shortTh: string;
  calMonth: number;
  yearOffset: number;
}[] = [
  { index: 1, labelTh: 'ตุลาคม', shortTh: 'ต.ค.', calMonth: 10, yearOffset: -1 },
  { index: 2, labelTh: 'พฤศจิกายน', shortTh: 'พ.ย.', calMonth: 11, yearOffset: -1 },
  { index: 3, labelTh: 'ธันวาคม', shortTh: 'ธ.ค.', calMonth: 12, yearOffset: -1 },
  { index: 4, labelTh: 'มกราคม', shortTh: 'ม.ค.', calMonth: 1, yearOffset: 0 },
  { index: 5, labelTh: 'กุมภาพันธ์', shortTh: 'ก.พ.', calMonth: 2, yearOffset: 0 },
  { index: 6, labelTh: 'มีนาคม', shortTh: 'มี.ค.', calMonth: 3, yearOffset: 0 },
  { index: 7, labelTh: 'เมษายน', shortTh: 'เม.ย.', calMonth: 4, yearOffset: 0 },
  { index: 8, labelTh: 'พฤษภาคม', shortTh: 'พ.ค.', calMonth: 5, yearOffset: 0 },
  { index: 9, labelTh: 'มิถุนายน', shortTh: 'มิ.ย.', calMonth: 6, yearOffset: 0 },
  { index: 10, labelTh: 'กรกฎาคม', shortTh: 'ก.ค.', calMonth: 7, yearOffset: 0 },
  { index: 11, labelTh: 'สิงหาคม', shortTh: 'ส.ค.', calMonth: 8, yearOffset: 0 },
  { index: 12, labelTh: 'กันยายน', shortTh: 'ก.ย.', calMonth: 9, yearOffset: 0 },
];

export const DEFAULT_KPI_DEFINITIONS: KPIDefinition[] = [
  {
    id: 1,
    code: 'KPI-01',
    dimension: 1,
    nameTh: 'อัตราการติดเชื้อในโรงพยาบาลรวม (NI)',
    nameEn: 'Overall Nosocomial Infection Rate',
    unitLabel: 'ต่อ 1,000 วันนอน',
    formulaDescription: '(จำนวนครั้งติดเชื้อรวม ÷ จำนวนวันนอนรวม) × 1,000',
    targetValue: 3.5,
    targetDisplay: '≤ 3.50 / 1,000 วันนอน',
    direction: 'lte',
    warnThreshold: 3.0,
    isRatePer1000Days: true,
  },
  {
    id: 2,
    code: 'KPI-02',
    dimension: 1,
    nameTh: 'อัตราการติดเชื้อจำแนก 3 หน่วยย่อย (VAP / CAUTI / LRI)',
    nameEn: 'Site-Specific HAI (VAP, CAUTI, LRI/Pneumonia)',
    unitLabel: 'ต่อ 1,000 วันนอน',
    formulaDescription: 'แยกติดตาม VAP, CAUTI และ LRI/Pneumonia ต่อ 1,000 วันนอน',
    targetValue: 3.0,
    targetDisplay: '≤ 3.00 / 1,000 วันนอน',
    direction: 'lte',
    warnThreshold: 2.5,
    isRatePer1000Days: true,
    subItems: ['VAP', 'CAUTI', 'LRI / Pneumonia'],
  },
  {
    id: 8,
    code: 'KPI-08',
    dimension: 1,
    nameTh: 'บุคลากรติดเชื้อจากการปฏิบัติงาน',
    nameEn: 'Healthcare Worker Occupational Infection',
    unitLabel: 'ราย',
    formulaDescription: 'จำนวนบุคลากรใน ICU 1 ที่ติดเชื้อจากงาน (รวม Covid-19 / Airborne)',
    targetValue: 0,
    targetDisplay: '0 ราย',
    direction: 'eq_zero',
    warnThreshold: 1,
  },
  {
    id: 3,
    code: 'KPI-03',
    dimension: 2,
    nameTh: 'การดึงท่อช่วยหายใจ (ไม่ต้องใส่ใหม่ / ต้องใส่ใหม่)',
    nameEn: 'Unplanned Extubation (Non-reintubation / Reintubation)',
    unitLabel: 'ครั้ง',
    formulaDescription: 'นับจำนวนครั้งแยกกรณี ไม่ต้องใส่ท่อซ้ำ และ ต้องใส่ท่อช่วยหายใจซ้ำ',
    targetValue: 2,
    targetDisplay: '≤ 2 ครั้ง / ปีงบฯ (ใส่ซ้ำ = 0)',
    direction: 'lte',
    warnThreshold: 1,
    subItems: ['ไม่ต้องใส่ใหม่', 'ต้องใส่ใหม่'],
  },
  {
    id: 4,
    code: 'KPI-04',
    dimension: 2,
    nameTh: 'อัตราการเกิดแผลกดทับตั้งแต่ระดับ 2–4',
    nameEn: 'Hospital-Acquired Pressure Injury (Stage 2–4)',
    unitLabel: 'ต่อ 1,000 วันนอน',
    formulaDescription: '(จำนวนครั้งแผลกดทับระดับ 2–4 ÷ จำนวนวันนอนรวม) × 1,000',
    targetValue: 1.5,
    targetDisplay: '≤ 1.50 / 1,000 วันนอน',
    direction: 'lte',
    warnThreshold: 1.0,
    isRatePer1000Days: true,
  },
  {
    id: 5,
    code: 'KPI-05',
    dimension: 2,
    nameTh: 'การระบุตัวตนผู้ป่วยผิดพลาด',
    nameEn: 'Patient Identification Error',
    unitLabel: 'ครั้ง',
    formulaDescription: 'จำนวนอุบัติการณ์การระบุตัวตนผู้ป่วยผิดพลาดทั้งหมด',
    targetValue: 0,
    targetDisplay: '0 ครั้ง',
    direction: 'eq_zero',
    warnThreshold: 1,
  },
  {
    id: 6,
    code: 'KPI-06',
    dimension: 2,
    nameTh: 'การให้เลือดผิดคน / ผิดหมู่ / ผิดชนิด',
    nameEn: 'Blood Transfusion Error',
    unitLabel: 'ครั้ง',
    formulaDescription: 'จำนวนอุบัติการณ์ให้ส่วนประกอบของเลือดผิดคน ผิดหมู่ หรือผิดชนิด',
    targetValue: 0,
    targetDisplay: '0 ครั้ง',
    direction: 'eq_zero',
    warnThreshold: 1,
  },
  {
    id: 7,
    code: 'KPI-07',
    dimension: 2,
    nameTh: 'ความคลาดเคลื่อนทางยา / การแพ้ยาซ้ำ',
    nameEn: 'Medication Error & Repeated Drug Allergy',
    unitLabel: 'ครั้ง',
    formulaDescription: 'จำนวนครั้ง Med Error รวมกับกรณีการแพ้ยาซ้ำ',
    targetValue: 3,
    targetDisplay: '≤ 3 ครั้ง (แพ้ยาซ้ำ = 0)',
    direction: 'lte',
    warnThreshold: 2,
    subItems: ['Med Error', 'แพ้ยาซ้ำ'],
  },
  {
    id: 9,
    code: 'KPI-09',
    dimension: 2,
    nameTh: 'การผ่าตัดผิดคน ผิดข้าง ผิดหัตถการ',
    nameEn: 'Wrong Patient / Side / Procedure',
    unitLabel: 'ครั้ง',
    formulaDescription: 'อุบัติการณ์ระดับ Sentinel / Never Event ด้านหัตถการและการผ่าตัด',
    targetValue: 0,
    targetDisplay: '0 ครั้ง',
    direction: 'eq_zero',
    warnThreshold: 1,
  },
  {
    id: 10,
    code: 'KPI-10',
    dimension: 2,
    nameTh: 'เหตุการณ์ไม่พึงประสงค์รุนแรงอื่นๆ (Phlebitis, Extravasation)',
    nameEn: 'Severe Adverse Events (Phlebitis & Extravasation)',
    unitLabel: 'ต่อ 1,000 วันนอน',
    formulaDescription: '(จำนวนครั้ง Phlebitis + Extravasation ÷ วันนอนรวม) × 1,000',
    targetValue: 1.5,
    targetDisplay: '≤ 1.50 / 1,000 วันนอน',
    direction: 'lte',
    warnThreshold: 1.0,
    isRatePer1000Days: true,
    subItems: ['Phlebitis', 'Extravasation'],
  },
  {
    id: 11,
    code: 'KPI-11',
    dimension: 2,
    nameTh: 'การรายงานผล Lab ล่าช้า / ไม่ถูกต้อง',
    nameEn: 'Critical Lab Reporting Delay or Error',
    unitLabel: 'ครั้ง',
    formulaDescription: 'จำนวนครั้งที่การรายงานค่าวิกฤติหรือผลตรวจทางห้องปฏิบัติการล่าช้า/คลาดเคลื่อน',
    targetValue: 0,
    targetDisplay: '0 ครั้ง',
    direction: 'eq_zero',
    warnThreshold: 1,
  },
  {
    id: 12,
    code: 'KPI-12',
    dimension: 2,
    nameTh: 'การพลัดตกหกล้ม',
    nameEn: 'Patient Fall Incidence',
    unitLabel: 'ครั้ง',
    formulaDescription: 'จำนวนครั้งผู้ป่วยพลัดตกหกล้มในหอผู้ป่วย (พร้อมแสดงอัตราต่อ 1,000 วันนอน)',
    targetValue: 0,
    targetDisplay: '0 ครั้ง',
    direction: 'eq_zero',
    warnThreshold: 1,
  },
  {
    id: 13,
    code: 'KPI-13',
    dimension: 3,
    nameTh: 'ความพึงพอใจของผู้รับบริการ',
    nameEn: 'Patient & Family Satisfaction Rate',
    unitLabel: 'ร้อยละ (%)',
    formulaDescription: 'คะแนนเฉลี่ยความพึงพอใจของผู้ป่วยและญาติต่อบริการ ICU 1',
    targetValue: 85,
    targetDisplay: '≥ 85.0%',
    direction: 'gte',
    warnThreshold: 88,
  },
  {
    id: 14,
    code: 'KPI-14',
    dimension: 3,
    nameTh: 'ข้อร้องเรียนพฤติกรรมการบริการของเจ้าหน้าที่ (ระบุชื่อ)',
    nameEn: 'Staff Service Behavior Complaints (Named)',
    unitLabel: 'ครั้ง',
    formulaDescription: 'จำนวนข้อร้องเรียนพฤติกรรมการบริการ พร้อมบันทึกชื่อเจ้าหน้าที่และแนวทางพัฒนา',
    targetValue: 0,
    targetDisplay: '0 ครั้ง',
    direction: 'eq_zero',
    warnThreshold: 1,
  },
  {
    id: 17,
    code: 'KPI-17',
    dimension: 3,
    nameTh: 'ความสมบูรณ์ของเวชระเบียน (Audit Chart)',
    nameEn: 'Medical Record Audit Completeness',
    unitLabel: 'ร้อยละ (%)',
    formulaDescription: 'ร้อยละความสมบูรณ์ของบันทึกทางการพยาบาลและเวชระเบียนผู้ป่วยวิกฤติ',
    targetValue: 85,
    targetDisplay: '≥ 85.0%',
    direction: 'gte',
    warnThreshold: 88,
  },
  {
    id: 15,
    code: 'KPI-15',
    dimension: 4,
    nameTh: 'พยาบาลวิชาชีพอบรมเฉพาะทางการดูแลผู้ป่วยวิกฤติ',
    nameEn: 'ICU Specialty Nursing Certification Rate',
    unitLabel: 'ร้อยละ (%)',
    formulaDescription: '(จำนวนพยาบาลอบรมเฉพาะทางวิกฤติ ÷ พยาบาลวิชาชีพทั้งหมด) × 100',
    targetValue: 60,
    targetDisplay: '≥ 60.0%',
    direction: 'gte',
    warnThreshold: 65,
  },
  {
    id: 16,
    code: 'KPI-16',
    dimension: 4,
    nameTh: 'จำนวนงานคุณภาพและนวัตกรรมหน่วยงาน',
    nameEn: 'Unit Quality (CQI) & Innovation Projects',
    unitLabel: 'เรื่อง',
    formulaDescription: 'จำนวนโครงการ CQI, R2R และนวัตกรรมของหน่วยงาน ICU 1 ในปีงบประมาณ',
    targetValue: 2,
    targetDisplay: '≥ 2 เรื่อง / ปีงบฯ',
    direction: 'gte',
    warnThreshold: 3,
  },
];

export function formatTargetDisplay(
  direction: KPIDefinition['direction'],
  targetValue: number,
  unitLabel: string
): string {
  if (direction === 'eq_zero') {
    return `0 ${unitLabel}`;
  }
  const op = direction === 'lte' ? '≤' : '≥';
  if (unitLabel.includes('%')) {
    return `${op} ${targetValue.toFixed(1)}%`;
  }
  if (unitLabel.includes('1,000')) {
    return `${op} ${targetValue.toFixed(2)} / 1,000 วันนอน`;
  }
  return `${op} ${targetValue} ${unitLabel}`;
}

export function evaluateStatus(value: number, def: KPIDefinition): KPIStatus {
  if (def.direction === 'eq_zero') {
    return value === 0 ? 'pass' : 'alert';
  }
  if (def.direction === 'lte') {
    if (value > def.targetValue) return 'alert';
    if (value >= def.warnThreshold) return 'watch';
    return 'pass';
  }
  if (value < def.targetValue) return 'alert';
  if (value < def.warnThreshold) return 'watch';
  return 'pass';
}

export function formatFiscalMonthLabel(fiscalYear: FiscalYear, monthIndex: number): string {
  const fyNum = parseInt(fiscalYear, 10);
  const m = FISCAL_MONTHS.find((item) => item.index === monthIndex) || FISCAL_MONTHS[0];
  const shortYear = String(fyNum + m.yearOffset).slice(-2);
  return `${m.shortTh} ${shortYear}`;
}

export function createEmptyFiscalYearRecords(fiscalYear: FiscalYear): MonthlyUnitRecord[] {
  return FISCAL_MONTHS.map((m) => ({
    id: `${fiscalYear}-${m.index}-ICU1`,
    fiscalYear,
    monthIndex: m.index,
    monthLabelTh: m.labelTh,
    calendarMonthYear: formatFiscalMonthLabel(fiscalYear, m.index),
    unitName: 'ICU 1',
    patientDays: 0,
    ventilatorDays: 0,
    foleyDays: 0,
    admittedPatients: 0,
    niCount: 0,
    vapCount: 0,
    cautiCount: 0,
    lriPneumoniaCount: 0,
    staffInfectionCount: 0,
    extubationNoReintubation: 0,
    extubationReintubation: 0,
    pressureInjuryStage2to4: 0,
    idErrorCount: 0,
    bloodTransfusionErrorCount: 0,
    medErrorCount: 0,
    repeatDrugAllergyCount: 0,
    wrongSurgeryProcedureCount: 0,
    phlebitisCount: 0,
    extravasationCount: 0,
    labDelayOrErrorCount: 0,
    fallCount: 0,
    satisfactionPercent: 0,
    satisfactionRespondents: 0,
    staffComplaintCount: 0,
    auditChartPercent: 0,
    auditChartSampleSize: 0,
    totalRegisteredNurses: 0,
    trainedCriticalCareNurses: 0,
    innovationProjectCount: 0,
    customValues: {},
  }));
}

export function getCustomKpiNumericValue(
  rec: MonthlyUnitRecord,
  defId: number
): number {
  return Number(rec.customValues?.[String(defId)] ?? 0) || 0;
}

export function calculateKPIs(
  records: MonthlyUnitRecord[],
  monthStart: number = 1,
  monthEnd: number = 12,
  definitions: KPIDefinition[] = DEFAULT_KPI_DEFINITIONS
): {
  metrics: CalculatedKPIMetric[];
  totals: {
    patientDays: number;
    ventilatorDays: number;
    foleyDays: number;
    admittedPatients: number;
    niCount: number;
    vapCount: number;
    cautiCount: number;
    lriCount: number;
    staffInfectionCount: number;
    extubationNoReintubation: number;
    extubationReintubation: number;
    pressureInjuryCount: number;
    idErrorCount: number;
    bloodErrorCount: number;
    medErrorCount: number;
    repeatAllergyCount: number;
    wrongSurgCount: number;
    phlebitisCount: number;
    extravasationCount: number;
    labDelayErrorCount: number;
    fallCount: number;
    satisfactionAvg: number;
    complaintCount: number;
    auditChartAvg: number;
    trainedRNPercent: number;
    trainedRNCount: number;
    totalRNCount: number;
    innovationCount: number;
  };
} {
  const filtered = records.filter(
    (r) => r.monthIndex >= monthStart && r.monthIndex <= monthEnd
  );

  const sum = <K extends keyof MonthlyUnitRecord>(key: K) =>
    filtered.reduce((acc, item) => acc + (Number(item[key]) || 0), 0);

  const patientDays = sum('patientDays');
  const ventilatorDays = sum('ventilatorDays');
  const foleyDays = sum('foleyDays');
  const admittedPatients = sum('admittedPatients');

  const niCount = sum('niCount');
  const vapCount = sum('vapCount');
  const cautiCount = sum('cautiCount');
  const lriCount = sum('lriPneumoniaCount');
  const staffInfectionCount = sum('staffInfectionCount');

  const extubationNoReintubation = sum('extubationNoReintubation');
  const extubationReintubation = sum('extubationReintubation');
  const pressureInjuryCount = sum('pressureInjuryStage2to4');
  const idErrorCount = sum('idErrorCount');
  const bloodErrorCount = sum('bloodTransfusionErrorCount');
  const medErrorCount = sum('medErrorCount');
  const repeatAllergyCount = sum('repeatDrugAllergyCount');
  const wrongSurgCount = sum('wrongSurgeryProcedureCount');
  const phlebitisCount = sum('phlebitisCount');
  const extravasationCount = sum('extravasationCount');
  const labDelayErrorCount = sum('labDelayOrErrorCount');
  const fallCount = sum('fallCount');
  const complaintCount = sum('staffComplaintCount');
  const innovationCount = sum('innovationProjectCount');

  const satWeightSum = filtered.reduce(
    (acc, r) =>
      acc + (r.satisfactionRespondents > 0 ? r.satisfactionPercent * r.satisfactionRespondents : 0),
    0
  );
  const satRespSum = filtered.reduce((acc, r) => acc + r.satisfactionRespondents, 0);
  const satValid = filtered.filter((r) => r.satisfactionPercent > 0);
  const satFallback =
    satValid.length > 0
      ? satValid.reduce((a, b) => a + b.satisfactionPercent, 0) / satValid.length
      : 0;
  const satisfactionAvg = satRespSum > 0 ? satWeightSum / satRespSum : satFallback;

  const auditWeightSum = filtered.reduce(
    (acc, r) =>
      acc + (r.auditChartSampleSize > 0 ? r.auditChartPercent * r.auditChartSampleSize : 0),
    0
  );
  const auditSampleSum = filtered.reduce((acc, r) => acc + r.auditChartSampleSize, 0);
  const auditValid = filtered.filter((r) => r.auditChartPercent > 0);
  const auditFallback =
    auditValid.length > 0
      ? auditValid.reduce((a, b) => a + b.auditChartPercent, 0) / auditValid.length
      : 0;
  const auditChartAvg = auditSampleSum > 0 ? auditWeightSum / auditSampleSum : auditFallback;

  const latestWithRN = [...filtered]
    .sort((a, b) => b.monthIndex - a.monthIndex)
    .find((r) => r.totalRegisteredNurses > 0);
  const totalRNCount = latestWithRN?.totalRegisteredNurses ?? 0;
  const trainedRNCount = latestWithRN?.trainedCriticalCareNurses ?? 0;
  const trainedRNPercent = totalRNCount > 0 ? (trainedRNCount / totalRNCount) * 100 : 0;

  const per1000 = (count: number, denom: number) => (denom > 0 ? (count / denom) * 1000 : 0);

  const niRate = per1000(niCount, patientDays);
  const vapRatePerPD = per1000(vapCount, patientDays);
  const vapRatePerVD = per1000(vapCount, ventilatorDays);
  const cautiRatePerPD = per1000(cautiCount, patientDays);
  const cautiRatePerFD = per1000(cautiCount, foleyDays);
  const lriRatePerPD = per1000(lriCount, patientDays);
  const piRate = per1000(pressureInjuryCount, patientDays);
  const severeAdverseTotal = phlebitisCount + extravasationCount;
  const severeAdverseRate = per1000(severeAdverseTotal, patientDays);
  const fallRate = per1000(fallCount, patientDays);

  const hasWorkload =
    patientDays > 0 || ventilatorDays > 0 || foleyDays > 0 || admittedPatients > 0;

  const evalOrPending = (
    hasInput: boolean,
    value: number,
    def: KPIDefinition
  ): KPIStatus => (hasInput ? evaluateStatus(value, def) : 'pending');

  const metrics: CalculatedKPIMetric[] = definitions.map((def) => {
    switch (def.id) {
      case 1:
        return {
          definition: def,
          displayValue: niRate.toFixed(2),
          rawNumeric: niRate,
          numerator: niCount,
          denominator: patientDays,
          secondaryDetail: `${niCount} ครั้ง / ${patientDays.toLocaleString()} วันนอน`,
          status: evalOrPending(hasWorkload || niCount > 0, niRate, def),
        };
      case 2: {
        const hasKpi2 = hasWorkload || vapCount > 0 || cautiCount > 0 || lriCount > 0;
        return {
          definition: def,
          displayValue: `${vapRatePerPD.toFixed(2)} / ${cautiRatePerPD.toFixed(2)} / ${lriRatePerPD.toFixed(2)}`,
          rawNumeric: Math.max(vapRatePerPD, cautiRatePerPD, lriRatePerPD),
          numerator: vapCount + cautiCount + lriCount,
          denominator: patientDays,
          secondaryDetail: `VAP ${vapCount} (${vapRatePerVD.toFixed(2)}/1,000 VD) · CAUTI ${cautiCount} (${cautiRatePerFD.toFixed(2)}/1,000 FD) · LRI ${lriCount}`,
          status: evalOrPending(
            hasKpi2,
            Math.max(vapRatePerPD, cautiRatePerPD, lriRatePerPD),
            def
          ),
          subMetrics: [
            {
              code: 'KPI-02.1',
              labelTh: '1. VAP (ปอดอักเสบจากการใช้เครื่องช่วยหายใจ)',
              shortLabel: 'VAP',
              displayValue: vapRatePerPD.toFixed(2),
              rawNumeric: vapRatePerPD,
              count: vapCount,
              secondaryDetail: `${vapCount} ครั้ง / ${patientDays.toLocaleString()} วันนอน (${vapRatePerVD.toFixed(2)} / 1,000 วันเครื่องช่วยหายใจ)`,
              status: evalOrPending(hasWorkload || vapCount > 0, vapRatePerPD, def),
            },
            {
              code: 'KPI-02.2',
              labelTh: '2. CAUTI (ติดเชื้อทางเดินปัสสาวะจากการคาสายสวน)',
              shortLabel: 'CAUTI',
              displayValue: cautiRatePerPD.toFixed(2),
              rawNumeric: cautiRatePerPD,
              count: cautiCount,
              secondaryDetail: `${cautiCount} ครั้ง / ${patientDays.toLocaleString()} วันนอน (${cautiRatePerFD.toFixed(2)} / 1,000 วันคาสายสวน)`,
              status: evalOrPending(hasWorkload || cautiCount > 0, cautiRatePerPD, def),
            },
            {
              code: 'KPI-02.3',
              labelTh: '3. LRI / Pneumonia (ติดเชื้อทางเดินหายใจส่วนล่างอื่น)',
              shortLabel: 'LRI / Pneumonia',
              displayValue: lriRatePerPD.toFixed(2),
              rawNumeric: lriRatePerPD,
              count: lriCount,
              secondaryDetail: `${lriCount} ครั้ง / ${patientDays.toLocaleString()} วันนอน`,
              status: evalOrPending(hasWorkload || lriCount > 0, lriRatePerPD, def),
            },
          ],
        };
      }
      case 8:
        return {
          definition: def,
          displayValue: String(staffInfectionCount),
          rawNumeric: staffInfectionCount,
          numerator: staffInfectionCount,
          denominator: 1,
          secondaryDetail: `${staffInfectionCount} ราย`,
          status: evalOrPending(
            hasWorkload || staffInfectionCount > 0,
            staffInfectionCount,
            def
          ),
        };
      case 3:
        return {
          definition: def,
          displayValue: `${extubationNoReintubation} / ${extubationReintubation}`,
          rawNumeric: extubationNoReintubation + extubationReintubation,
          numerator: extubationNoReintubation + extubationReintubation,
          denominator: 1,
          secondaryDetail: `ไม่ต้องใส่ใหม่ ${extubationNoReintubation} ครั้ง · ต้องใส่ใหม่ ${extubationReintubation} ครั้ง`,
          status:
            extubationReintubation > 0
              ? 'alert'
              : evalOrPending(
                  hasWorkload || extubationNoReintubation > 0,
                  extubationNoReintubation,
                  def
                ),
        };
      case 4:
        return {
          definition: def,
          displayValue: piRate.toFixed(2),
          rawNumeric: piRate,
          numerator: pressureInjuryCount,
          denominator: patientDays,
          secondaryDetail: `${pressureInjuryCount} ครั้ง / ${patientDays.toLocaleString()} วันนอน`,
          status: evalOrPending(hasWorkload || pressureInjuryCount > 0, piRate, def),
        };
      case 5:
        return {
          definition: def,
          displayValue: String(idErrorCount),
          rawNumeric: idErrorCount,
          numerator: idErrorCount,
          denominator: 1,
          secondaryDetail: `${idErrorCount} ครั้ง`,
          status: evalOrPending(hasWorkload || idErrorCount > 0, idErrorCount, def),
        };
      case 6:
        return {
          definition: def,
          displayValue: String(bloodErrorCount),
          rawNumeric: bloodErrorCount,
          numerator: bloodErrorCount,
          denominator: 1,
          secondaryDetail: `${bloodErrorCount} ครั้ง`,
          status: evalOrPending(hasWorkload || bloodErrorCount > 0, bloodErrorCount, def),
        };
      case 7:
        return {
          definition: def,
          displayValue: String(medErrorCount + repeatAllergyCount),
          rawNumeric: medErrorCount + repeatAllergyCount,
          numerator: medErrorCount + repeatAllergyCount,
          denominator: 1,
          secondaryDetail: `Med Error ${medErrorCount} ครั้ง · แพ้ยาซ้ำ ${repeatAllergyCount} ครั้ง`,
          status:
            repeatAllergyCount > 0
              ? 'alert'
              : evalOrPending(
                  hasWorkload || medErrorCount > 0,
                  medErrorCount + repeatAllergyCount,
                  def
                ),
        };
      case 9:
        return {
          definition: def,
          displayValue: String(wrongSurgCount),
          rawNumeric: wrongSurgCount,
          numerator: wrongSurgCount,
          denominator: 1,
          secondaryDetail: `${wrongSurgCount} ครั้ง`,
          status: evalOrPending(hasWorkload || wrongSurgCount > 0, wrongSurgCount, def),
        };
      case 10:
        return {
          definition: def,
          displayValue: severeAdverseRate.toFixed(2),
          rawNumeric: severeAdverseRate,
          numerator: severeAdverseTotal,
          denominator: patientDays,
          secondaryDetail: `Phlebitis ${phlebitisCount} · Extravasation ${extravasationCount} (${severeAdverseTotal} ครั้ง)`,
          status: evalOrPending(
            hasWorkload || severeAdverseTotal > 0,
            severeAdverseRate,
            def
          ),
        };
      case 11:
        return {
          definition: def,
          displayValue: String(labDelayErrorCount),
          rawNumeric: labDelayErrorCount,
          numerator: labDelayErrorCount,
          denominator: 1,
          secondaryDetail: `${labDelayErrorCount} ครั้ง`,
          status: evalOrPending(
            hasWorkload || labDelayErrorCount > 0,
            labDelayErrorCount,
            def
          ),
        };
      case 12:
        return {
          definition: def,
          displayValue: String(fallCount),
          rawNumeric: fallCount,
          numerator: fallCount,
          denominator: patientDays,
          secondaryDetail: `${fallCount} ครั้ง (${fallRate.toFixed(2)} / 1,000 วันนอน)`,
          status: evalOrPending(hasWorkload || fallCount > 0, fallCount, def),
        };
      case 13:
        return {
          definition: def,
          displayValue: `${satisfactionAvg.toFixed(1)}%`,
          rawNumeric: satisfactionAvg,
          numerator: satRespSum,
          denominator: 100,
          secondaryDetail: `ผู้ประเมิน ${satRespSum.toLocaleString()} ราย`,
          status: evalOrPending(
            satValid.length > 0 || satRespSum > 0,
            satisfactionAvg,
            def
          ),
        };
      case 14:
        return {
          definition: def,
          displayValue: String(complaintCount),
          rawNumeric: complaintCount,
          numerator: complaintCount,
          denominator: 1,
          secondaryDetail: `${complaintCount} เรื่อง (ระบุชื่อรายบุคคล)`,
          status: evalOrPending(hasWorkload || complaintCount > 0, complaintCount, def),
        };
      case 17:
        return {
          definition: def,
          displayValue: `${auditChartAvg.toFixed(1)}%`,
          rawNumeric: auditChartAvg,
          numerator: auditSampleSum,
          denominator: 100,
          secondaryDetail: `สุ่มตรวจ ${auditSampleSum.toLocaleString()} แฟ้ม`,
          status: evalOrPending(
            auditValid.length > 0 || auditSampleSum > 0,
            auditChartAvg,
            def
          ),
        };
      case 15:
        return {
          definition: def,
          displayValue: `${trainedRNPercent.toFixed(1)}%`,
          rawNumeric: trainedRNPercent,
          numerator: trainedRNCount,
          denominator: totalRNCount,
          secondaryDetail: `${trainedRNCount} / ${totalRNCount} คน`,
          status: evalOrPending(totalRNCount > 0, trainedRNPercent, def),
        };
      case 16:
        return {
          definition: def,
          displayValue: String(innovationCount),
          rawNumeric: innovationCount,
          numerator: innovationCount,
          denominator: 1,
          secondaryDetail: `${innovationCount} โครงการ`,
          status: evalOrPending(
            hasWorkload || innovationCount > 0,
            innovationCount,
            def
          ),
        };
      default: {
        const key = String(def.id);
        const vals = filtered.map((r) => Number(r.customValues?.[key] ?? 0) || 0);
        const sumCustom = vals.reduce((a, b) => a + b, 0);
        const mode = def.aggregateMode || (def.isRatePer1000Days ? 'rate_per_1000_pd' : 'sum');
        const hasCustomVal = vals.some((v) => v > 0);

        if (mode === 'rate_per_1000_pd') {
          const rate = per1000(sumCustom, patientDays);
          return {
            definition: def,
            displayValue: rate.toFixed(2),
            rawNumeric: rate,
            numerator: sumCustom,
            denominator: patientDays,
            secondaryDetail: `${sumCustom} ${def.unitLabel.includes('1,000') ? 'ครั้ง' : def.unitLabel} / ${patientDays.toLocaleString()} วันนอน`,
            status: evalOrPending(hasWorkload || hasCustomVal, rate, def),
          };
        }

        if (mode === 'avg') {
          const nonZero = vals.filter((v) => v > 0);
          const avg =
            nonZero.length > 0
              ? nonZero.reduce((a, b) => a + b, 0) / nonZero.length
              : 0;
          const isPct = def.unitLabel.includes('%');
          return {
            definition: def,
            displayValue: isPct ? `${avg.toFixed(1)}%` : avg.toFixed(2),
            rawNumeric: avg,
            numerator: nonZero.length,
            denominator: 1,
            secondaryDetail: `เฉลี่ยจาก ${nonZero.length} เดือนที่มีข้อมูล`,
            status: evalOrPending(nonZero.length > 0, avg, def),
          };
        }

        if (mode === 'latest') {
          const sorted = [...filtered].sort((a, b) => b.monthIndex - a.monthIndex);
          const latestRec = sorted.find((r) => Number(r.customValues?.[key] ?? 0) > 0);
          const latestVal = latestRec ? Number(latestRec.customValues?.[key] ?? 0) : 0;
          const isPct = def.unitLabel.includes('%');
          return {
            definition: def,
            displayValue: isPct ? `${latestVal.toFixed(1)}%` : String(latestVal),
            rawNumeric: latestVal,
            numerator: latestVal,
            denominator: 1,
            secondaryDetail: latestRec
              ? `ล่าสุดเดือน${latestRec.monthLabelTh} (${latestVal} ${def.unitLabel})`
              : `0 ${def.unitLabel}`,
            status: evalOrPending(Boolean(latestRec), latestVal, def),
          };
        }

        return {
          definition: def,
          displayValue: String(sumCustom),
          rawNumeric: sumCustom,
          numerator: sumCustom,
          denominator: 1,
          secondaryDetail: `${sumCustom} ${def.unitLabel}`,
          status: evalOrPending(hasWorkload || hasCustomVal, sumCustom, def),
        };
      }
    }
  });

  return {
    metrics,
    totals: {
      patientDays,
      ventilatorDays,
      foleyDays,
      admittedPatients,
      niCount,
      vapCount,
      cautiCount,
      lriCount,
      staffInfectionCount,
      extubationNoReintubation,
      extubationReintubation,
      pressureInjuryCount,
      idErrorCount,
      bloodErrorCount,
      medErrorCount,
      repeatAllergyCount,
      wrongSurgCount,
      phlebitisCount,
      extravasationCount,
      labDelayErrorCount,
      fallCount,
      satisfactionAvg,
      complaintCount,
      auditChartAvg,
      trainedRNPercent,
      trainedRNCount,
      totalRNCount,
      innovationCount,
    },
  };
}
