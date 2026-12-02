import React, { useEffect, useState } from 'react';
import {
  CloudUpload,
  Download,
  ExternalLink,
  FolderPlus,
  FileSpreadsheet,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { DriveItem, FiscalYear } from '../types/kpi';
import { GoogleSignInButton } from './GoogleSignInButton';

interface WorkspaceLookerViewProps {
  user: User | null;
  needsAuth: boolean;
  isSigningIn: boolean;
  onGoogleLogin: () => void;
  onLogout: () => void;
  fiscalYear: FiscalYear;
  driveFolders: DriveItem[];
  driveSheets: DriveItem[];
  selectedFolderId: string;
  onSelectFolderId: (id: string) => void;
  connectedSpreadsheetId: string;
  connectedSpreadsheetTitle: string;
  connectedSpreadsheetUrl: string;
  isBusy: boolean;
  onRefreshDrive: () => void;
  onCreateDriveFolder: (folderName: string) => void;
  onCreateFiscalSpreadsheet: () => void;
  onLoadSpreadsheet: (sheetId: string) => void;
  onSyncToSpreadsheet: () => void;
  onExportCsvBackupToDrive: () => void;
  onDownloadLocalCsv: () => void;
  onDownloadExcel: () => void;
  onResetYearToBlank: () => void;
}

export const WorkspaceLookerView: React.FC<WorkspaceLookerViewProps> = ({
  user,
  needsAuth,
  isSigningIn,
  onGoogleLogin,
  onLogout,
  fiscalYear,
  driveFolders,
  driveSheets,
  selectedFolderId,
  onSelectFolderId,
  connectedSpreadsheetId,
  connectedSpreadsheetTitle,
  connectedSpreadsheetUrl,
  isBusy,
  onRefreshDrive,
  onCreateDriveFolder,
  onCreateFiscalSpreadsheet,
  onLoadSpreadsheet,
  onSyncToSpreadsheet,
  onExportCsvBackupToDrive,
  onDownloadLocalCsv,
  onDownloadExcel,
  onResetYearToBlank,
}) => {
  const [newFolderName, setNewFolderName] = useState(`ICU1_KPI_FY${fiscalYear}`);

  useEffect(() => {
    setNewFolderName(`ICU1_KPI_FY${fiscalYear}`);
  }, [fiscalYear]);

  return (
    <div className="space-y-6">
      {/* 1. Raw Data Export for Microsoft Excel (.xlsx) & CSV */}
      <section className="rounded-2xl border-2 border-emerald-300 bg-gradient-to-r from-emerald-50 via-teal-50 to-sky-50 p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-emerald-800">
              ส่งออกข้อมูลดิบ (Raw Data Export)
            </p>
            <h2 className="mt-0.5 text-xl font-extrabold text-slate-900">
              เปิดข้อมูลดิบใน Microsoft Excel (.xlsx) หรือ CSV
            </h2>
            <p className="mt-1 text-sm text-slate-700">
              ดาวน์โหลดข้อมูลดิบปีงบประมาณ {fiscalYear} เป็นไฟล์ Excel (.xlsx) แยกครบ 4 แท็บ (สถิติรายเดือน, อุบัติการณ์, นวัตกรรม, เกณฑ์ KPI) พร้อมเปิดใช้งานทันที
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onDownloadExcel}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0"
            >
              <FileSpreadsheet className="h-4 w-4" />
              <span>ดาวน์โหลด Excel (.xlsx) ข้อมูลดิบ</span>
            </button>
            <button
              type="button"
              onClick={onDownloadLocalCsv}
              className="inline-flex items-center gap-2 rounded-lg border-2 border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="h-4 w-4" />
              <span>ดาวน์โหลด CSV (UTF-8)</span>
            </button>
          </div>
        </div>
      </section>

      {/* 2. Google Account Connection Panel */}
      <section className="rounded-2xl border-2 border-sky-300 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-sky-700">
              Google Workspace Integration
            </p>
            <h2 className="mt-0.5 text-xl font-extrabold text-slate-900">
              เชื่อมต่อบัญชี Google เพื่อเปิดและจัดเก็บข้อมูลใน Google Sheets
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              ลงชื่อเข้าใช้ด้วยบัญชี Google ของหน่วยงานเพื่อบันทึก อัปเดต และเปิดดูข้อมูลดิบตัวชี้วัดปีงบประมาณ 2570–2584 ใน Google Sheets โดยตรง
            </p>
          </div>

          {needsAuth || !user ? (
            <GoogleSignInButton onClick={onGoogleLogin} disabled={isSigningIn} />
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <div className="text-right">
                <div className="text-base font-bold text-slate-900">
                  {user.displayName || user.email}
                </div>
                <div className="text-xs text-slate-600">{user.email}</div>
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="rounded-lg border-2 border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                ออกจากระบบ
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 3. Google Sheets Management & Sync */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="rounded-2xl border-2 border-teal-200 bg-white p-6 xl:col-span-6 space-y-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                สร้างไฟล์ Google Sheets ประจำปีงบประมาณ
              </h3>
              <p className="text-sm text-slate-600">
                สร้างสเปรดชีต 4 แท็บ (สถิติรายเดือน, อุบัติการณ์, นวัตกรรม, เกณฑ์ KPI) เพื่อจัดเก็บและเปิดดูข้อมูลดิบออนไลน์
              </p>
            </div>
            <button
              type="button"
              onClick={onRefreshDrive}
              disabled={needsAuth || isBusy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`h-4 w-4 ${isBusy ? 'animate-spin' : ''}`} />
              <span>รีเฟรชรายการชีต</span>
            </button>
          </div>

          <div className="rounded-lg border border-sky-200 bg-sky-50/50 p-4 space-y-3">
            <label className="block text-sm font-semibold text-slate-800">
              โฟลเดอร์สำหรับจัดเก็บไฟล์ Google Sheets (ไม่บังคับ)
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                disabled={needsAuth}
                className="flex-1 min-w-[200px] rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-base text-slate-900 focus:border-teal-600 focus:outline-none disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => newFolderName.trim() && onCreateDriveFolder(newFolderName.trim())}
                disabled={needsAuth || isBusy || !newFolderName.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 bg-white px-4 py-2 text-sm font-semibold text-sky-900 hover:bg-sky-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
              >
                <FolderPlus className="h-4 w-4" />
                <span>สร้างโฟลเดอร์</span>
              </button>
            </div>

            {driveFolders.length > 0 && (
              <div className="pt-1">
                <label className="block text-sm text-slate-700 mb-1">
                  เลือกโฟลเดอร์ปลายทาง:
                </label>
                <select
                  value={selectedFolderId}
                  onChange={(e) => onSelectFolderId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  <option value="">โฟลเดอร์หลัก (My Drive)</option>
                  {driveFolders.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <button
              type="button"
              onClick={onCreateFiscalSpreadsheet}
              disabled={needsAuth || isBusy}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-3 text-base font-semibold text-white hover:bg-teal-700 disabled:bg-slate-200 disabled:text-slate-500 transition-colors"
            >
              <FileSpreadsheet className="h-4 w-4" />
              <span>สร้างไฟล์ Google Sheet ปีงบประมาณ {fiscalYear} พร้อมส่งข้อมูลปัจจุบัน</span>
            </button>

            <button
              type="button"
              onClick={onExportCsvBackupToDrive}
              disabled={needsAuth || isBusy}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors"
            >
              <CloudUpload className="h-4 w-4" />
              <span>สำรองไฟล์ CSV ขึ้น Google Drive</span>
            </button>
          </div>
        </div>

        <div className="rounded-2xl border-2 border-violet-300 bg-white p-6 xl:col-span-6 space-y-5 shadow-xs">
          <div>
            <p className="text-xs font-bold text-violet-700">
              เชื่อมต่อและซิงก์สเปรดชีต
            </p>
            <h3 className="mt-0.5 text-xl font-extrabold text-slate-900">
              สเปรดชีต Google Sheets ที่เชื่อมต่ออยู่
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              เลือกไฟล์ Google Sheets เพื่อดึงข้อมูลเข้าสู่โปรแกรม เปิดดูใน Google Sheets หรืออัปเดตข้อมูลล่าสุดกลับไปยังชีต
            </p>
          </div>

          {connectedSpreadsheetId ? (
            <div className="rounded-xl border-2 border-teal-300 bg-teal-50/75 p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-teal-800">เชื่อมต่อกับ Google Sheets แล้ว</div>
                  <div className="mt-0.5 text-lg font-extrabold text-slate-900">
                    {connectedSpreadsheetTitle}
                  </div>
                  <div className="mt-0.5 font-mono text-xs text-slate-600 break-all">
                    ID: {connectedSpreadsheetId}
                  </div>
                </div>
                {connectedSpreadsheetUrl && (
                  <a
                    href={connectedSpreadsheetUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border-2 border-teal-400 bg-white px-3 py-1.5 text-sm font-bold text-teal-900 hover:bg-teal-50 whitespace-nowrap shrink-0"
                  >
                    <span>เปิด Google Sheet</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onSyncToSpreadsheet}
                  disabled={needsAuth || isBusy}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50 transition-colors"
                >
                  <CloudUpload className="h-4 w-4" />
                  <span>อัปเดตข้อมูลขึ้นชีตนี้</span>
                </button>
                <button
                  type="button"
                  onClick={() => onLoadSpreadsheet(connectedSpreadsheetId)}
                  disabled={needsAuth || isBusy}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>ดึงข้อมูลล่าสุดจากชีต</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
              ยังไม่ได้เชื่อมต่อไฟล์ Google Sheet กรุณาสร้างไฟล์ใหม่ด้านซ้าย หรือเลือกไฟล์จากรายการ Google Sheets ด้านล่าง
            </div>
          )}

          <div>
            <div className="text-sm font-semibold text-slate-800 mb-2">
              ไฟล์ Google Sheets ในบัญชีของคุณ ({driveSheets.length} ไฟล์)
            </div>
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
              {driveSheets.length === 0 ? (
                <div className="p-5 text-center text-sm text-slate-500">
                  {needsAuth
                    ? 'กรุณา Sign in with Google เพื่อแสดงรายการไฟล์ Google Sheets'
                    : 'ไม่พบไฟล์ Google Sheets หรือยังไม่ได้กดรีเฟรช'}
                </div>
              ) : (
                driveSheets.map((sheet) => (
                  <div
                    key={sheet.id}
                    className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-slate-900">
                        {sheet.name}
                      </div>
                      <div className="font-mono text-xs text-slate-500 truncate">
                        {sheet.modifiedTime
                          ? new Date(sheet.modifiedTime).toLocaleDateString('th-TH')
                          : sheet.id}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onLoadSpreadsheet(sheet.id)}
                      disabled={isBusy}
                      className="rounded-md border border-teal-300 bg-teal-50 px-3 py-1.5 text-sm font-semibold text-teal-900 hover:bg-teal-100 whitespace-nowrap shrink-0"
                    >
                      เชื่อมต่อ &amp; โหลด
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Reset Current Fiscal Year to Blank */}
      <section className="rounded-2xl border-2 border-rose-300 bg-rose-50/70 p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-rose-800">
              จัดการข้อมูลตั้งต้นในเครื่อง (Local Workspace Reset)
            </p>
            <h3 className="mt-0.5 text-lg font-extrabold text-slate-900">
              ล้างข้อมูลปีงบประมาณ {fiscalYear} ให้เป็นค่าว่างเปล่าเริ่มต้น
            </h3>
            <p className="mt-1 text-sm text-slate-700">
              ใช้เมื่อต้องการเริ่มต้นกรอกข้อมูลจริงใหม่ทั้งหมดในปีงบประมาณ {fiscalYear} (จะไม่ลบหัวข้อ KPI และเกณฑ์มาตรฐานที่ตั้งไว้)
            </p>
          </div>
          <button
            type="button"
            onClick={onResetYearToBlank}
            className="inline-flex items-center gap-2 rounded-lg border-2 border-rose-400 bg-white px-4 py-2.5 text-sm font-bold text-rose-800 hover:bg-rose-100 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-4 w-4" />
            <span>ล้างข้อมูลปี {fiscalYear} เป็นค่าว่าง</span>
          </button>
        </div>
      </section>
    </div>
  );
};
