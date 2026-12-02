import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  PlusCircle,
  Printer,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { DIMENSIONS, PATIENT_GROUP_LABELS, calculateKPIs } from '../data/kpiCatalog';
import {
  DimensionId,
  FiscalYear,
  IncidentLogEntry,
  KPIDefinition,
  KPIStatus,
  MonthlyUnitRecord,
  QualityInnovationEntry,
} from '../types/kpi';
import {
  ExtubationAndAdverseChart,
  InfectionTrendChart,
  SatisfactionAuditChart,
} from './Charts';
import { StatusText } from './StatusText';

interface OverviewDashboardProps {
  fiscalYear: FiscalYear;
  records: MonthlyUnitRecord[];
  incidents: IncidentLogEntry[];
  qualityLogs: QualityInnovationEntry[];
  kpiDefinitions: KPIDefinition[];
  monthStart: number;
  monthEnd: number;
  onGoToEntry: () => void;
  onGoToTargets: () => void;
  onGoToPrintSummary: () => void;
  onGoToWorkspace: () => void;
  onDownloadExcel: () => void;
}

const PASTEL_DIM_STYLES: Record<
  DimensionId,
  { card: string; active: string; badge: string; countText: string }
> = {
  1: {
    card: 'bg-gradient-to-br from-teal-50 to-emerald-100/70 border-2 border-teal-300 hover:border-teal-500',
    active: 'bg-gradient-to-br from-teal-100 to-emerald-100 border-2 border-teal-600 shadow-sm',
    badge: 'text-teal-900',
    countText: 'text-teal-800',
  },
  2: {
    card: 'bg-gradient-to-br from-sky-50 to-blue-100/70 border-2 border-sky-300 hover:border-sky-500',
    active: 'bg-gradient-to-br from-sky-100 to-blue-100 border-2 border-sky-600 shadow-sm',
    badge: 'text-sky-900',
    countText: 'text-sky-800',
  },
  3: {
    card: 'bg-gradient-to-br from-violet-50 to-purple-100/70 border-2 border-violet-300 hover:border-violet-500',
    active: 'bg-gradient-to-br from-violet-100 to-purple-100 border-2 border-violet-600 shadow-sm',
    badge: 'text-violet-900',
    countText: 'text-violet-800',
  },
  4: {
    card: 'bg-gradient-to-br from-pink-50 to-rose-100/70 border-2 border-rose-300 hover:border-rose-500',
    active: 'bg-gradient-to-br from-pink-100 to-rose-100 border-2 border-rose-600 shadow-sm',
    badge: 'text-rose-900',
    countText: 'text-rose-800',
  },
};

interface WatchItem {
  code: string;
  nameTh: string;
  displayValue: string;
  targetDisplay: string;
  detail: string;
  status: Extract<KPIStatus, 'alert' | 'watch'>;
  dimension: DimensionId;
}

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({
  fiscalYear,
  records,
  incidents,
  qualityLogs,
  kpiDefinitions,
  monthStart,
  monthEnd,
  onGoToEntry,
  onGoToTargets,
  onGoToPrintSummary,
  onGoToWorkspace,
  onDownloadExcel,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [dimFilter, setDimFilter] = useState<'all' | 'attention' | DimensionId>('all');

  const { metrics, totals } = useMemo(
    () => calculateKPIs(records, monthStart, monthEnd, kpiDefinitions),
    [records, monthStart, monthEnd, kpiDefinitions]
  );

  const hasAnyRecordedData = useMemo(() => {
    if (incidents.length > 0 || qualityLogs.length > 0) return true;
    return records.some((r) => {
      const hasCustom = Object.values(r.customValues ?? {}).some((v) => Number(v) > 0);
      return (
        hasCustom ||
        r.patientDays > 0 ||
        r.ventilatorDays > 0 ||
        r.foleyDays > 0 ||
        r.admittedPatients > 0 ||
        r.niCount > 0 ||
        r.vapCount > 0 ||
        r.cautiCount > 0 ||
        r.lriPneumoniaCount > 0 ||
        r.staffInfectionCount > 0 ||
        r.extubationNoReintubation > 0 ||
        r.extubationReintubation > 0 ||
        r.pressureInjuryStage2to4 > 0 ||
        r.medErrorCount > 0 ||
        r.satisfactionPercent > 0 ||
        r.auditChartPercent > 0 ||
        r.trainedCriticalCareNurses > 0 ||
        r.innovationProjectCount > 0
      );
    });
  }, [records, incidents.length, qualityLogs.length]);

  const attentionItems = useMemo<WatchItem[]>(() => {
    const list: WatchItem[] = [];
    for (const m of metrics) {
      if (m.definition.id === 2 && m.subMetrics) {
        for (const sub of m.subMetrics) {
          if (sub.status === 'alert' || sub.status === 'watch') {
            list.push({
              code: sub.code,
              nameTh: sub.labelTh,
              displayValue: `${sub.displayValue} /1,000 PD`,
              targetDisplay: m.definition.targetDisplay,
              detail: sub.secondaryDetail,
              status: sub.status,
              dimension: m.definition.dimension,
            });
          }
        }
        continue;
      }
      if (m.status === 'alert' || m.status === 'watch') {
        list.push({
          code: m.definition.code,
          nameTh: m.definition.nameTh,
          displayValue: m.definition.isRatePer1000Days
            ? `${m.displayValue} /1,000 PD`
            : m.displayValue,
          targetDisplay: m.definition.targetDisplay,
          detail: m.secondaryDetail || '',
          status: m.status,
          dimension: m.definition.dimension,
        });
      }
    }
    return list.sort((a, b) => (a.status === 'alert' && b.status !== 'alert' ? -1 : 1));
  }, [metrics]);

  const dimensionSummaries = useMemo(() => {
    return DIMENSIONS.map((dim) => {
      const dimMetrics = metrics.filter((m) => m.definition.dimension === dim.id);
      const passCount = dimMetrics.filter((m) => m.status === 'pass').length;
      const alertCount = dimMetrics.filter((m) => m.status === 'alert').length;
      const watchCount = dimMetrics.filter((m) => m.status === 'watch').length;
      const pendingCount = dimMetrics.filter((m) => m.status === 'pending').length;
      return { dim, total: dimMetrics.length, passCount, watchCount, alertCount, pendingCount };
    });
  }, [metrics]);

  const filteredMetrics = useMemo(() => {
    return metrics.filter((m) => {
      if (dimFilter === 'attention') {
        const hasSubAttention =
          m.subMetrics?.some((s) => s.status === 'alert' || s.status === 'watch') ?? false;
        if (m.status !== 'alert' && m.status !== 'watch' && !hasSubAttention) return false;
      } else if (dimFilter !== 'all' && m.definition.dimension !== dimFilter) {
        return false;
      }
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        m.definition.nameTh.toLowerCase().includes(q) ||
        m.definition.nameEn.toLowerCase().includes(q) ||
        m.definition.code.toLowerCase().includes(q) ||
        (m.subMetrics?.some((sub) => sub.labelTh.toLowerCase().includes(q)) ?? false)
      );
    });
  }, [metrics, dimFilter, searchQuery]);

  const niMetric = metrics.find((m) => m.definition.id === 1)!;
  const subHaiMetric = metrics.find((m) => m.definition.id === 2)!;
  const extMetric = metrics.find((m) => m.definition.id === 3)!;
  const piMetric = metrics.find((m) => m.definition.id === 4)!;
  const satMetric = metrics.find((m) => m.definition.id === 13)!;

  const alertTotalCount = attentionItems.filter((i) => i.status === 'alert').length;
  const watchTotalCount = attentionItems.filter((i) => i.status === 'watch').length;

  return (
    <div className="space-y-6">
      {/* Blank-Start Ready Banner OR Below-Target Watchlist Spotlight */}
      {!hasAnyRecordedData ? (
        <section className="rounded-2xl border-2 border-sky-300 bg-gradient-to-r from-sky-50 via-teal-50 to-violet-50 p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold tracking-wide text-sky-800">
                ระบบพร้อมใช้งานจริง · ข้อมูลเริ่มต้นว่างเปล่า (ปีงบประมาณ {fiscalYear})
              </p>
              <h2 className="mt-1 text-2xl font-extrabold text-slate-900">
                เริ่มต้นบันทึกข้อมูลตัวชี้วัดหอผู้ป่วยหนัก 1 (ICU 1)
              </h2>
              <p className="mt-1 text-sm text-slate-700">
                กดปุ่ม &ldquo;ลงบันทึกข้อมูลเดือนแรก&rdquo; เพื่อกรอกสถิติประจำเดือน ระบบจะคำนวณอัตราและแจ้งเตือน KPI ที่ต่ำกว่าเกณฑ์ให้อัตโนมัติทันที
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onGoToEntry}
                className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-700 transition-colors whitespace-nowrap"
              >
                <PlusCircle className="h-4 w-4" />
                <span>ลงบันทึกข้อมูลเดือนแรก</span>
              </button>
              <button
                type="button"
                onClick={onGoToTargets}
                className="inline-flex items-center gap-2 rounded-lg border-2 border-violet-300 bg-white px-4 py-2 text-sm font-bold text-violet-900 hover:bg-violet-50 transition-colors whitespace-nowrap"
              >
                <SlidersHorizontal className="h-4 w-4" />
                <span>เพิ่มหัวข้อ / แก้เกณฑ์ KPI</span>
              </button>
              <button
                type="button"
                onClick={onGoToWorkspace}
                className="inline-flex items-center gap-2 rounded-lg border-2 border-sky-300 bg-white px-4 py-2 text-sm font-bold text-sky-900 hover:bg-sky-50 transition-colors whitespace-nowrap"
              >
                <FileSpreadsheet className="h-4 w-4" />
                <span>ดึงข้อมูล Google Sheets / Excel</span>
              </button>
            </div>
          </div>
        </section>
      ) : attentionItems.length > 0 ? (
        <section className="rounded-2xl border-2 border-rose-300 bg-gradient-to-r from-rose-50 via-amber-50/75 to-white p-6 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-rose-200 pb-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-rose-300 bg-rose-100 text-rose-700">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-rose-700">
                  ระบบแจ้งเตือนและเฝ้าระวังตัวชี้วัด (KPI Early Warning)
                </p>
                <h2 className="text-xl font-extrabold text-slate-900">
                  พบตัวชี้วัดที่ต้องปรับปรุง / เฝ้าระวัง {attentionItems.length} รายการ
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  ต่ำ/เกินเกณฑ์ {alertTotalCount} รายการ · ใกล้เกณฑ์เฝ้าระวัง {watchTotalCount} รายการ
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDimFilter('attention')}
              className="rounded-lg border-2 border-rose-300 bg-white px-4 py-2 text-sm font-bold text-rose-800 hover:bg-rose-50 transition-colors whitespace-nowrap shrink-0"
            >
              กรองดูในตารางหลัก ({attentionItems.length})
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {attentionItems.map((item) => {
              const isAlert = item.status === 'alert';
              return (
                <div
                  key={item.code}
                  className={`rounded-xl border-2 p-4 bg-white ${
                    isAlert ? 'border-rose-300' : 'border-amber-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-mono text-sm font-extrabold ${
                        isAlert ? 'text-rose-700' : 'text-amber-700'
                      }`}
                    >
                      {item.code}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-bold ${
                        isAlert ? 'text-rose-700' : 'text-amber-700'
                      }`}
                    >
                      {isAlert ? (
                        <AlertTriangle className="h-3.5 w-3.5" />
                      ) : (
                        <Clock className="h-3.5 w-3.5" />
                      )}
                      <span>{isAlert ? 'ต่ำ/เกินเกณฑ์' : 'เฝ้าระวัง'}</span>
                    </span>
                  </div>
                  <div className="mt-1 text-sm font-bold text-slate-900 leading-snug">
                    {item.nameTh}
                  </div>
                  <div className="mt-3 flex items-baseline justify-between gap-2 border-t border-slate-100 pt-2">
                    <div>
                      <span className="text-[11px] text-slate-500 block">ผลลัพธ์จริง</span>
                      <span
                        className={`font-mono text-2xl font-extrabold tabular-nums ${
                          isAlert ? 'text-rose-700' : 'text-amber-700'
                        }`}
                      >
                        {item.displayValue}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[11px] text-slate-500 block">เกณฑ์เป้าหมาย</span>
                      <span className="font-mono text-xs font-bold text-slate-700 tabular-nums">
                        {item.targetDisplay}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        <section className="rounded-2xl border-2 border-emerald-300 bg-gradient-to-r from-emerald-50 via-teal-50 to-white px-6 py-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-emerald-300 bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-extrabold text-slate-900">
                ตัวชี้วัดที่บันทึกแล้วผ่านเกณฑ์เป้าหมายทั้งหมด
              </div>
              <div className="text-xs text-slate-600">
                ไม่พบตัวชี้วัดที่ต่ำกว่าเกณฑ์หรืออยู่ในระดับเฝ้าระวังในช่วงเวลาที่เลือก
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Executive Presentation Header & Workload Denominators Strip */}
      <section className="rounded-2xl border-2 border-teal-300 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-teal-100 pb-5">
          <div>
            <p className="text-xs font-bold text-teal-700">
              หอผู้ป่วยหนัก 1 (ICU 1) · ภาพรวมเสนอผลงาน · ปีงบประมาณ {fiscalYear}
            </p>
            <h2 className="mt-1 text-2xl font-extrabold text-slate-900">
              สรุปผลตัวชี้วัดคุณภาพและความปลอดภัยทางคลินิก ({metrics.length} KPIs)
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-right">
            <div className="rounded-xl border-2 border-teal-200 bg-teal-50/70 px-4 py-2.5">
              <div className="text-xs font-semibold text-teal-800">วันนอนรวม (PD)</div>
              <div className="font-mono text-2xl font-extrabold tabular-nums text-slate-900">
                {totals.patientDays.toLocaleString()}
              </div>
            </div>
            <div className="rounded-xl border-2 border-sky-200 bg-sky-50/70 px-4 py-2.5">
              <div className="text-xs font-semibold text-sky-800">วันเครื่องช่วยหายใจ</div>
              <div className="font-mono text-2xl font-extrabold tabular-nums text-slate-900">
                {totals.ventilatorDays.toLocaleString()}
              </div>
            </div>
            <div className="rounded-xl border-2 border-violet-200 bg-violet-50/70 px-4 py-2.5">
              <div className="text-xs font-semibold text-violet-800">วันคาสายสวน</div>
              <div className="font-mono text-2xl font-extrabold tabular-nums text-slate-900">
                {totals.foleyDays.toLocaleString()}
              </div>
            </div>
            <div className="rounded-xl border-2 border-rose-200 bg-rose-50/70 px-4 py-2.5">
              <div className="text-xs font-semibold text-rose-800">ผู้ป่วยรับไว้</div>
              <div className="font-mono text-2xl font-extrabold tabular-nums text-slate-900">
                {totals.admittedPatients.toLocaleString()} <span className="text-xs font-semibold text-slate-600">ราย</span>
              </div>
            </div>
          </div>
        </div>

        {/* 4-Dimension Interactive Colorful Pastel Frame Cards */}
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {dimensionSummaries.map(
            ({ dim, total, passCount, watchCount, alertCount, pendingCount }) => {
              const isSelected = dimFilter === dim.id;
              const style = PASTEL_DIM_STYLES[dim.id];
              return (
                <button
                  key={dim.id}
                  type="button"
                  onClick={() => setDimFilter(isSelected ? 'all' : dim.id)}
                  className={`group flex flex-col justify-between rounded-xl p-4 text-left transition-all ${
                    isSelected ? style.active : style.card
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className={`font-mono text-sm font-extrabold ${style.badge}`}>
                      มิติที่ {dim.id} ({dim.code})
                    </span>
                    <span className="text-xs font-semibold text-slate-600">
                      {isSelected ? 'แสดงทั้งหมด' : 'คลิกเพื่อกรอง'}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-base font-extrabold text-slate-900 leading-snug">
                    {dim.titleTh}
                  </h3>
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums">
                    <span className="text-emerald-800 font-bold">
                      ผ่าน {passCount}/{total}
                    </span>
                    {watchCount > 0 && (
                      <>
                        <span aria-hidden="true" className="text-slate-400">·</span>
                        <span className="text-amber-800 font-bold">
                          เฝ้าระวัง {watchCount}
                        </span>
                      </>
                    )}
                    {alertCount > 0 && (
                      <>
                        <span aria-hidden="true" className="text-slate-400">·</span>
                        <span className="text-rose-800 font-bold">
                          ต่ำ/เกินเกณฑ์ {alertCount}
                        </span>
                      </>
                    )}
                    {pendingCount > 0 && (
                      <>
                        <span aria-hidden="true" className="text-slate-400">·</span>
                        <span className={style.countText}>
                          รอข้อมูล {pendingCount}
                        </span>
                      </>
                    )}
                  </div>
                </button>
              );
            }
          )}
        </div>
      </section>

      {/* Top 4 Critical Clinical KPI Callout Row with Colorful Frames & Big/Small Typography */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div
          className={`rounded-2xl border-2 bg-white p-5 flex flex-col justify-between shadow-xs ${
            niMetric.status === 'alert'
              ? 'border-rose-400 bg-rose-50/40'
              : niMetric.status === 'watch'
              ? 'border-amber-400 bg-amber-50/40'
              : 'border-teal-300'
          }`}
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-extrabold text-teal-900">KPI-01 · อัตราติดเชื้อ NI</span>
              <StatusText status={niMetric.status} compact />
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-mono text-4xl font-extrabold tabular-nums text-slate-900">
                {niMetric.displayValue}
              </span>
              <span className="text-xs font-semibold text-slate-600">ต่อ 1,000 วันนอน</span>
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600 font-mono tabular-nums">
            <span>{niMetric.secondaryDetail}</span>
            <span className="font-bold text-slate-700">{niMetric.definition.targetDisplay}</span>
          </div>
        </div>

        {/* KPI-02: Stacked Vertical Sub-Units (1. VAP -> 2. CAUTI -> 3. LRI) */}
        <div
          className={`rounded-2xl border-2 bg-white p-5 shadow-xs ${
            subHaiMetric.status === 'alert'
              ? 'border-rose-400 bg-rose-50/30'
              : subHaiMetric.status === 'watch'
              ? 'border-amber-400 bg-amber-50/30'
              : 'border-sky-300'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-sm font-extrabold text-sky-900">
              KPI-02 · ติดเชื้อ 3 หน่วยย่อย
            </span>
            <StatusText status={subHaiMetric.status} compact />
          </div>
          <div className="space-y-2">
            {(subHaiMetric.subMetrics || []).map((sub) => (
              <div
                key={sub.code}
                className={`flex items-center justify-between gap-2 rounded-xl border-2 px-3 py-2 ${
                  sub.status === 'alert'
                    ? 'border-rose-300 bg-rose-50/80'
                    : sub.status === 'watch'
                    ? 'border-amber-300 bg-amber-50/80'
                    : 'border-sky-200 bg-sky-50/70'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-slate-900 truncate">
                    {sub.shortLabel}
                  </div>
                  <div className="font-mono text-[11px] text-slate-600 tabular-nums">
                    {sub.count} ครั้ง
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-mono text-lg font-extrabold tabular-nums text-slate-900">
                    {sub.displayValue}
                  </span>
                  <span className="ml-1 text-[11px] text-slate-600">/1,000 PD</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div
          className={`rounded-2xl border-2 bg-white p-5 flex flex-col justify-between shadow-xs ${
            extMetric.status === 'alert'
              ? 'border-rose-400 bg-rose-50/40'
              : extMetric.status === 'watch'
              ? 'border-amber-400 bg-amber-50/40'
              : 'border-violet-300'
          }`}
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-extrabold text-violet-900">KPI-03 · ดึงท่อช่วยหายใจ</span>
              <StatusText status={extMetric.status} compact />
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-mono text-4xl font-extrabold tabular-nums text-slate-900">
                {totals.extubationNoReintubation} / {totals.extubationReintubation}
              </span>
              <span className="text-xs font-semibold text-slate-600">ไม่ใส่ซ้ำ / ใส่ซ้ำ</span>
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 text-xs text-slate-600">
            เกณฑ์: <span className="font-semibold text-slate-800">{extMetric.definition.targetDisplay}</span>
          </div>
        </div>

        <div
          className={`rounded-2xl border-2 bg-white p-5 flex flex-col justify-between shadow-xs ${
            piMetric.status === 'alert'
              ? 'border-rose-400 bg-rose-50/40'
              : piMetric.status === 'watch'
              ? 'border-amber-400 bg-amber-50/40'
              : 'border-rose-300'
          }`}
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-extrabold text-rose-900">KPI-04 · แผลกดทับ 2–4</span>
              <StatusText status={piMetric.status} compact />
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-mono text-4xl font-extrabold tabular-nums text-slate-900">
                {piMetric.displayValue}
              </span>
              <span className="text-xs font-semibold text-slate-600">ต่อ 1,000 วันนอน</span>
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600 font-mono tabular-nums">
            <span>{piMetric.secondaryDetail}</span>
            <span className="font-bold text-slate-700">{piMetric.definition.targetDisplay}</span>
          </div>
        </div>
      </section>

      {/* Primary Charts Grid */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="rounded-2xl border-2 border-sky-200 bg-white p-6 xl:col-span-7 shadow-xs">
          <div className="mb-4 border-b border-sky-100 pb-3">
            <h3 className="text-lg font-extrabold text-slate-900">
              แนวโน้มอัตราการติดเชื้อในโรงพยาบาล (ต่อ 1,000 วันนอน)
            </h3>
            <p className="text-xs text-slate-600">
              เปรียบเทียบ NI รวม และหน่วยย่อย VAP, CAUTI, LRI/Pneumonia รายเดือน ปีงบประมาณ {fiscalYear}
            </p>
          </div>
          <InfectionTrendChart
            records={records}
            monthStart={1}
            monthEnd={12}
            niTarget={niMetric.definition.targetValue}
          />
        </div>

        <div className="rounded-2xl border-2 border-indigo-200 bg-white p-6 xl:col-span-5 shadow-xs">
          <div className="mb-4 border-b border-indigo-100 pb-3">
            <h3 className="text-lg font-extrabold text-slate-900">
              อุบัติการณ์ความปลอดภัยผู้ป่วยรายเดือน (ครั้ง)
            </h3>
            <p className="text-xs text-slate-600">
              ดึงท่อช่วยหายใจ แผลกดทับ Phlebitis/Extravasation และ Med Error
            </p>
          </div>
          <ExtubationAndAdverseChart
            records={records}
            monthStart={1}
            monthEnd={12}
          />
        </div>
      </section>

      {/* Satisfaction, Audit Chart & Staff Training Summary */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="rounded-2xl border-2 border-violet-200 bg-white p-6 xl:col-span-8 shadow-xs">
          <div className="mb-4 border-b border-violet-100 pb-3">
            <h3 className="text-lg font-extrabold text-slate-900">
              คุณภาพบริการและความสมบูรณ์ของเวชระเบียน (KPI-13 &amp; KPI-17)
            </h3>
            <p className="text-xs text-slate-600">
              ร้อยละความพึงพอใจของผู้รับบริการเทียบกับผลการตรวจ Audit Chart รายเดือน
            </p>
          </div>
          <SatisfactionAuditChart
            records={records}
            monthStart={1}
            monthEnd={12}
            targetPct={satMetric.definition.targetValue}
          />
        </div>

        <div className="rounded-2xl border-2 border-rose-300 bg-gradient-to-br from-pink-50/75 to-rose-50/80 p-6 xl:col-span-4 flex flex-col justify-between shadow-xs">
          <div>
            <h3 className="text-lg font-extrabold text-slate-900">
              พัฒนาบุคลากรและนวัตกรรม (มิติที่ 4)
            </h3>
            <p className="mt-1 text-xs text-slate-600">
              ความพร้อมอัตรากำลังเฉพาะทาง ICU และผลงาน CQI / นวัตกรรม
            </p>

            <div className="mt-5 space-y-5">
              <div className="rounded-xl border-2 border-rose-200 bg-white p-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-bold text-slate-800">
                    KPI-15 · พยาบาลอบรมวิกฤติ
                  </span>
                  <span className="font-mono text-xl font-extrabold tabular-nums text-rose-700">
                    {totals.trainedRNPercent.toFixed(1)}%
                  </span>
                </div>
                <div className="mt-2.5 h-3 w-full overflow-hidden rounded-full bg-rose-100 border border-rose-200">
                  <div
                    className="h-full bg-rose-500 transition-all"
                    style={{ width: `${Math.min(100, totals.trainedRNPercent)}%` }}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-slate-600 font-mono tabular-nums">
                  <span>{totals.trainedRNCount} จาก {totals.totalRNCount} คน</span>
                  <span>เป้าหมาย {metrics.find((m) => m.definition.id === 15)?.definition.targetDisplay}</span>
                </div>
              </div>

              <div className="rounded-xl border-2 border-rose-200 bg-white p-4 flex items-center justify-between">
                <div>
                  <div className="text-sm font-bold text-slate-800">
                    KPI-16 · นวัตกรรม / CQI
                  </div>
                  <div className="mt-0.5 text-xs text-slate-600">
                    เป้าหมาย {metrics.find((m) => m.definition.id === 16)?.definition.targetDisplay}
                  </div>
                </div>
                <div className="font-mono text-3xl font-extrabold tabular-nums text-slate-900">
                  {totals.innovationCount} <span className="text-xs font-semibold text-slate-600">เรื่อง</span>
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onGoToEntry}
            className="mt-5 w-full rounded-lg border-2 border-rose-300 bg-white px-4 py-2.5 text-sm font-bold text-rose-900 hover:bg-rose-50 transition-colors"
          >
            บันทึก / อัปเดตข้อมูล
          </button>
        </div>
      </section>

      {/* Complete Master KPI Table (Standard + Custom KPIs, KPI-02 Expanded Vertically into 3 Sub-Rows) */}
      <section className="rounded-2xl border-2 border-teal-300 bg-white overflow-hidden shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-teal-200 px-6 py-5 bg-gradient-to-r from-teal-50 via-sky-50 to-violet-50">
          <div>
            <h3 className="text-xl font-extrabold text-slate-900">
              ตารางสรุปตัวชี้วัดทั้งหมดสำหรับเสนอผลงาน ({metrics.length} หัวข้อ)
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              สังเกตง่ายด้วยแถบสีแจ้งเตือนเมื่อ KPI ต่ำกว่าเกณฑ์ หรือส่งออกไฟล์ Excel / พิมพ์รายงานได้ทันที
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onDownloadExcel}
              className="inline-flex items-center gap-1.5 rounded-lg border-2 border-emerald-400 bg-emerald-50 px-3.5 py-2 text-sm font-bold text-emerald-900 hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0"
            >
              <FileSpreadsheet className="h-4 w-4" />
              <span>เปิดข้อมูลดิบ Excel (.xlsx)</span>
            </button>
            <button
              type="button"
              onClick={onGoToTargets}
              className="inline-flex items-center gap-1.5 rounded-lg border-2 border-violet-300 bg-violet-50 px-3.5 py-2 text-sm font-bold text-violet-900 hover:bg-violet-100 transition-colors whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span>เพิ่มหัวข้อ / แก้เกณฑ์ KPI</span>
            </button>
            <button
              type="button"
              onClick={onGoToPrintSummary}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-sm font-bold text-white hover:bg-teal-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Printer className="h-4 w-4" />
              <span>สรุปรายเดือน &amp; พิมพ์</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-3 bg-slate-50/90">
          <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-white p-1 border border-slate-300">
            <button
              type="button"
              onClick={() => setDimFilter('all')}
              className={`rounded-md px-3 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                dimFilter === 'all'
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              ทั้ง 4 มิติ
            </button>
            {DIMENSIONS.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDimFilter(d.id)}
                className={`rounded-md px-3 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  dimFilter === d.id
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                มิติ {d.id}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setDimFilter('attention')}
              className={`rounded-md px-3 py-1.5 text-sm font-bold transition-colors whitespace-nowrap shrink-0 ${
                dimFilter === 'attention'
                  ? 'bg-rose-600 text-white'
                  : 'text-rose-700 hover:bg-rose-50'
              }`}
            >
              เฝ้าระวัง / ต่ำกว่าเกณฑ์ ({attentionItems.length})
            </button>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาตัวชี้วัด..."
              className="w-64 rounded-lg border-2 border-slate-300 bg-white py-1.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b-2 border-slate-200 bg-slate-100/80 text-xs sm:text-sm font-bold text-slate-800">
                <th className="py-3.5 pl-6 pr-3 whitespace-nowrap">รหัส</th>
                <th className="py-3.5 px-3 whitespace-nowrap">มิติ</th>
                <th className="py-3.5 px-3">ตัวชี้วัด (KPI)</th>
                <th className="py-3.5 px-3 text-right whitespace-nowrap">ผลลัพธ์</th>
                <th className="py-3.5 px-3">รายละเอียด / ตัวตั้งตัวหาร</th>
                <th className="py-3.5 px-3 whitespace-nowrap">เกณฑ์เป้าหมาย</th>
                <th className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">สถานะ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-base">
              {filteredMetrics.map(({ definition, displayValue, secondaryDetail, status, subMetrics }) => {
                if (definition.id === 2 && subMetrics && subMetrics.length > 0) {
                  return (
                    <React.Fragment key={definition.id}>
                      <tr className="bg-sky-50/90">
                        <td className="py-3.5 pl-6 pr-3 font-mono text-sm font-extrabold text-sky-800 whitespace-nowrap">
                          {definition.code}
                        </td>
                        <td className="py-3.5 px-3 text-xs font-semibold text-slate-600 whitespace-nowrap">
                          มิติที่ {definition.dimension}
                        </td>
                        <td className="py-3.5 px-3" colSpan={3}>
                          <div className="text-base font-extrabold text-slate-900">{definition.nameTh}</div>
                          <div className="text-xs text-slate-600">
                            แยกย่อย 3 หน่วยย่อยตามลำดับ (ต่อ 1,000 วันนอน และต่อวันใช้อุปกรณ์)
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-xs font-bold text-slate-700 whitespace-nowrap font-mono tabular-nums">
                          {definition.targetDisplay}
                        </td>
                        <td className="py-3.5 pl-3 pr-6 text-right">
                          <StatusText status={status} />
                        </td>
                      </tr>
                      {subMetrics.map((sub) => {
                        const rowBg =
                          sub.status === 'alert'
                            ? 'bg-rose-50/75 hover:bg-rose-100/60'
                            : sub.status === 'watch'
                            ? 'bg-amber-50/70 hover:bg-amber-100/50'
                            : 'bg-sky-50/30 hover:bg-sky-50/80';
                        return (
                          <tr key={sub.code} className={`${rowBg} transition-colors`}>
                            <td className="py-3 pl-9 pr-3 font-mono text-xs font-bold text-sky-800 whitespace-nowrap">
                              {sub.code}
                            </td>
                            <td className="py-3 px-3 text-xs text-slate-500 whitespace-nowrap">
                              หน่วยย่อย
                            </td>
                            <td className="py-3 px-3">
                              <div className="text-sm font-bold text-slate-900">{sub.labelTh}</div>
                            </td>
                            <td className="py-3 px-3 text-right font-mono text-xl font-extrabold tabular-nums text-slate-900 whitespace-nowrap">
                              {sub.displayValue}{' '}
                              <span className="text-xs font-medium text-slate-600">/1,000 PD</span>
                            </td>
                            <td className="py-3 px-3 text-xs sm:text-sm text-slate-700 font-mono tabular-nums">
                              {sub.secondaryDetail}
                            </td>
                            <td className="py-3 px-3 text-xs font-semibold text-slate-600 whitespace-nowrap font-mono tabular-nums">
                              {definition.targetDisplay}
                            </td>
                            <td className="py-3 pl-3 pr-6 text-right">
                              <StatusText status={sub.status} compact />
                            </td>
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  );
                }

                const rowTint =
                  status === 'alert'
                    ? 'bg-rose-50/75 hover:bg-rose-100/50'
                    : status === 'watch'
                    ? 'bg-amber-50/70 hover:bg-amber-100/50'
                    : 'hover:bg-slate-50';

                return (
                  <tr key={definition.id} className={`${rowTint} transition-colors`}>
                    <td className="py-4 pl-6 pr-3 font-mono text-sm font-extrabold text-teal-800 whitespace-nowrap">
                      {definition.code}
                    </td>
                    <td className="py-4 px-3 text-xs font-semibold text-slate-600 whitespace-nowrap">
                      มิติที่ {definition.dimension}
                    </td>
                    <td className="py-4 px-3">
                      <div className="text-base font-bold text-slate-900">
                        {definition.nameTh}
                        {definition.isCustom && (
                          <span className="ml-2 text-xs font-semibold text-violet-700">
                            · เพิ่มเติมในหน่วยงาน
                          </span>
                        )}
                      </div>
                      {definition.nameEn && (
                        <div className="text-xs text-slate-500">{definition.nameEn}</div>
                      )}
                    </td>
                    <td className="py-4 px-3 text-right font-mono text-xl font-extrabold tabular-nums text-slate-900 whitespace-nowrap">
                      {displayValue}{' '}
                      <span className="text-xs font-medium text-slate-600">
                        {definition.isRatePer1000Days ? '/1,000 PD' : ''}
                      </span>
                    </td>
                    <td className="py-4 px-3 text-xs sm:text-sm text-slate-700 font-mono tabular-nums">
                      {secondaryDetail}
                    </td>
                    <td className="py-4 px-3 text-xs sm:text-sm font-semibold text-slate-700 whitespace-nowrap font-mono tabular-nums">
                      {definition.targetDisplay}
                    </td>
                    <td className="py-4 pl-3 pr-6 text-right">
                      <StatusText status={status} />
                    </td>
                  </tr>
                );
              })}
              {filteredMetrics.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-base text-slate-500">
                    {dimFilter === 'attention'
                      ? 'ไม่พบตัวชี้วัดที่ต่ำกว่าเกณฑ์หรือต้องเฝ้าระวัง'
                      : 'ไม่พบตัวชี้วัดที่ตรงกับคำค้นหา'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Inline Incident & Quality Highlights (when logged) */}
      {(incidents.length > 0 || qualityLogs.length > 0) && (
        <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <div className="rounded-2xl border-2 border-sky-200 bg-white p-6 shadow-xs">
            <h3 className="text-base font-extrabold text-slate-900 mb-3">
              บันทึกอุบัติการณ์และข้อร้องเรียน ({incidents.length} รายการ)
            </h3>
            {incidents.length === 0 ? (
              <p className="text-sm text-slate-500">ไม่มีรายการบันทึกในปีงบประมาณนี้</p>
            ) : (
              <div className="space-y-2.5">
                {incidents.slice(0, 6).map((inc) => (
                  <div
                    key={inc.id}
                    className="rounded-xl border-2 border-sky-100 bg-sky-50/40 px-4 py-2.5 text-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">
                        KPI-{String(inc.kpiNumber).padStart(2, '0')} · {inc.kpiSubType}
                      </span>
                      <span className="font-mono text-xs text-slate-600">
                        {inc.date} · {PATIENT_GROUP_LABELS[inc.patientGroup]}
                      </span>
                    </div>
                    <p className="mt-1 text-xs sm:text-sm text-slate-700">
                      {inc.staffName ? `ผู้เกี่ยวข้อง: ${inc.staffName} · ` : ''}
                      {inc.description}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border-2 border-violet-200 bg-white p-6 shadow-xs">
            <h3 className="text-base font-extrabold text-slate-900 mb-3">
              บันทึกการอบรมเฉพาะทางและนวัตกรรมหน่วยงาน ({qualityLogs.length} รายการ)
            </h3>
            {qualityLogs.length === 0 ? (
              <p className="text-sm text-slate-500">ไม่มีรายการบันทึกในปีงบประมาณนี้</p>
            ) : (
              <div className="space-y-2.5">
                {qualityLogs.slice(0, 6).map((q) => (
                  <div
                    key={q.id}
                    className="rounded-xl border-2 border-violet-100 bg-violet-50/40 px-4 py-2.5 text-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">
                        KPI-{q.kpiNumber} · {q.title}
                      </span>
                      <span className="font-mono text-xs font-bold text-violet-800">
                        {q.metricValue} · {q.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs sm:text-sm text-slate-700">
                      ผู้รับผิดชอบ: {q.ownerOrStaffName}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
};
