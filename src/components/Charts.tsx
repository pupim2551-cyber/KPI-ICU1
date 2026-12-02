import React, { useState } from 'react';
import { FISCAL_MONTHS } from '../data/kpiCatalog';
import { MonthlyUnitRecord } from '../types/kpi';

interface InfectionTrendChartProps {
  records: MonthlyUnitRecord[];
  monthStart: number;
  monthEnd: number;
  niTarget?: number;
}

export const InfectionTrendChart: React.FC<InfectionTrendChartProps> = ({
  records,
  monthStart,
  monthEnd,
  niTarget = 3.5,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const months = FISCAL_MONTHS.filter(
    (m) => m.index >= monthStart && m.index <= monthEnd
  );

  const points = months.map((m) => {
    const rec = records.find((r) => r.monthIndex === m.index);
    const pd = rec?.patientDays ?? 0;
    const ni = rec?.niCount ?? 0;
    const vap = rec?.vapCount ?? 0;
    const cauti = rec?.cautiCount ?? 0;
    const lri = rec?.lriPneumoniaCount ?? 0;
    const rate = (n: number) => (pd > 0 ? (n / pd) * 1000 : 0);

    return {
      label: rec?.calendarMonthYear || m.shortTh,
      pd,
      niRate: rate(ni),
      vapRate: rate(vap),
      cautiRate: rate(cauti),
      lriRate: rate(lri),
      niCount: ni,
    };
  });

  const maxY = Math.max(
    5,
    niTarget + 1,
    ...points.map((p) => Math.max(p.niRate, p.vapRate, p.cautiRate, p.lriRate))
  );
  const yCeiling = Math.ceil(maxY * 1.15);

  const width = 680;
  const height = 250;
  const padL = 46;
  const padR = 20;
  const padT = 18;
  const padB = 36;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const getX = (idx: number) =>
    points.length <= 1 ? padL + innerW / 2 : padL + (idx / (points.length - 1)) * innerW;
  const getY = (val: number) => padT + innerH - (val / yCeiling) * innerH;

  const buildPath = (key: 'niRate' | 'vapRate' | 'cautiRate' | 'lriRate') =>
    points
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(p[key]).toFixed(1)}`)
      .join(' ');

  const targetY = getY(niTarget);
  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-700">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-2 font-semibold text-slate-900">
            <span className="h-1.5 w-4 rounded-full bg-teal-600 inline-block" />
            NI รวม
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-1.5 w-4 rounded-full bg-sky-600 inline-block" />
            VAP
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-1.5 w-4 rounded-full bg-violet-600 inline-block" />
            CAUTI
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-1.5 w-4 rounded-full bg-amber-500 inline-block" />
            LRI/Pneumonia
          </span>
        </div>
        <span className="font-mono text-xs tabular-nums text-slate-600">
          เกณฑ์ NI ≤ {niTarget.toFixed(2)} / 1,000 วันนอน
        </span>
      </div>

      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto overflow-visible"
          role="img"
          aria-label="กราฟแนวโน้มอัตราการติดเชื้อต่อ 1,000 วันนอน"
        >
          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
            const val = yCeiling * ratio;
            const y = getY(val);
            return (
              <g key={ratio}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeWidth="1"
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-600 text-[11px] font-mono tabular-nums"
                >
                  {val.toFixed(1)}
                </text>
              </g>
            );
          })}

          {niTarget <= yCeiling && (
            <line
              x1={padL}
              y1={targetY}
              x2={width - padR}
              y2={targetY}
              stroke="#e11d48"
              strokeWidth="1.5"
              strokeDasharray="5 4"
            />
          )}

          {points.length > 0 && (
            <>
              <path d={buildPath('lriRate')} fill="none" stroke="#f59e0b" strokeWidth="2" />
              <path d={buildPath('cautiRate')} fill="none" stroke="#7c3aed" strokeWidth="2" />
              <path d={buildPath('vapRate')} fill="none" stroke="#0284c7" strokeWidth="2.25" />
              <path d={buildPath('niRate')} fill="none" stroke="#0d9488" strokeWidth="2.75" />
            </>
          )}

          {points.map((p, idx) => {
            const cx = getX(idx);
            const isHovered = hoveredIdx === idx;
            return (
              <g key={p.label}>
                {isHovered && (
                  <line
                    x1={cx}
                    y1={padT}
                    x2={cx}
                    y2={height - padB}
                    stroke="#94a3b8"
                    strokeWidth="1"
                  />
                )}
                <circle
                  cx={cx}
                  cy={getY(p.niRate)}
                  r={isHovered ? 5 : 3.5}
                  fill="#0d9488"
                  stroke="#ffffff"
                  strokeWidth="1.5"
                />
                <circle
                  cx={cx}
                  cy={getY(p.vapRate)}
                  r={isHovered ? 4 : 2.5}
                  fill="#0284c7"
                />
                <text
                  x={cx}
                  y={height - 10}
                  textAnchor="middle"
                  className={`text-[11px] ${
                    isHovered ? 'fill-slate-900 font-bold' : 'fill-slate-600'
                  }`}
                >
                  {p.label.split(' ')[0]}
                </text>
                <rect
                  x={cx - innerW / Math.max(points.length * 2, 2)}
                  y={padT}
                  width={innerW / Math.max(points.length, 1)}
                  height={innerH + padB}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
              </g>
            );
          })}
        </svg>

        {activePoint && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-teal-200 bg-teal-50/70 px-4 py-2.5 text-sm">
            <span className="font-semibold text-slate-900">
              เดือน {activePoint.label} (วันนอนรวม {activePoint.pd.toLocaleString()} วัน)
            </span>
            <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums text-slate-800">
              <span>NI: {activePoint.niRate.toFixed(2)} ({activePoint.niCount} ครั้ง)</span>
              <span>VAP: {activePoint.vapRate.toFixed(2)}</span>
              <span>CAUTI: {activePoint.cautiRate.toFixed(2)}</span>
              <span>LRI: {activePoint.lriRate.toFixed(2)}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

interface SafetyIncidentBarChartProps {
  records: MonthlyUnitRecord[];
  monthStart: number;
  monthEnd: number;
}

export const ExtubationAndAdverseChart: React.FC<SafetyIncidentBarChartProps> = ({
  records,
  monthStart,
  monthEnd,
}) => {
  const months = FISCAL_MONTHS.filter(
    (m) => m.index >= monthStart && m.index <= monthEnd
  );

  const bars = months.map((m) => {
    const rec = records.find((r) => r.monthIndex === m.index);
    return {
      label: rec?.calendarMonthYear || m.shortTh,
      extNoRe: rec?.extubationNoReintubation ?? 0,
      extRe: rec?.extubationReintubation ?? 0,
      pi: rec?.pressureInjuryStage2to4 ?? 0,
      phlebExtrav: (rec?.phlebitisCount ?? 0) + (rec?.extravasationCount ?? 0),
      medErr: (rec?.medErrorCount ?? 0) + (rec?.repeatDrugAllergyCount ?? 0),
    };
  });

  const maxCount = Math.max(
    3,
    ...bars.map((b) => b.extNoRe + b.extRe + b.pi + b.phlebExtrav + b.medErr)
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3.5 text-sm text-slate-700">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-xs bg-sky-500 inline-block" />
          ดึงท่อฯ ไม่ใส่ใหม่
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-xs bg-rose-500 inline-block" />
          ดึงท่อฯ ต้องใส่ใหม่
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-xs bg-teal-500 inline-block" />
          แผลกดทับ 2–4
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-xs bg-amber-400 inline-block" />
          Phlebitis / Extrav / MedErr
        </span>
      </div>

      <div className="grid grid-cols-12 gap-2 items-end h-48 pt-4 border-b border-slate-200 pb-2">
        {bars.map((b) => {
          const total = b.extNoRe + b.extRe + b.pi + b.phlebExtrav + b.medErr;
          const pct = (val: number) => `${Math.round((val / maxCount) * 100)}%`;
          return (
            <div
              key={b.label}
              className="flex flex-col items-center justify-end h-full"
              title={`${b.label}: ไม่ใส่ซ้ำ ${b.extNoRe}, ใส่ซ้ำ ${b.extRe}, แผลกดทับ ${b.pi}, Phlebitis/Extrav ${b.phlebExtrav}, MedErr ${b.medErr}`}
            >
              <span className="mb-1 text-xs font-mono tabular-nums text-slate-700">
                {total > 0 ? total : ''}
              </span>
              <div className="w-full max-w-[28px] flex flex-col-reverse overflow-hidden rounded-t-sm bg-slate-100 border border-slate-200 h-32 justify-start">
                {b.extRe > 0 && (
                  <div style={{ height: pct(b.extRe) }} className="w-full bg-rose-500" />
                )}
                {b.extNoRe > 0 && (
                  <div style={{ height: pct(b.extNoRe) }} className="w-full bg-sky-500" />
                )}
                {b.pi > 0 && (
                  <div style={{ height: pct(b.pi) }} className="w-full bg-teal-500" />
                )}
                {b.phlebExtrav + b.medErr > 0 && (
                  <div
                    style={{ height: pct(b.phlebExtrav + b.medErr) }}
                    className="w-full bg-amber-400"
                  />
                )}
              </div>
              <span className="mt-1.5 text-[11px] text-slate-600 whitespace-nowrap">
                {b.label.split(' ')[0]}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface QualityTrendProps {
  records: MonthlyUnitRecord[];
  monthStart: number;
  monthEnd: number;
  targetPct?: number;
}

export const SatisfactionAuditChart: React.FC<QualityTrendProps> = ({
  records,
  monthStart,
  monthEnd,
  targetPct = 85,
}) => {
  const months = FISCAL_MONTHS.filter(
    (m) => m.index >= monthStart && m.index <= monthEnd
  );

  const series = months.map((m) => {
    const rec = records.find((r) => r.monthIndex === m.index);
    return {
      label: rec?.calendarMonthYear || m.shortTh,
      sat: rec?.satisfactionPercent ?? 0,
      audit: rec?.auditChartPercent ?? 0,
    };
  });

  const width = 620;
  const height = 190;
  const padL = 44;
  const padR = 18;
  const padT = 16;
  const padB = 30;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  const minY = 75;
  const maxY = 100;

  const getX = (idx: number) =>
    series.length <= 1 ? padL + innerW / 2 : padL + (idx / (series.length - 1)) * innerW;
  const getY = (val: number) => {
    const clamped = Math.max(minY, Math.min(maxY, val));
    return padT + innerH - ((clamped - minY) / (maxY - minY)) * innerH;
  };

  const buildPath = (key: 'sat' | 'audit') =>
    series
      .filter((s) => s[key] > 0)
      .map((s, idx) => {
        const origIdx = series.indexOf(s);
        return `${idx === 0 ? 'M' : 'L'} ${getX(origIdx).toFixed(1)} ${getY(s[key]).toFixed(1)}`;
      })
      .join(' ');

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-700">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-2 font-semibold text-slate-900">
            <span className="h-1.5 w-4 rounded-full bg-violet-600 inline-block" />
            ความพึงพอใจผู้รับบริการ (%)
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-1.5 w-4 rounded-full bg-teal-600 inline-block" />
            Audit Chart เวชระเบียน (%)
          </span>
        </div>
        <span className="font-mono text-xs tabular-nums text-slate-600">
          เป้าหมาย ≥ {targetPct.toFixed(1)}%
        </span>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
        {[75, 85, 90, 95, 100].map((v) => {
          const y = getY(v);
          return (
            <g key={v}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke={v === Math.round(targetPct) ? '#d97706' : '#e2e8f0'}
                strokeWidth={v === Math.round(targetPct) ? '1.3' : '1'}
                strokeDasharray={v === Math.round(targetPct) ? '4 4' : undefined}
              />
              <text
                x={padL - 6}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-600 text-[11px] font-mono tabular-nums"
              >
                {v}%
              </text>
            </g>
          );
        })}

        <path d={buildPath('sat')} fill="none" stroke="#7c3aed" strokeWidth="2.5" />
        <path d={buildPath('audit')} fill="none" stroke="#0d9488" strokeWidth="2.25" />

        {series.map((s, i) => (
          <g key={s.label}>
            {s.sat > 0 && (
              <circle cx={getX(i)} cy={getY(s.sat)} r="3.25" fill="#7c3aed" />
            )}
            {s.audit > 0 && (
              <circle cx={getX(i)} cy={getY(s.audit)} r="3" fill="#0d9488" />
            )}
            <text
              x={getX(i)}
              y={height - 6}
              textAnchor="middle"
              className="fill-slate-600 text-[11px]"
            >
              {s.label.split(' ')[0]}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
};
