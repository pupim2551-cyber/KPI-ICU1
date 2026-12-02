import React, { useState } from 'react';
import { AlertTriangle, Check, X } from 'lucide-react';
import { PendingConfirmation } from '../types/kpi';

interface ConfirmMutationModalProps {
  pending: PendingConfirmation | null;
  onClose: () => void;
}

export const ConfirmMutationModal: React.FC<ConfirmMutationModalProps> = ({
  pending,
  onClose,
}) => {
  const [submitting, setSubmitting] = useState(false);

  if (!pending) return null;

  const handleConfirm = async () => {
    setSubmitting(true);
    try {
      await pending.onConfirm();
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-mutation-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl text-slate-900">
        <div className="flex items-start justify-between border-b border-slate-200 bg-teal-50/60 px-6 py-4 rounded-t-xl">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-amber-50 text-amber-700 border border-amber-200">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h3
                id="confirm-mutation-title"
                className="text-base font-bold text-slate-900"
              >
                {pending.title}
              </h3>
              <p className="text-xs text-slate-600">
                โปรดตรวจสอบรายละเอียดก่อนยืนยันการดำเนินการ
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-teal-600"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          <p className="text-sm leading-relaxed text-slate-700">
            {pending.description}
          </p>

          {pending.details.length > 0 && (
            <div className="rounded-md border border-slate-200 bg-slate-50 p-3.5">
              <p className="mb-2 text-xs font-semibold text-slate-800">
                รายละเอียดรายการที่จะดำเนินการ:
              </p>
              <ul className="space-y-1.5 text-xs text-slate-700">
                {pending.details.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-teal-600 font-bold">·</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-3.5 rounded-b-xl">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-md bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
          >
            <Check className="h-4 w-4" />
            <span>{submitting ? 'กำลังดำเนินการ...' : pending.confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
