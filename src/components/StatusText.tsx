import React from 'react';
import { AlertTriangle, CheckCircle2, Clock, MinusCircle } from 'lucide-react';
import { KPIStatus } from '../types/kpi';

interface StatusTextProps {
  status: KPIStatus;
  compact?: boolean;
}

export const StatusText: React.FC<StatusTextProps> = ({ status, compact = false }) => {
  if (status === 'pending') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-semibold text-slate-600 whitespace-nowrap shrink-0">
        <MinusCircle className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
        <span>รอลงข้อมูล</span>
      </span>
    );
  }
  if (status === 'pass') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800 whitespace-nowrap shrink-0">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
        <span>{compact ? 'ผ่าน' : 'ผ่านเกณฑ์'}</span>
      </span>
    );
  }
  if (status === 'watch') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800 whitespace-nowrap shrink-0">
        <Clock className="h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
        <span>{compact ? 'เฝ้าระวัง' : 'ใกล้เกณฑ์เฝ้าระวัง'}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-rose-300 bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-800 whitespace-nowrap shrink-0">
      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-600" aria-hidden="true" />
      <span>{compact ? 'ต่ำ/เกินเกณฑ์' : 'ต้องเฝ้าระวัง / ต่ำกว่าเกณฑ์'}</span>
    </span>
  );
};
