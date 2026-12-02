import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CloudUpload,
  Pencil,
  Plus,
  PlusCircle,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import {
  DEFAULT_KPI_DEFINITIONS,
  DIMENSIONS,
  FISCAL_MONTHS,
  PATIENT_GROUP_LABELS,
  formatTargetDisplay,
} from '../data/kpiCatalog';
import {
  DimensionId,
  FiscalYear,
  IncidentLogEntry,
  KPIDefinition,
  MonthlyUnitRecord,
  PatientUnitGroup,
  QualityInnovationEntry,
} from '../types/kpi';

interface DataEntryViewProps {
  fiscalYear: FiscalYear;
  records: MonthlyUnitRecord[];
  incidents: IncidentLogEntry[];
  qualityLogs: QualityInnovationEntry[];
  kpiDefinitions: KPIDefinition[];
  initialSubTab?: 'monthly' | 'incident' | 'quality' | 'targets';
  onUpdateRecord: (updated: MonthlyUnitRecord) => void;
  onAddIncident: (incident: IncidentLogEntry) => void;
  onUpdateIncident: (incident: IncidentLogEntry) => void;
  onDeleteIncident: (id: string) => void;
  onAddQualityLog: (entry: QualityInnovationEntry) => void;
  onUpdateQualityLog: (entry: QualityInnovationEntry) => void;
  onDeleteQualityLog: (id: string) => void;
  onUpdateKpiDefinitions: (defs: KPIDefinition[]) => void;
  isGoogleConnected: boolean;
  hasSpreadsheet: boolean;
  onRequestSyncToSheet: () => void;
}

export const DataEntryView: React.FC<DataEntryViewProps> = ({
  fiscalYear,
  records,
  incidents,
  qualityLogs,
  kpiDefinitions,
  initialSubTab = 'monthly',
  onUpdateRecord,
  onAddIncident,
  onUpdateIncident,
  onDeleteIncident,
  onAddQualityLog,
  onUpdateQualityLog,
  onDeleteQualityLog,
  onUpdateKpiDefinitions,
  isGoogleConnected,
  hasSpreadsheet,
  onRequestSyncToSheet,
}) => {
  const [activeTab, setActiveTab] = useState<'monthly' | 'incident' | 'quality' | 'targets'>(
    initialSubTab
  );
  const [selectedMonth, setSelectedMonth] = useState<number>(1);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const formTopRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setActiveTab(initialSubTab);
  }, [initialSubTab]);

  const currentRecord = records.find((r) => r.monthIndex === selectedMonth);
  const [formState, setFormState] = useState<MonthlyUnitRecord | null>(
    currentRecord ?? null
  );

  useEffect(() => {
    setFormState(currentRecord ?? null);
  }, [selectedMonth, currentRecord]);

  const customKpis = useMemo(
    () => kpiDefinitions.filter((d) => d.isCustom),
    [kpiDefinitions]
  );

  // Incident form state
  const [editingIncidentId, setEditingIncidentId] = useState<string | null>(null);
  const [incDate, setIncDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [incKpi, setIncKpi] = useState<IncidentLogEntry['kpiNumber']>(14);
  const [incSubType, setIncSubType] = useState('ข้อร้องเรียนพฤติกรรมบริการ');
  const [incGroup, setIncGroup] = useState<PatientUnitGroup>('general');
  const [incStaffName, setIncStaffName] = useState('');
  const [incSeverity, setIncSeverity] =
    useState<IncidentLogEntry['severity']>('ข้อร้องเรียนบริการ');
  const [incDesc, setIncDesc] = useState('');
  const [incAction, setIncAction] = useState('');
  const [incStatus, setIncStatus] =
    useState<IncidentLogEntry['status']>('กำลังดำเนินการ');
  const [incError, setIncError] = useState<string | null>(null);

  // Quality/Innovation form state
  const [editingQualityId, setEditingQualityId] = useState<string | null>(null);
  const [qiDate, setQiDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [qiKpi, setQiKpi] = useState<15 | 16 | 17>(16);
  const [qiTitle, setQiTitle] = useState('');
  const [qiOwner, setQiOwner] = useState('');
  const [qiMetric, setQiMetric] = useState('');
  const [qiSummary, setQiSummary] = useState('');
  const [qiStatus, setQiStatus] =
    useState<QualityInnovationEntry['status']>('กำลังดำเนินการ');

  // Editable KPI Target Definitions Draft + Add New Custom KPI Form
  const [targetDrafts, setTargetDrafts] = useState<KPIDefinition[]>(kpiDefinitions);
  const nextSuggestedNo = useMemo(() => {
    const maxId = targetDrafts.reduce((mx, d) => Math.max(mx, d.id), 17);
    return maxId + 1;
  }, [targetDrafts]);

  const [newKpiCode, setNewKpiCode] = useState(`KPI-${nextSuggestedNo}`);
  const [newKpiDim, setNewKpiDim] = useState<DimensionId>(2);
  const [newKpiNameTh, setNewKpiNameTh] = useState('');
  const [newKpiUnit, setNewKpiUnit] = useState('ครั้ง');
  const [newKpiAgg, setNewKpiAgg] =
    useState<NonNullable<KPIDefinition['aggregateMode']>>('sum');
  const [newKpiDir, setNewKpiDir] = useState<KPIDefinition['direction']>('lte');
  const [newKpiTarget, setNewKpiTarget] = useState<number>(0);
  const [newKpiWarn, setNewKpiWarn] = useState<number>(0);
  const [newKpiError, setNewKpiError] = useState<string | null>(null);

  useEffect(() => {
    setTargetDrafts(kpiDefinitions);
  }, [kpiDefinitions]);

  useEffect(() => {
    setNewKpiCode(`KPI-${nextSuggestedNo}`);
  }, [nextSuggestedNo]);

  const scrollToForm = () => {
    formTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const updateNum = (field: keyof MonthlyUnitRecord, val: string) => {
    if (!formState) return;
    const num = Math.max(0, Number(val) || 0);
    const next = { ...formState, [field]: num };
    if (
      field === 'vapCount' ||
      field === 'cautiCount' ||
      field === 'lriPneumoniaCount'
    ) {
      next.niCount =
        (field === 'vapCount' ? num : next.vapCount) +
        (field === 'cautiCount' ? num : next.cautiCount) +
        (field === 'lriPneumoniaCount' ? num : next.lriPneumoniaCount);
    }
    setFormState(next);
  };

  const updateCustomNum = (defId: number, val: string) => {
    if (!formState) return;
    const num = Math.max(0, Number(val) || 0);
    setFormState({
      ...formState,
      customValues: {
        ...(formState.customValues ?? {}),
        [String(defId)]: num,
      },
    });
  };

  const handleSaveMonthly = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState) return;
    onUpdateRecord(formState);
    setSavedNotice(
      `บันทึกข้อมูลภาพรวม ICU 1 เดือน${formState.monthLabelTh} (${formState.calendarMonthYear}) เรียบร้อยแล้ว`
    );
  };

  const resetIncidentForm = () => {
    setEditingIncidentId(null);
    setIncDate(new Date().toISOString().slice(0, 10));
    setIncKpi(14);
    setIncSubType('ข้อร้องเรียนพฤติกรรมบริการ');
    setIncGroup('general');
    setIncStaffName('');
    setIncSeverity('ข้อร้องเรียนบริการ');
    setIncDesc('');
    setIncAction('');
    setIncStatus('กำลังดำเนินการ');
    setIncError(null);
  };

  const handleEditIncidentClick = (item: IncidentLogEntry) => {
    setEditingIncidentId(item.id);
    setIncDate(item.date);
    setIncKpi(item.kpiNumber);
    setIncSubType(item.kpiSubType);
    setIncGroup(item.patientGroup);
    setIncStaffName(item.staffName);
    setIncSeverity(item.severity);
    setIncDesc(item.description);
    setIncAction(item.actionTaken);
    setIncStatus(item.status);
    setIncError(null);
    scrollToForm();
  };

  const handleSaveIncident = (e: React.FormEvent) => {
    e.preventDefault();
    setIncError(null);
    if (incKpi === 14 && !incStaffName.trim()) {
      setIncError('ตัวชี้วัด KPI-14 ข้อร้องเรียนพฤติกรรมการบริการ กรุณาระบุชื่อเจ้าหน้าที่ให้ชัดเจน');
      return;
    }
    if (!incDesc.trim()) {
      setIncError('กรุณากรอกรายละเอียดเหตุการณ์หรือข้อร้องเรียน');
      return;
    }
    const payload: IncidentLogEntry = {
      id: editingIncidentId || `INC-${fiscalYear}-${Date.now().toString().slice(-4)}`,
      fiscalYear,
      date: incDate,
      kpiNumber: incKpi,
      kpiSubType: incSubType.trim() || `KPI-${incKpi}`,
      patientGroup: incGroup,
      staffName: incStaffName.trim(),
      severity: incSeverity,
      description: incDesc.trim(),
      actionTaken: incAction.trim() || 'อยู่ระหว่างทบทวนและดำเนินการแก้ไข',
      status: incStatus,
    };
    if (editingIncidentId) {
      onUpdateIncident(payload);
      setSavedNotice('แก้ไขข้อมูลบันทึกอุบัติการณ์/ข้อร้องเรียนเรียบร้อยแล้ว');
    } else {
      onAddIncident(payload);
      setSavedNotice('เพิ่มบันทึกเหตุการณ์/ข้อร้องเรียนลงในทะเบียนเรียบร้อยแล้ว');
    }
    resetIncidentForm();
  };

  const resetQualityForm = () => {
    setEditingQualityId(null);
    setQiDate(new Date().toISOString().slice(0, 10));
    setQiKpi(16);
    setQiTitle('');
    setQiOwner('');
    setQiMetric('');
    setQiSummary('');
    setQiStatus('กำลังดำเนินการ');
  };

  const handleEditQualityClick = (item: QualityInnovationEntry) => {
    setEditingQualityId(item.id);
    setQiDate(item.date);
    setQiKpi(item.kpiNumber);
    setQiTitle(item.title);
    setQiOwner(item.ownerOrStaffName);
    setQiMetric(item.metricValue);
    setQiSummary(item.outcomeSummary);
    setQiStatus(item.status);
    scrollToForm();
  };

  const handleSaveQuality = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qiTitle.trim()) return;
    const category: QualityInnovationEntry['category'] =
      qiKpi === 15
        ? 'อบรมเฉพาะทาง ICU'
        : qiKpi === 17
        ? 'Audit Chart'
        : 'CQI / นวัตกรรมหน่วยงาน';
    const payload: QualityInnovationEntry = {
      id: editingQualityId || `QI-${fiscalYear}-${Date.now().toString().slice(-4)}`,
      fiscalYear,
      date: qiDate,
      kpiNumber: qiKpi,
      title: qiTitle.trim(),
      ownerOrStaffName: qiOwner.trim() || 'ทีมพยาบาล ICU 1',
      category,
      metricValue: qiMetric.trim() || '-',
      outcomeSummary: qiSummary.trim() || '-',
      status: qiStatus,
    };
    if (editingQualityId) {
      onUpdateQualityLog(payload);
      setSavedNotice('แก้ไขรายการพัฒนาคุณภาพ / นวัตกรรมเรียบร้อยแล้ว');
    } else {
      onAddQualityLog(payload);
      setSavedNotice('เพิ่มรายการพัฒนาคุณภาพ / การอบรม / นวัตกรรมเรียบร้อยแล้ว');
    }
    resetQualityForm();
  };

  const updateTargetDraft = (id: number, patch: Partial<KPIDefinition>) => {
    setTargetDrafts((prev) =>
      prev.map((def) => {
        if (def.id !== id) return def;
        const merged = { ...def, ...patch };
        if (patch.targetValue !== undefined || patch.direction !== undefined) {
          merged.targetDisplay = formatTargetDisplay(
            merged.direction,
            merged.targetValue,
            merged.unitLabel
          );
        }
        return merged;
      })
    );
  };

  const handleAddCustomKpi = (e: React.FormEvent) => {
    e.preventDefault();
    setNewKpiError(null);
    if (!newKpiNameTh.trim()) {
      setNewKpiError('กรุณาระบุชื่อหัวข้อ KPI ของหน่วยงาน');
      return;
    }

    const newId = nextSuggestedNo;
    const resolvedTarget = newKpiDir === 'eq_zero' ? 0 : Math.max(0, newKpiTarget);
    const resolvedUnit = newKpiUnit.trim() || 'ครั้ง';
    const newDef: KPIDefinition = {
      id: newId,
      code: newKpiCode.trim() || `KPI-${newId}`,
      dimension: newKpiDim,
      nameTh: newKpiNameTh.trim(),
      nameEn: '',
      unitLabel: resolvedUnit,
      formulaDescription: 'ตัวชี้วัดเพิ่มเติมของหน่วยงาน ICU 1',
      targetValue: resolvedTarget,
      warnThreshold: newKpiDir === 'eq_zero' ? 1 : Math.max(0, newKpiWarn),
      direction: newKpiDir,
      targetDisplay: formatTargetDisplay(newKpiDir, resolvedTarget, resolvedUnit),
      isRatePer1000Days: newKpiAgg === 'rate_per_1000_pd',
      isCustom: true,
      aggregateMode: newKpiAgg,
    };

    const nextDefs = [...targetDrafts, newDef];
    setTargetDrafts(nextDefs);
    onUpdateKpiDefinitions(nextDefs);
    setNewKpiNameTh('');
    setNewKpiTarget(0);
    setNewKpiWarn(0);
    setSavedNotice(
      `เพิ่มหัวข้อ "${newDef.code}: ${newDef.nameTh}" แล้ว สามารถกรอกค่าได้ทันทีในหน้าบันทึกสถิติรายเดือน`
    );
  };

  const handleDeleteCustomKpi = (id: number) => {
    const nextDefs = targetDrafts.filter((d) => d.id !== id);
    setTargetDrafts(nextDefs);
    onUpdateKpiDefinitions(nextDefs);
    setSavedNotice('ลบหัวข้อ KPI เพิ่มเติมออกจากรายการแล้ว');
  };

  const handleSaveTargets = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateKpiDefinitions(targetDrafts);
    setSavedNotice('บันทึกเกณฑ์ตัวชี้วัดทั้งหมดเรียบร้อยแล้ว Dashboard และรายงานอัปเดตทันที');
  };

  const handleResetTargets = () => {
    const customOnly = targetDrafts.filter((d) => d.isCustom);
    const resetDefs = [...DEFAULT_KPI_DEFINITIONS, ...customOnly];
    setTargetDrafts(resetDefs);
    onUpdateKpiDefinitions(resetDefs);
    setSavedNotice('รีเซ็ตเกณฑ์ตัวชี้วัดมาตรฐาน 17 ข้อกลับเป็นค่าเริ่มต้นแล้ว');
  };

  const per1000 = (n: number, denom?: number) => {
    const d = denom !== undefined ? denom : formState?.patientDays ?? 0;
    return d > 0 ? ((n / d) * 1000).toFixed(2) : '0.00';
  };

  const inputCls =
    'w-full rounded-lg border-2 border-slate-300 bg-white px-3.5 py-2.5 text-base font-medium text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none';

  return (
    <div ref={formTopRef} className="space-y-6">
      {/* Sub-navigation bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-sky-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-sky-50/80 p-1.5 border-2 border-sky-200">
          <button
            type="button"
            onClick={() => setActiveTab('monthly')}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'monthly'
                ? 'bg-teal-600 text-white font-bold shadow-xs'
                : 'text-slate-700 hover:text-slate-900 hover:bg-white/70'
            }`}
          >
            ลงบันทึกสถิติรายเดือน
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('incident')}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'incident'
                ? 'bg-teal-600 text-white font-bold shadow-xs'
                : 'text-slate-700 hover:text-slate-900 hover:bg-white/70'
            }`}
          >
            อุบัติการณ์และข้อร้องเรียน
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('quality')}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'quality'
                ? 'bg-teal-600 text-white font-bold shadow-xs'
                : 'text-slate-700 hover:text-slate-900 hover:bg-white/70'
            }`}
          >
            อบรม &amp; นวัตกรรม (KPI 15–17)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('targets')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'targets'
                ? 'bg-violet-600 text-white font-bold shadow-xs'
                : 'text-slate-700 hover:text-slate-900 hover:bg-white/70'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>เพิ่มหัวข้อ &amp; แก้ไขเกณฑ์ KPI</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onRequestSyncToSheet}
          disabled={!isGoogleConnected || !hasSpreadsheet}
          className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-700 disabled:bg-slate-100 disabled:text-slate-400 disabled:border-2 disabled:border-slate-200 transition-colors whitespace-nowrap shrink-0"
        >
          <CloudUpload className="h-4 w-4" />
          <span>อัปเดตข้อมูลขึ้น Google Sheets</span>
        </button>
      </div>

      {savedNotice && (
        <div className="rounded-xl border-2 border-emerald-300 bg-emerald-50 px-5 py-3.5 text-sm font-bold text-emerald-900">
          {savedNotice}
        </div>
      )}

      {/* TAB 1: MONTHLY ENTRY + SAVED RECORDS TABLE BELOW */}
      {activeTab === 'monthly' && formState && (
        <div className="space-y-6">
          <form
            onSubmit={handleSaveMonthly}
            className="rounded-2xl border-2 border-teal-300 bg-white p-6 space-y-6 shadow-xs"
          >
            <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-slate-200 pb-5">
              <div>
                <p className="text-xs font-bold text-teal-700">
                  บันทึกข้อมูลรายเดือน (กรอกเดือนละ 1 ชุด)
                </p>
                <h2 className="mt-0.5 text-2xl font-extrabold text-slate-900">
                  แบบบันทึกสถิติภาพรวม ICU 1 ประจำเดือน (ปีงบประมาณ {fiscalYear})
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  กรอกข้อมูลรวมทั้งหอผู้ป่วยหนัก 1 เดือนละ 1 ชุด และแก้ไขย้อนหลังได้จากตารางด้านล่าง
                </p>
              </div>

              <div className="min-w-[260px]">
                <label
                  htmlFor="entry-month-select"
                  className="block text-sm font-bold text-slate-800 mb-1.5"
                >
                  เลือกเดือนที่ต้องการบันทึก / แก้ไข
                </label>
                <select
                  id="entry-month-select"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(Number(e.target.value))}
                  className="w-full rounded-lg border-2 border-teal-300 bg-teal-50/40 px-4 py-2.5 text-base font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  {FISCAL_MONTHS.map((m) => (
                    <option key={m.index} value={m.index}>
                      เดือนที่ {m.index}: {m.labelTh}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="rounded-2xl border-2 border-slate-300 bg-slate-50/80 p-5">
              <div className="mb-4">
                <span className="text-xs font-bold text-slate-600">ตัวหารสถิติพื้นฐาน</span>
                <h3 className="text-lg font-extrabold text-slate-900">
                  ข้อมูลพื้นฐานและตัวหารคำนวณอัตรา (Patient-days &amp; Device-days)
                </h3>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <FieldInput
                  label="วันนอนรวม (Patient-days)"
                  value={formState.patientDays}
                  onChange={(v) => updateNum('patientDays', v)}
                />
                <FieldInput
                  label="วันใช้เครื่องช่วยหายใจ (Vent-days)"
                  value={formState.ventilatorDays}
                  onChange={(v) => updateNum('ventilatorDays', v)}
                />
                <FieldInput
                  label="วันคาสายสวนปัสสาวะ (Foley-days)"
                  value={formState.foleyDays}
                  onChange={(v) => updateNum('foleyDays', v)}
                />
                <FieldInput
                  label="จำนวนผู้ป่วยรับไว้ (ราย)"
                  value={formState.admittedPatients}
                  onChange={(v) => updateNum('admittedPatients', v)}
                />
              </div>
            </div>

            {/* Dimension 1 with KPI-02 Separated into 3 Vertical Stacked Channels */}
            <div className="rounded-2xl border-2 border-teal-300 bg-teal-50/60 p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold text-teal-800">มิติที่ 1</span>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    การควบคุมการติดเชื้อในสถานพยาบาล (ต่อ 1,000 วันนอน)
                  </h3>
                </div>
                <span className="rounded-lg border-2 border-teal-300 bg-white px-3.5 py-1.5 font-mono text-base font-extrabold tabular-nums text-teal-800">
                  NI Rate = {per1000(formState.niCount)} / 1,000 วันนอน
                </span>
              </div>

              <div className="rounded-xl border-2 border-sky-300 bg-white p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-base font-extrabold text-sky-900">
                    KPI-02: อัตราการติดเชื้อจำแนก 3 หน่วยย่อย (เรียงลำดับช่องลงมา)
                  </div>
                  <span className="text-xs font-semibold text-slate-600">
                    ระบบรวมยอดไปยัง KPI-01 NI รวมให้อัตโนมัติ
                  </span>
                </div>

                {/* Row 1: VAP */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center rounded-xl border-2 border-sky-200 bg-sky-50/60 p-3.5">
                  <div className="sm:col-span-5">
                    <div className="text-base font-extrabold text-slate-900">
                      KPI-02.1 · 1. VAP (ปอดอักเสบจากการใช้เครื่องช่วยหายใจ)
                    </div>
                    <div className="text-xs font-medium text-slate-600">
                      ระบุจำนวนครั้งการเกิด VAP ในเดือน{formState.monthLabelTh}
                    </div>
                  </div>
                  <div className="sm:col-span-3">
                    <input
                      type="number"
                      min="0"
                      step="1"
                      aria-label="KPI-02.1 VAP (ครั้ง)"
                      value={formState.vapCount}
                      onChange={(e) => updateNum('vapCount', e.target.value)}
                      className="w-full rounded-lg border-2 border-sky-300 bg-white px-3.5 py-2 font-mono text-lg font-extrabold tabular-nums text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-4 font-mono text-xs sm:text-right text-slate-800 tabular-nums space-y-0.5">
                    <div className="text-sm font-bold text-sky-900">{per1000(formState.vapCount)} / 1,000 วันนอน</div>
                    <div className="text-slate-600">
                      {per1000(formState.vapCount, formState.ventilatorDays)} / 1,000 วันเครื่องช่วยหายใจ
                    </div>
                  </div>
                </div>

                {/* Row 2: CAUTI */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center rounded-xl border-2 border-teal-200 bg-teal-50/50 p-3.5">
                  <div className="sm:col-span-5">
                    <div className="text-base font-extrabold text-slate-900">
                      KPI-02.2 · 2. CAUTI (ติดเชื้อระบบทางเดินปัสสาวะจากการคาสายสวน)
                    </div>
                    <div className="text-xs font-medium text-slate-600">
                      ระบุจำนวนครั้งการเกิด CAUTI ในเดือน{formState.monthLabelTh}
                    </div>
                  </div>
                  <div className="sm:col-span-3">
                    <input
                      type="number"
                      min="0"
                      step="1"
                      aria-label="KPI-02.2 CAUTI (ครั้ง)"
                      value={formState.cautiCount}
                      onChange={(e) => updateNum('cautiCount', e.target.value)}
                      className="w-full rounded-lg border-2 border-teal-300 bg-white px-3.5 py-2 font-mono text-lg font-extrabold tabular-nums text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-4 font-mono text-xs sm:text-right text-slate-800 tabular-nums space-y-0.5">
                    <div className="text-sm font-bold text-teal-900">{per1000(formState.cautiCount)} / 1,000 วันนอน</div>
                    <div className="text-slate-600">
                      {per1000(formState.cautiCount, formState.foleyDays)} / 1,000 วันคาสายสวน
                    </div>
                  </div>
                </div>

                {/* Row 3: LRI / Pneumonia */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center rounded-xl border-2 border-violet-200 bg-violet-50/50 p-3.5">
                  <div className="sm:col-span-5">
                    <div className="text-base font-extrabold text-slate-900">
                      KPI-02.3 · 3. LRI / Pneumonia (ติดเชื้อทางเดินหายใจส่วนล่างอื่น)
                    </div>
                    <div className="text-xs font-medium text-slate-600">
                      ระบุจำนวนครั้งการเกิด LRI / Pneumonia ในเดือน{formState.monthLabelTh}
                    </div>
                  </div>
                  <div className="sm:col-span-3">
                    <input
                      type="number"
                      min="0"
                      step="1"
                      aria-label="KPI-02.3 LRI / Pneumonia (ครั้ง)"
                      value={formState.lriPneumoniaCount}
                      onChange={(e) => updateNum('lriPneumoniaCount', e.target.value)}
                      className="w-full rounded-lg border-2 border-violet-300 bg-white px-3.5 py-2 font-mono text-lg font-extrabold tabular-nums text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-4 font-mono text-xs sm:text-right text-slate-800 tabular-nums">
                    <div className="text-sm font-bold text-violet-900">{per1000(formState.lriPneumoniaCount)} / 1,000 วันนอน</div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FieldInput
                  label="KPI-01: NI รวมทั้งสิ้น (ครั้ง)"
                  value={formState.niCount}
                  onChange={(v) => updateNum('niCount', v)}
                  hint="คำนวณรวมอัตโนมัติจาก VAP + CAUTI + LRI (ปรับแก้ได้)"
                />
                <FieldInput
                  label="KPI-08: บุคลากรติดเชื้อจากการปฏิบัติงาน (ราย)"
                  value={formState.staffInfectionCount}
                  onChange={(v) => updateNum('staffInfectionCount', v)}
                />
              </div>
            </div>

            <div className="rounded-2xl border-2 border-sky-300 bg-sky-50/60 p-5">
              <span className="text-xs font-bold text-sky-800">มิติที่ 2</span>
              <h3 className="text-lg font-extrabold text-slate-900 mb-4">
                ความปลอดภัยของผู้ป่วยและอุบัติการณ์ทางคลินิก
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <FieldInput
                  label="KPI-03a: ดึงท่อฯ ไม่ต้องใส่ใหม่"
                  value={formState.extubationNoReintubation}
                  onChange={(v) => updateNum('extubationNoReintubation', v)}
                />
                <FieldInput
                  label="KPI-03b: ดึงท่อฯ ต้องใส่ใหม่"
                  value={formState.extubationReintubation}
                  onChange={(v) => updateNum('extubationReintubation', v)}
                />
                <FieldInput
                  label="KPI-04: แผลกดทับระดับ 2–4"
                  value={formState.pressureInjuryStage2to4}
                  onChange={(v) => updateNum('pressureInjuryStage2to4', v)}
                  hint={`${per1000(formState.pressureInjuryStage2to4)} / 1,000 PD`}
                />
                <FieldInput
                  label="KPI-05: ระบุตัวตนผิดพลาด"
                  value={formState.idErrorCount}
                  onChange={(v) => updateNum('idErrorCount', v)}
                />
                <FieldInput
                  label="KPI-06: ให้เลือดผิดคน/หมู่/ชนิด"
                  value={formState.bloodTransfusionErrorCount}
                  onChange={(v) => updateNum('bloodTransfusionErrorCount', v)}
                />
                <FieldInput
                  label="KPI-07a: Med Error (ครั้ง)"
                  value={formState.medErrorCount}
                  onChange={(v) => updateNum('medErrorCount', v)}
                />
                <FieldInput
                  label="KPI-07b: แพ้ยาซ้ำ (ครั้ง)"
                  value={formState.repeatDrugAllergyCount}
                  onChange={(v) => updateNum('repeatDrugAllergyCount', v)}
                />
                <FieldInput
                  label="KPI-09: ผ่าตัดผิดคน/ข้าง/หัตถการ"
                  value={formState.wrongSurgeryProcedureCount}
                  onChange={(v) => updateNum('wrongSurgeryProcedureCount', v)}
                />
                <FieldInput
                  label="KPI-10a: Phlebitis (ครั้ง)"
                  value={formState.phlebitisCount}
                  onChange={(v) => updateNum('phlebitisCount', v)}
                />
                <FieldInput
                  label="KPI-10b: Extravasation (ครั้ง)"
                  value={formState.extravasationCount}
                  onChange={(v) => updateNum('extravasationCount', v)}
                />
                <FieldInput
                  label="KPI-11: รายงาน Lab ล่าช้า/ผิด"
                  value={formState.labDelayOrErrorCount}
                  onChange={(v) => updateNum('labDelayOrErrorCount', v)}
                />
                <FieldInput
                  label="KPI-12: พลัดตกหกล้ม (ครั้ง)"
                  value={formState.fallCount}
                  onChange={(v) => updateNum('fallCount', v)}
                />
              </div>
            </div>

            <div className="rounded-2xl border-2 border-violet-300 bg-violet-50/55 p-5">
              <span className="text-xs font-bold text-violet-800">มิติที่ 3 และ 4</span>
              <h3 className="text-lg font-extrabold text-slate-900 mb-4">
                คุณภาพบริการ ความพึงพอใจ เวชระเบียน และการพัฒนาบุคลากร
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <FieldInput
                  label="KPI-13: ความพึงพอใจ (%)"
                  value={formState.satisfactionPercent}
                  step="0.1"
                  onChange={(v) => updateNum('satisfactionPercent', v)}
                />
                <FieldInput
                  label="จำนวนผู้ตอบแบบประเมิน"
                  value={formState.satisfactionRespondents}
                  onChange={(v) => updateNum('satisfactionRespondents', v)}
                />
                <FieldInput
                  label="KPI-14: ข้อร้องเรียนพฤติกรรม (ครั้ง)"
                  value={formState.staffComplaintCount}
                  onChange={(v) => updateNum('staffComplaintCount', v)}
                />
                <FieldInput
                  label="KPI-17: Audit Chart สมบูรณ์ (%)"
                  value={formState.auditChartPercent}
                  step="0.1"
                  onChange={(v) => updateNum('auditChartPercent', v)}
                />
                <FieldInput
                  label="จำนวนแฟ้ม Audit Chart"
                  value={formState.auditChartSampleSize}
                  onChange={(v) => updateNum('auditChartSampleSize', v)}
                />
                <FieldInput
                  label="พยาบาลวิชาชีพทั้งหมด (คน)"
                  value={formState.totalRegisteredNurses}
                  onChange={(v) => updateNum('totalRegisteredNurses', v)}
                />
                <FieldInput
                  label="KPI-15: อบรมเฉพาะทางวิกฤติ (คน)"
                  value={formState.trainedCriticalCareNurses}
                  onChange={(v) => updateNum('trainedCriticalCareNurses', v)}
                />
                <FieldInput
                  label="KPI-16: งานคุณภาพ/นวัตกรรม (เรื่อง)"
                  value={formState.innovationProjectCount}
                  onChange={(v) => updateNum('innovationProjectCount', v)}
                />
              </div>
            </div>

            {/* Dynamic Custom Unit KPIs Section */}
            <div className="rounded-2xl border-2 border-rose-300 bg-rose-50/55 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <span className="text-xs font-bold text-rose-800">หัวข้อ KPI ประจำหน่วยงาน</span>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    หัวข้อตัวชี้วัดเพิ่มเติมของหน่วยงาน (Custom Unit KPIs)
                  </h3>
                  <p className="text-xs text-slate-600">
                    ตัวชี้วัดที่หน่วยงานเพิ่มเองจะแสดงช่องให้บันทึกที่นี่โดยอัตโนมัติ
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('targets')}
                  className="inline-flex items-center gap-1.5 rounded-lg border-2 border-rose-300 bg-white px-3.5 py-2 text-sm font-bold text-rose-900 hover:bg-rose-50 transition-colors whitespace-nowrap"
                >
                  <PlusCircle className="h-4 w-4" />
                  <span>เพิ่มหัวข้อ KPI ใหม่</span>
                </button>
              </div>

              {customKpis.length === 0 ? (
                <p className="text-sm text-slate-600">
                  ยังไม่มีหัวข้อ KPI เพิ่มเติม — หากต้องการเพิ่มตัวชี้วัดเฉพาะของหน่วยงาน กดปุ่ม &ldquo;เพิ่มหัวข้อ KPI ใหม่&rdquo; ด้านขวาได้เลย
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {customKpis.map((def) => {
                    const val = Number(formState.customValues?.[String(def.id)] ?? 0);
                    return (
                      <FieldInput
                        key={def.id}
                        label={`${def.code}: ${def.nameTh} (${def.unitLabel})`}
                        value={val}
                        step={def.unitLabel.includes('%') ? '0.1' : '1'}
                        onChange={(v) => updateCustomNum(def.id, v)}
                        hint={
                          def.aggregateMode === 'rate_per_1000_pd'
                            ? `${per1000(val)} / 1,000 PD`
                            : `เกณฑ์: ${def.targetDisplay}`
                        }
                      />
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-6 py-2.5 text-base font-semibold text-white hover:bg-teal-700 transition-colors"
              >
                <Save className="h-4 w-4" />
                <span>บันทึกข้อมูลเดือน{formState.monthLabelTh}</span>
              </button>
            </div>
          </form>

          {/* Saved Monthly Records Table */}
          <section className="rounded-2xl border-2 border-sky-200 bg-white overflow-hidden shadow-xs">
            <div className="border-b-2 border-sky-100 bg-gradient-to-r from-sky-50 via-teal-50 to-violet-50 px-6 py-4">
              <h3 className="text-xl font-extrabold text-slate-900">
                ตารางข้อมูลรายเดือนที่บันทึกไว้แล้ว — ปีงบประมาณ {fiscalYear}
              </h3>
              <p className="text-sm text-slate-600">
                คลิกปุ่ม &ldquo;แก้ไข&rdquo; ด้านหลังแถวของเดือนที่ต้องการเพื่อเรียกข้อมูลขึ้นมาแก้ไขในแบบฟอร์มด้านบน
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-teal-50/60 text-slate-700 font-semibold">
                    <th className="py-3 pl-6 pr-3 whitespace-nowrap">เดือน</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">วันนอนรวม</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">NI (ครั้ง)</th>
                    <th className="py-3 px-3 whitespace-nowrap">KPI-02 จำแนก 3 หน่วยย่อย</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">ดึงท่อฯ (ไม่ใส่/ใส่)</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">แผลกดทับ</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">พึงพอใจ</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Audit Chart</th>
                    <th className="py-3 pl-3 pr-6 text-right whitespace-nowrap">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                  {records.map((rec) => {
                    const isEditing = rec.monthIndex === selectedMonth;
                    return (
                      <tr
                        key={rec.id}
                        className={isEditing ? 'bg-teal-50/70' : 'hover:bg-slate-50'}
                      >
                        <td className="py-3 pl-6 pr-3 font-sans font-semibold text-slate-900 whitespace-nowrap">
                          {rec.monthLabelTh} ({rec.calendarMonthYear})
                        </td>
                        <td className="py-3 px-3 text-right text-slate-800">
                          {rec.patientDays.toLocaleString()}
                        </td>
                        <td className="py-3 px-3 text-right text-slate-800">{rec.niCount}</td>
                        <td className="py-3 px-3 text-xs text-slate-700 space-y-0.5">
                          <div>VAP: {rec.vapCount}</div>
                          <div>CAUTI: {rec.cautiCount}</div>
                          <div>LRI: {rec.lriPneumoniaCount}</div>
                        </td>
                        <td className="py-3 px-3 text-right text-slate-700">
                          {rec.extubationNoReintubation} / {rec.extubationReintubation}
                        </td>
                        <td className="py-3 px-3 text-right text-slate-700">
                          {rec.pressureInjuryStage2to4}
                        </td>
                        <td className="py-3 px-3 text-right text-slate-800">
                          {rec.satisfactionPercent > 0 ? `${rec.satisfactionPercent.toFixed(1)}%` : '-'}
                        </td>
                        <td className="py-3 px-3 text-right text-slate-800">
                          {rec.auditChartPercent > 0 ? `${rec.auditChartPercent.toFixed(1)}%` : '-'}
                        </td>
                        <td className="py-3 pl-3 pr-6 text-right font-sans">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedMonth(rec.monthIndex);
                              scrollToForm();
                            }}
                            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-teal-50 hover:border-teal-400 whitespace-nowrap"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>{isEditing ? 'กำลังแก้ไข' : 'แก้ไข'}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: INCIDENT LOG + EDITABLE TABLE BELOW */}
      {activeTab === 'incident' && (
        <div className="space-y-6">
          <form
            onSubmit={handleSaveIncident}
            className="rounded-2xl border-2 border-rose-300 bg-white p-6 space-y-5 shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {editingIncidentId
                    ? 'แก้ไขบันทึกอุบัติการณ์ / ข้อร้องเรียน'
                    : 'บันทึกอุบัติการณ์และข้อร้องเรียนพฤติกรรมการบริการ (ระบุชื่อรายบุคคล)'}
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  บันทึกเฉพาะรายเหตุการณ์ พร้อมระบุกลุ่มผู้ป่วยประกอบการทบทวน (อายุรกรรม / ศัลยกรรม / Covid-19 &amp; Airborne)
                </p>
              </div>
              {editingIncidentId && (
                <button
                  type="button"
                  onClick={resetIncidentForm}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
                >
                  <X className="h-4 w-4" />
                  <span>ยกเลิกการแก้ไข</span>
                </button>
              )}
            </div>

            {incError && (
              <div className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">
                {incError}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">วันที่เกิดเหตุ</label>
                <input
                  type="date"
                  value={incDate}
                  onChange={(e) => setIncDate(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">หัวข้อตัวชี้วัด (KPI)</label>
                <select
                  value={incKpi}
                  onChange={(e) => {
                    const val = Number(e.target.value) as IncidentLogEntry['kpiNumber'];
                    setIncKpi(val);
                    if (val === 14) setIncSubType('ข้อร้องเรียนพฤติกรรมบริการ');
                    if (val === 3) setIncSubType('ดึงท่อช่วยหายใจ');
                    if (val === 7) setIncSubType('Med Error / แพ้ยาซ้ำ');
                    if (val === 10) setIncSubType('Phlebitis / Extravasation');
                  }}
                  className={inputCls}
                >
                  <option value={14}>KPI-14: ข้อร้องเรียนพฤติกรรมบริการของเจ้าหน้าที่ (ระบุชื่อ)</option>
                  <option value={3}>KPI-03: การดึงท่อช่วยหายใจ (ไม่ต้องใส่ใหม่ / ต้องใส่ใหม่)</option>
                  <option value={5}>KPI-05: การระบุตัวตนผิดพลาด</option>
                  <option value={6}>KPI-06: การให้เลือดผิดคน/หมู่/ชนิด</option>
                  <option value={7}>KPI-07: Med Error / การแพ้ยาซ้ำ</option>
                  <option value={8}>KPI-08: บุคลากรติดเชื้อจากการปฏิบัติงาน</option>
                  <option value={9}>KPI-09: ผ่าตัดผิดคน/ข้าง/หัตถการ</option>
                  <option value={10}>KPI-10: Phlebitis / Extravasation</option>
                  <option value={11}>KPI-11: รายงานผล Lab ล่าช้า/ไม่ถูกต้อง</option>
                  <option value={12}>KPI-12: พลัดตกหกล้ม</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">ประเภทผู้ป่วย (หมายเหตุประกอบ)</label>
                <select
                  value={incGroup}
                  onChange={(e) => setIncGroup(e.target.value as PatientUnitGroup)}
                  className={inputCls}
                >
                  <option value="general">{PATIENT_GROUP_LABELS.general}</option>
                  <option value="med">{PATIENT_GROUP_LABELS.med}</option>
                  <option value="surg">{PATIENT_GROUP_LABELS.surg}</option>
                  <option value="covid_airborne">{PATIENT_GROUP_LABELS.covid_airborne}</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  ชื่อเจ้าหน้าที่ {incKpi === 14 ? '(บังคับระบุชื่อ)' : '(ถ้ามี)'}
                </label>
                <input
                  type="text"
                  value={incStaffName}
                  onChange={(e) => setIncStaffName(e.target.value)}
                  placeholder="เช่น พว. ..."
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">ประเภทย่อย</label>
                <input
                  type="text"
                  value={incSubType}
                  onChange={(e) => setIncSubType(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">ระดับความรุนแรง</label>
                <select
                  value={incSeverity}
                  onChange={(e) => setIncSeverity(e.target.value as IncidentLogEntry['severity'])}
                  className={inputCls}
                >
                  <option value="ข้อร้องเรียนบริการ">ข้อร้องเรียนบริการ</option>
                  <option value="ระดับต่ำ (A-B)">ระดับต่ำ (A-B)</option>
                  <option value="ระดับปานกลาง (C-D)">ระดับปานกลาง (C-D)</option>
                  <option value="ระดับรุนแรง (E-I)">ระดับรุนแรง (E-I)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">สถานะดำเนินการ</label>
                <select
                  value={incStatus}
                  onChange={(e) => setIncStatus(e.target.value as IncidentLogEntry['status'])}
                  className={inputCls}
                >
                  <option value="กำลังดำเนินการ">กำลังดำเนินการ</option>
                  <option value="แก้ไขแล้วเสร็จ">แก้ไขแล้วเสร็จ</option>
                  <option value="ติดตามต่อเนื่อง">ติดตามต่อเนื่อง</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">รายละเอียดเหตุการณ์</label>
                <textarea
                  rows={3}
                  value={incDesc}
                  onChange={(e) => setIncDesc(e.target.value)}
                  placeholder="ระบุลักษณะเหตุการณ์หรือข้อร้องเรียน..."
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">แนวทางแก้ไข / การป้องกันซ้ำ</label>
                <textarea
                  rows={3}
                  value={incAction}
                  onChange={(e) => setIncAction(e.target.value)}
                  placeholder="ระบุการแก้ไขทันทีและแผนติดตามผล..."
                  className={inputCls}
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-5 py-2.5 text-base font-semibold text-white hover:bg-teal-700 transition-colors"
              >
                {editingIncidentId ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                <span>{editingIncidentId ? 'บันทึกการแก้ไขเหตุการณ์' : 'เพิ่มบันทึกอุบัติการณ์'}</span>
              </button>
            </div>
          </form>

          <section className="rounded-2xl border-2 border-sky-200 bg-white overflow-hidden shadow-xs">
            <div className="border-b-2 border-sky-100 bg-sky-50/70 px-6 py-4">
              <h3 className="text-lg font-extrabold text-slate-900">
                รายการอุบัติการณ์และข้อร้องเรียนที่บันทึกไว้ ({incidents.length} รายการ)
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-sky-50/60 text-slate-700 font-semibold">
                    <th className="py-3 pl-6 pr-3 whitespace-nowrap">วันที่</th>
                    <th className="py-3 px-3 whitespace-nowrap">KPI</th>
                    <th className="py-3 px-3 whitespace-nowrap">ชื่อเจ้าหน้าที่</th>
                    <th className="py-3 px-3">รายละเอียด</th>
                    <th className="py-3 px-3 whitespace-nowrap">สถานะ</th>
                    <th className="py-3 pl-3 pr-6 text-right whitespace-nowrap">แก้ไข / ลบ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {incidents.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="py-3 pl-6 pr-3 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {item.date}
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-900 whitespace-nowrap">
                        KPI-{item.kpiNumber} · {item.kpiSubType}
                      </td>
                      <td className="py-3 px-3 font-medium text-slate-800">
                        {item.staffName || '-'}
                      </td>
                      <td className="py-3 px-3 text-slate-700 max-w-md">{item.description}</td>
                      <td className="py-3 px-3 font-semibold text-teal-700 whitespace-nowrap">
                        {item.status}
                      </td>
                      <td className="py-3 pl-3 pr-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleEditIncidentClick(item)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-teal-50"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>แก้ไข</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteIncident(item.id)}
                            className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>ลบ</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {incidents.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-500">
                        ยังไม่มีบันทึกอุบัติการณ์ในปีงบประมาณนี้
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: QUALITY / INNOVATION + EDITABLE TABLE BELOW */}
      {activeTab === 'quality' && (
        <div className="space-y-6">
          <form
            onSubmit={handleSaveQuality}
            className="rounded-2xl border-2 border-violet-300 bg-white p-6 space-y-5 shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {editingQualityId
                    ? 'แก้ไขรายการอบรมเฉพาะทาง / นวัตกรรม'
                    : 'บันทึกการอบรมเฉพาะทาง ICU (KPI-15), นวัตกรรม (KPI-16) และ Audit Chart (KPI-17)'}
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  จัดเก็บรายชื่อโครงการ CQI/นวัตกรรม หรือรายชื่อพยาบาลที่สำเร็จการอบรมเฉพาะทางผู้ป่วยวิกฤติ
                </p>
              </div>
              {editingQualityId && (
                <button
                  type="button"
                  onClick={resetQualityForm}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
                >
                  <X className="h-4 w-4" />
                  <span>ยกเลิกการแก้ไข</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">วันที่</label>
                <input
                  type="date"
                  value={qiDate}
                  onChange={(e) => setQiDate(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">ตัวชี้วัด</label>
                <select
                  value={qiKpi}
                  onChange={(e) => setQiKpi(Number(e.target.value) as 15 | 16 | 17)}
                  className={inputCls}
                >
                  <option value={15}>KPI-15: พยาบาลอบรมเฉพาะทางผู้ป่วยวิกฤติ</option>
                  <option value={16}>KPI-16: งานคุณภาพและนวัตกรรมหน่วยงาน</option>
                  <option value={17}>KPI-17: ผลการตรวจความสมบูรณ์เวชระเบียน (Audit Chart)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">ผลลัพธ์ / ตัวเลขชี้วัด</label>
                <input
                  type="text"
                  value={qiMetric}
                  onChange={(e) => setQiMetric(e.target.value)}
                  placeholder="เช่น ผ่านการอบรม +2 คน หรือ สมบูรณ์ 94%"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">สถานะโครงการ</label>
                <select
                  value={qiStatus}
                  onChange={(e) => setQiStatus(e.target.value as QualityInnovationEntry['status'])}
                  className={inputCls}
                >
                  <option value="กำลังดำเนินการ">กำลังดำเนินการ</option>
                  <option value="เสร็จสมบูรณ์">เสร็จสมบูรณ์</option>
                  <option value="ผ่านการรับรอง">ผ่านการรับรอง</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">ชื่อโครงการ / หลักสูตรอบรม / รอบ Audit</label>
                <input
                  type="text"
                  value={qiTitle}
                  onChange={(e) => setQiTitle(e.target.value)}
                  required
                  placeholder="ระบุชื่อเรื่อง..."
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">ผู้รับผิดชอบ / รายชื่อพยาบาลวิชาชีพ</label>
                <input
                  type="text"
                  value={qiOwner}
                  onChange={(e) => setQiOwner(e.target.value)}
                  placeholder="ระบุชื่อ-สกุลผู้ดำเนินการ..."
                  className={inputCls}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1.5">สรุปผลลัพธ์และการนำไปใช้ประโยชน์</label>
              <textarea
                rows={2}
                value={qiSummary}
                onChange={(e) => setQiSummary(e.target.value)}
                className={inputCls}
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-5 py-2.5 text-base font-semibold text-white hover:bg-teal-700 transition-colors"
              >
                {editingQualityId ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                <span>{editingQualityId ? 'บันทึกการแก้ไขรายการ' : 'เพิ่มรายการคุณภาพ / นวัตกรรม'}</span>
              </button>
            </div>
          </form>

          <section className="rounded-2xl border-2 border-violet-200 bg-white overflow-hidden shadow-xs">
            <div className="border-b-2 border-violet-100 bg-violet-50/70 px-6 py-4">
              <h3 className="text-lg font-extrabold text-slate-900">
                รายการอบรมและนวัตกรรมที่บันทึกไว้ ({qualityLogs.length} รายการ)
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-violet-50/60 text-slate-700 font-semibold">
                    <th className="py-3 pl-6 pr-3 whitespace-nowrap">วันที่</th>
                    <th className="py-3 px-3 whitespace-nowrap">ตัวชี้วัด</th>
                    <th className="py-3 px-3">ชื่อโครงการ / หลักสูตร</th>
                    <th className="py-3 px-3">ผู้รับผิดชอบ</th>
                    <th className="py-3 px-3 whitespace-nowrap">ผลลัพธ์</th>
                    <th className="py-3 pl-3 pr-6 text-right whitespace-nowrap">แก้ไข / ลบ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {qualityLogs.map((q) => (
                    <tr key={q.id} className="hover:bg-slate-50">
                      <td className="py-3 pl-6 pr-3 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {q.date}
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-900 whitespace-nowrap">
                        KPI-{q.kpiNumber}
                      </td>
                      <td className="py-3 px-3 font-medium text-slate-900">{q.title}</td>
                      <td className="py-3 px-3 text-slate-700">{q.ownerOrStaffName}</td>
                      <td className="py-3 px-3 font-mono font-semibold text-teal-700 whitespace-nowrap">
                        {q.metricValue}
                      </td>
                      <td className="py-3 pl-3 pr-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleEditQualityClick(q)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-teal-50"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>แก้ไข</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteQualityLog(q.id)}
                            className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>ลบ</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {qualityLogs.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-500">
                        ยังไม่มีรายการคุณภาพหรือนวัตกรรมในปีงบประมาณนี้
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: ADD CUSTOM UNIT KPI + EDIT KPI TARGETS / THRESHOLDS */}
      {activeTab === 'targets' && (
        <div className="space-y-6">
          {/* Add New Custom KPI Card */}
          <form
            onSubmit={handleAddCustomKpi}
            className="rounded-2xl border-2 border-violet-300 bg-gradient-to-r from-violet-50/85 via-sky-50/80 to-teal-50/85 p-6 space-y-5 shadow-xs"
          >
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                + เพิ่มหัวข้อตัวชี้วัด (KPI) ใหม่ของหน่วยงาน ICU 1
              </h2>
              <p className="mt-1 text-sm text-slate-700">
                สร้างหัวข้อ KPI เพิ่มเติมตามบริบทของหอผู้ป่วยหนัก 1 ระบบจะเพิ่มช่องกรอกข้อมูลรายเดือน ตารางสรุป Dashboard รายงานพิมพ์ และไฟล์ Excel/Google Sheets ให้อัตโนมัติ
              </p>
            </div>

            {newKpiError && (
              <div className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-800">
                {newKpiError}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  รหัสตัวชี้วัด
                </label>
                <input
                  type="text"
                  value={newKpiCode}
                  onChange={(e) => setNewKpiCode(e.target.value)}
                  className={inputCls}
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  จัดอยู่ในมิติที่
                </label>
                <select
                  value={newKpiDim}
                  onChange={(e) => setNewKpiDim(Number(e.target.value) as DimensionId)}
                  className={inputCls}
                >
                  {DIMENSIONS.map((d) => (
                    <option key={d.id} value={d.id}>
                      มิติที่ {d.id}: {d.titleTh}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  ชื่อหัวข้อ KPI ของหน่วยงาน *
                </label>
                <input
                  type="text"
                  value={newKpiNameTh}
                  onChange={(e) => setNewKpiNameTh(e.target.value)}
                  placeholder="เช่น อัตราการปฏิบัติตาม VAP Bundle หรือ การ Re-admission ภายใน 48 ชม."
                  className={inputCls}
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  หน่วยนับ
                </label>
                <input
                  type="text"
                  value={newKpiUnit}
                  onChange={(e) => setNewKpiUnit(e.target.value)}
                  placeholder="ครั้ง / ราย / ร้อยละ (%) / ต่อ 1,000 วันนอน"
                  className={inputCls}
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  วิธีคำนวณสรุปผลรวม
                </label>
                <select
                  value={newKpiAgg}
                  onChange={(e) =>
                    setNewKpiAgg(
                      e.target.value as NonNullable<KPIDefinition['aggregateMode']>
                    )
                  }
                  className={inputCls}
                >
                  <option value="sum">รวมจำนวนทั้งปี (Sum)</option>
                  <option value="rate_per_1000_pd">คำนวณอัตราต่อ 1,000 วันนอน</option>
                  <option value="avg">หาค่าเฉลี่ยรายเดือน (Average / %)</option>
                  <option value="latest">ใช้ค่าเดือนล่าสุด</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  เกณฑ์การประเมินผล
                </label>
                <select
                  value={newKpiDir}
                  onChange={(e) =>
                    setNewKpiDir(e.target.value as KPIDefinition['direction'])
                  }
                  className={inputCls}
                >
                  <option value="lte">≤ น้อยกว่าหรือเท่ากับเกณฑ์</option>
                  <option value="gte">≥ มากกว่าหรือเท่ากับเกณฑ์</option>
                  <option value="eq_zero">= 0 (ต้องเป็นศูนย์)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                    เป้าหมาย
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    disabled={newKpiDir === 'eq_zero'}
                    value={newKpiDir === 'eq_zero' ? 0 : newKpiTarget}
                    onChange={(e) => setNewKpiTarget(Math.max(0, Number(e.target.value) || 0))}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                    เฝ้าระวัง
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    disabled={newKpiDir === 'eq_zero'}
                    value={newKpiDir === 'eq_zero' ? 1 : newKpiWarn}
                    onChange={(e) => setNewKpiWarn(Math.max(0, Number(e.target.value) || 0))}
                    className={inputCls}
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-5 py-2.5 text-base font-semibold text-white hover:bg-violet-700 transition-colors"
              >
                <Plus className="h-4 w-4" />
                <span>เพิ่มหัวข้อ KPI เข้าสู่ระบบ</span>
              </button>
            </div>
          </form>

          {/* Editable Benchmarks Table */}
          <form
            onSubmit={handleSaveTargets}
            className="rounded-2xl border-2 border-teal-200 bg-white overflow-hidden shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-teal-100 bg-teal-50/60 px-6 py-5">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">
                  แก้ไขเกณฑ์เป้าหมายตัวชี้วัดทั้งหมด ({targetDrafts.length} หัวข้อ)
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  ปรับค่าเป้าหมาย เกณฑ์เฝ้าระวัง และทิศทางการประเมินผลของแต่ละตัวชี้วัดได้ทันที
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleResetTargets}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>รีเซ็ตค่ามาตรฐาน</span>
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
                >
                  <Save className="h-4 w-4" />
                  <span>บันทึกเกณฑ์ตัวชี้วัด</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-teal-50/60 text-slate-700 font-semibold">
                    <th className="py-3.5 pl-6 pr-3 whitespace-nowrap">รหัส</th>
                    <th className="py-3.5 px-3">ชื่อตัวชี้วัด</th>
                    <th className="py-3.5 px-3 whitespace-nowrap">ทิศทางเกณฑ์</th>
                    <th className="py-3.5 px-3 whitespace-nowrap">ค่าเป้าหมาย (Target)</th>
                    <th className="py-3.5 px-3 whitespace-nowrap">ค่าเฝ้าระวัง (Watch)</th>
                    <th className="py-3.5 px-3 whitespace-nowrap">ข้อความแสดงผลเกณฑ์</th>
                    <th className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {targetDrafts.map((def) => (
                    <tr key={def.id} className="hover:bg-slate-50">
                      <td className="py-3 pl-6 pr-3 font-mono font-bold text-teal-800 whitespace-nowrap">
                        {def.code}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900">{def.nameTh}</div>
                        <div className="text-xs text-slate-500">
                          มิติที่ {def.dimension} · หน่วย: {def.unitLabel}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <select
                          value={def.direction}
                          onChange={(e) =>
                            updateTargetDraft(def.id, {
                              direction: e.target.value as KPIDefinition['direction'],
                              targetValue:
                                e.target.value === 'eq_zero' ? 0 : def.targetValue,
                            })
                          }
                          className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                        >
                          <option value="lte">≤ น้อยกว่าหรือเท่ากับ</option>
                          <option value="gte">≥ มากกว่าหรือเท่ากับ</option>
                          <option value="eq_zero">= 0 (ต้องเป็นศูนย์)</option>
                        </select>
                      </td>
                      <td className="py-3 px-3">
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          disabled={def.direction === 'eq_zero'}
                          value={def.targetValue}
                          onChange={(e) =>
                            updateTargetDraft(def.id, {
                              targetValue: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="w-28 rounded-md border border-slate-300 bg-white px-3 py-1.5 font-mono text-sm tabular-nums text-slate-900 disabled:bg-slate-100 disabled:text-slate-400 focus:border-teal-600 focus:outline-none"
                        />
                      </td>
                      <td className="py-3 px-3">
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          disabled={def.direction === 'eq_zero'}
                          value={def.warnThreshold}
                          onChange={(e) =>
                            updateTargetDraft(def.id, {
                              warnThreshold: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="w-28 rounded-md border border-slate-300 bg-white px-3 py-1.5 font-mono text-sm tabular-nums text-slate-900 disabled:bg-slate-100 disabled:text-slate-400 focus:border-teal-600 focus:outline-none"
                        />
                      </td>
                      <td className="py-3 px-3">
                        <input
                          type="text"
                          value={def.targetDisplay}
                          onChange={(e) =>
                            updateTargetDraft(def.id, { targetDisplay: e.target.value })
                          }
                          className="w-48 rounded-md border border-slate-300 bg-white px-3 py-1.5 font-mono text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                        />
                      </td>
                      <td className="py-3 pl-3 pr-6 text-right whitespace-nowrap">
                        {def.isCustom ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteCustomKpi(def.id)}
                            className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>ลบหัวข้อ</span>
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">มาตรฐาน</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

interface FieldInputProps {
  label: string;
  value: number;
  onChange: (value: string) => void;
  step?: string;
  hint?: string;
}

const FieldInput: React.FC<FieldInputProps> = ({
  label,
  value,
  onChange,
  step = '1',
  hint,
}) => (
  <div className="rounded-xl border border-slate-200 bg-white p-3">
    <label className="block text-sm font-bold text-slate-800 mb-1.5">{label}</label>
    <input
      type="number"
      min="0"
      step={step}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-lg border-2 border-slate-300 bg-slate-50/40 px-3.5 py-2 font-mono text-lg font-extrabold tabular-nums text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
    />
    {hint && (
      <span className="mt-1.5 block font-mono text-xs font-medium tabular-nums text-slate-600">
        {hint}
      </span>
    )}
  </div>
);
