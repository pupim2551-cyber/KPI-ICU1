import React, { useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import {
  DIMENSIONS,
  FISCAL_MONTHS,
  calculateKPIs,
} from '../data/kpiCatalog';
import {
  FiscalYear,
  IncidentLogEntry,
  KPIDefinition,
  MonthlyUnitRecord,
  QualityInnovationEntry,
} from '../types/kpi';
import { StatusText } from './StatusText';

interface MonthlySummaryPrintViewProps {
  fiscalYear: FiscalYear;
  records: MonthlyUnitRecord[];
  incidents: IncidentLogEntry[];
  qualityLogs: QualityInnovationEntry[];
  kpiDefinitions: KPIDefinition[];
}

export const MonthlySummaryPrintView: React.FC<MonthlySummaryPrintViewProps> = ({
  fiscalYear,
  records,
  incidents,
  qualityLogs,
  kpiDefinitions,
}) => {
  const [reportMode, setReportMode] = useState<'annual_matrix' | 'single_month'>('annual_matrix');
  const [selectedMonth, setSelectedMonth] = useState<number>(1);

  const annualCalc = useMemo(
    () => calculateKPIs(records, 1, 12, kpiDefinitions),
    [records, kpiDefinitions]
  );

  const singleMonthCalc = useMemo(
    () => calculateKPIs(records, selectedMonth, selectedMonth, kpiDefinitions),
    [records, selectedMonth, kpiDefinitions]
  );

  const selectedMonthMeta = FISCAL_MONTHS.find((m) => m.index === selectedMonth)!;
  const selectedMonthRecord = records.find((r) => r.monthIndex === selectedMonth);

  const perMonthMetrics = useMemo(() => {
    return FISCAL_MONTHS.map((m) => {
      const res = calculateKPIs(records, m.index, m.index, kpiDefinitions);
      return {
        month: m,
        rec: records.find((r) => r.monthIndex === m.index),
        ...res,
      };
    });
  }, [records, kpiDefinitions]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Control Toolbar (Hidden on Print) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-teal-300 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 rounded-lg bg-slate-100 p-1 border border-slate-200">
            <button
              type="button"
              onClick={() => setReportMode('annual_matrix')}
              className={`rounded-md px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                reportMode === 'annual_matrix'
                  ? 'bg-teal-600 text-white font-semibold'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              ตารางสรุป 12 เดือน (ทั้งปีงบฯ {fiscalYear})
            </button>
            <button
              type="button"
              onClick={() => setReportMode('single_month')}
              className={`rounded-md px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                reportMode === 'single_month'
                  ? 'bg-teal-600 text-white font-semibold'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              ใบสรุปรายงานประจำเดือน (1 เดือน)
            </button>
          </div>

          {reportMode === 'single_month' && (
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="rounded-lg border-2 border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 focus:border-teal-600 focus:outline-none"
            >
              {FISCAL_MONTHS.map((m) => (
                <option key={m.index} value={m.index}>
                  เดือนที่ {m.index}: {m.labelTh}
                </option>
              ))}
            </select>
          )}
        </div>

        <button
          type="button"
          onClick={handlePrint}
          className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 transition-colors whitespace-nowrap shrink-0"
        >
          <Printer className="h-4 w-4" />
          <span>พิมพ์รายงาน / บันทึก PDF</span>
        </button>
      </div>

      {/* Printable Report Sheet (Signature Block Removed per User Request) */}
      <div className="print-card rounded-2xl border-2 border-sky-300 bg-white p-6 space-y-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-sky-100 pb-4">
          <div>
            <p className="text-xs font-bold text-teal-700">
              รายงานสรุปสถิติตัวชี้วัดคุณภาพบริการ (KPI) · หน่วยงานหอผู้ป่วยหนัก 1 (ICU 1)
            </p>
            <h2 className="mt-1 text-2xl font-extrabold text-slate-900">
              {reportMode === 'annual_matrix'
                ? `สรุปผลตัวชี้วัดรายเดือน ประจำปีงบประมาณ ${fiscalYear} (ต.ค. – ก.ย.)`
                : `ใบสรุปผลการดำเนินงานตัวชี้วัด ประจำเดือน${selectedMonthMeta.labelTh} (${selectedMonthRecord?.calendarMonthYear || ''}) · ปีงบฯ ${fiscalYear}`}
            </h2>
          </div>
          <div className="text-right text-xs sm:text-sm text-slate-600 font-mono tabular-nums">
            <div>วันที่พิมพ์: {new Date().toLocaleDateString('th-TH')}</div>
            <div>
              วันนอนรวม:{' '}
              {(reportMode === 'annual_matrix'
                ? annualCalc.totals.patientDays
                : singleMonthCalc.totals.patientDays
              ).toLocaleString()}{' '}
              วัน
            </div>
          </div>
        </div>

        {reportMode === 'annual_matrix' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b-2 border-slate-200 bg-teal-50/80 text-slate-800 font-bold">
                  <th className="py-2.5 px-2.5 min-w-[230px]">ตัวชี้วัด (KPI)</th>
                  <th className="py-2.5 px-2 text-center whitespace-nowrap">เกณฑ์</th>
                  {perMonthMetrics.map((pm) => (
                    <th key={pm.month.index} className="py-2.5 px-1.5 text-right whitespace-nowrap">
                      {pm.rec?.calendarMonthYear || pm.month.shortTh}
                    </th>
                  ))}
                  <th className="py-2.5 px-2.5 text-right bg-sky-100/70 whitespace-nowrap">
                    รวม / เฉลี่ยปี
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                <tr className="bg-slate-50/70">
                  <td className="py-2 px-2.5 font-sans font-semibold text-slate-900">
                    วันนอนรวม (Patient-days)
                  </td>
                  <td className="py-2 px-2 text-center text-slate-400">-</td>
                  {perMonthMetrics.map((pm) => (
                    <td key={pm.month.index} className="py-2 px-1.5 text-right text-slate-700">
                      {pm.totals.patientDays > 0 ? pm.totals.patientDays.toLocaleString() : '-'}
                    </td>
                  ))}
                  <td className="py-2 px-2.5 text-right font-bold bg-sky-50 text-slate-900">
                    {annualCalc.totals.patientDays.toLocaleString()}
                  </td>
                </tr>
                <tr className="bg-slate-50/70">
                  <td className="py-2 px-2.5 font-sans font-semibold text-slate-900">
                    วันใช้เครื่องช่วยหายใจ (Vent-days)
                  </td>
                  <td className="py-2 px-2 text-center text-slate-400">-</td>
                  {perMonthMetrics.map((pm) => (
                    <td key={pm.month.index} className="py-2 px-1.5 text-right text-slate-700">
                      {pm.totals.ventilatorDays > 0 ? pm.totals.ventilatorDays.toLocaleString() : '-'}
                    </td>
                  ))}
                  <td className="py-2 px-2.5 text-right font-bold bg-sky-50 text-slate-900">
                    {annualCalc.totals.ventilatorDays.toLocaleString()}
                  </td>
                </tr>

                {kpiDefinitions.map((def) => {
                  const annualM = annualCalc.metrics.find((m) => m.definition.id === def.id)!;

                  if (def.id === 2 && annualM.subMetrics) {
                    return (
                      <React.Fragment key={def.id}>
                        <tr className="bg-sky-50/70">
                          <td className="py-2 px-2.5 font-sans text-slate-900 font-bold" colSpan={15}>
                            <span className="font-mono text-sky-800 mr-1.5">{def.code}</span>
                            {def.nameTh} (ต่อ 1,000 วันนอน)
                          </td>
                        </tr>
                        {annualM.subMetrics.map((sub, subIdx) => (
                          <tr key={sub.code} className="hover:bg-slate-50">
                            <td className="py-2 pl-6 pr-2.5 font-sans text-slate-800">
                              <span className="font-mono font-bold text-sky-700 mr-1.5">
                                {sub.code}
                              </span>
                              <span>{sub.labelTh}</span>
                            </td>
                            <td className="py-2 px-2 text-center text-[11px] text-slate-600 whitespace-nowrap">
                              {def.targetDisplay}
                            </td>
                            {perMonthMetrics.map((pm) => {
                              const pmKpi2 = pm.metrics.find((m) => m.definition.id === 2);
                              const cellSub = pmKpi2?.subMetrics?.[subIdx];
                              const cellColor =
                                cellSub?.status === 'alert'
                                  ? 'text-rose-700 font-bold bg-rose-50/70'
                                  : cellSub?.status === 'watch'
                                  ? 'text-amber-700 font-semibold bg-amber-50/60'
                                  : 'text-slate-800';
                              return (
                                <td
                                  key={pm.month.index}
                                  className={`py-2 px-1.5 text-right whitespace-nowrap ${cellColor}`}
                                >
                                  {!cellSub || cellSub.status === 'pending'
                                    ? '-'
                                    : cellSub.displayValue}
                                </td>
                              );
                            })}
                            <td className="py-2 px-2.5 text-right font-bold bg-sky-50 text-slate-900 whitespace-nowrap">
                              {sub.status === 'pending' ? '-' : sub.displayValue}
                            </td>
                          </tr>
                        ))}
                      </React.Fragment>
                    );
                  }

                  return (
                    <tr key={def.id} className="hover:bg-slate-50">
                      <td className="py-2 px-2.5 font-sans text-slate-900">
                        <span className="font-mono font-bold text-teal-700 mr-1.5">
                          {def.code}
                        </span>
                        <span className="font-medium">{def.nameTh}</span>
                      </td>
                      <td className="py-2 px-2 text-center text-[11px] text-slate-600 whitespace-nowrap">
                        {def.targetDisplay}
                      </td>
                      {perMonthMetrics.map((pm) => {
                        const cellMetric = pm.metrics.find(
                          (m) => m.definition.id === def.id
                        )!;
                        const cellColor =
                          cellMetric.status === 'alert'
                            ? 'text-rose-700 font-bold bg-rose-50/70'
                            : cellMetric.status === 'watch'
                            ? 'text-amber-700 font-semibold bg-amber-50/60'
                            : 'text-slate-800';
                        return (
                          <td
                            key={pm.month.index}
                            className={`py-2 px-1.5 text-right whitespace-nowrap ${cellColor}`}
                          >
                            {cellMetric.status === 'pending'
                              ? '-'
                              : cellMetric.displayValue}
                          </td>
                        );
                      })}
                      <td className="py-2 px-2.5 text-right font-bold bg-sky-50 text-slate-900 whitespace-nowrap">
                        {annualM.status === 'pending' ? '-' : annualM.displayValue}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 rounded-lg border border-slate-200 bg-teal-50/50 p-4 font-mono tabular-nums">
              <div>
                <div className="font-sans text-xs text-slate-600">วันนอนรวม (Patient-days)</div>
                <div className="text-xl font-bold text-slate-900">
                  {singleMonthCalc.totals.patientDays.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="font-sans text-xs text-slate-600">วันใช้เครื่องช่วยหายใจ</div>
                <div className="text-xl font-bold text-slate-900">
                  {singleMonthCalc.totals.ventilatorDays.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="font-sans text-xs text-slate-600">วันคาสายสวนปัสสาวะ</div>
                <div className="text-xl font-bold text-slate-900">
                  {singleMonthCalc.totals.foleyDays.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="font-sans text-xs text-slate-600">ผู้ป่วยรับไว้</div>
                <div className="text-xl font-bold text-slate-900">
                  {singleMonthCalc.totals.admittedPatients.toLocaleString()} ราย
                </div>
              </div>
            </div>

            {DIMENSIONS.map((dim) => {
              const dimRows = singleMonthCalc.metrics.filter(
                (m) => m.definition.dimension === dim.id
              );
              return (
                <div key={dim.id} className="space-y-2">
                  <h3 className="text-base font-bold text-slate-900 border-b border-slate-200 pb-1">
                    มิติที่ {dim.id}: {dim.titleTh}
                  </h3>
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700">
                        <th className="py-2 px-3">รหัส</th>
                        <th className="py-2 px-3">ตัวชี้วัด</th>
                        <th className="py-2 px-3 text-right">ผลลัพธ์เดือนนี้</th>
                        <th className="py-2 px-3">รายละเอียด</th>
                        <th className="py-2 px-3">เกณฑ์เป้าหมาย</th>
                        <th className="py-2 px-3 text-right">ประเมินผล</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {dimRows.map(({ definition, displayValue, secondaryDetail, status, subMetrics }) => {
                        if (definition.id === 2 && subMetrics) {
                          return (
                            <React.Fragment key={definition.id}>
                              <tr className="bg-sky-50/70">
                                <td className="py-2 px-3 font-mono text-xs font-semibold text-sky-800">
                                  {definition.code}
                                </td>
                                <td className="py-2 px-3 font-semibold text-slate-900" colSpan={5}>
                                  {definition.nameTh} (แยกย่อยตามลำดับ)
                                </td>
                              </tr>
                              {subMetrics.map((sub) => (
                                <tr key={sub.code}>
                                  <td className="py-2 pl-6 pr-3 font-mono text-xs font-semibold text-sky-700">
                                    {sub.code}
                                  </td>
                                  <td className="py-2 px-3 font-medium text-slate-800">
                                    {sub.labelTh}
                                  </td>
                                  <td className="py-2 px-3 text-right font-mono font-bold tabular-nums text-slate-900">
                                    {sub.displayValue} /1,000 PD
                                  </td>
                                  <td className="py-2 px-3 font-mono text-xs text-slate-600 tabular-nums">
                                    {sub.secondaryDetail}
                                  </td>
                                  <td className="py-2 px-3 font-mono text-xs text-slate-600">
                                    {definition.targetDisplay}
                                  </td>
                                  <td className="py-2 px-3 text-right">
                                    <StatusText status={sub.status} compact />
                                  </td>
                                </tr>
                              ))}
                            </React.Fragment>
                          );
                        }

                        return (
                          <tr key={definition.id}>
                            <td className="py-2.5 px-3 font-mono text-xs font-semibold text-teal-700">
                              {definition.code}
                            </td>
                            <td className="py-2.5 px-3 font-medium text-slate-900">
                              {definition.nameTh}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums text-slate-900">
                              {displayValue}
                            </td>
                            <td className="py-2.5 px-3 font-mono text-xs text-slate-600 tabular-nums">
                              {secondaryDetail}
                            </td>
                            <td className="py-2.5 px-3 font-mono text-xs text-slate-600">
                              {definition.targetDisplay}
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <StatusText status={status} compact />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              );
            })}
          </div>
        )}

        {/* Incidents & Quality Notes Footer for Printable Document */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 border-t border-slate-200 pt-4 text-xs text-slate-700">
          <div>
            <div className="font-semibold text-slate-900 mb-1">
              สรุปอุบัติการณ์และข้อร้องเรียนที่บันทึกในปีงบฯ {fiscalYear} ({incidents.length} รายการ)
            </div>
            {incidents.length === 0 ? (
              <p className="text-slate-500">- ไม่มีรายการบันทึกอุบัติการณ์ -</p>
            ) : (
              <ul className="space-y-1 list-disc pl-4">
                {incidents.slice(0, 5).map((inc) => (
                  <li key={inc.id}>
                    [{inc.date}] KPI-{inc.kpiNumber}: {inc.kpiSubType}
                    {inc.staffName ? ` (${inc.staffName})` : ''} — {inc.status}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <div className="font-semibold text-slate-900 mb-1">
              งานพัฒนาคุณภาพ อบรมเฉพาะทาง และนวัตกรรม ({qualityLogs.length} รายการ)
            </div>
            {qualityLogs.length === 0 ? (
              <p className="text-slate-500">- ไม่มีรายการบันทึกคุณภาพ/นวัตกรรม -</p>
            ) : (
              <ul className="space-y-1 list-disc pl-4">
                {qualityLogs.slice(0, 5).map((q) => (
                  <li key={q.id}>
                    KPI-{q.kpiNumber}: {q.title} ({q.metricValue})
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
