import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  ClipboardEdit,
  FileSpreadsheet,
  Menu,
  Printer,
  X,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  DEFAULT_KPI_DEFINITIONS,
  FISCAL_MONTHS,
  createEmptyFiscalYearRecords,
} from './data/kpiCatalog';
import {
  clearToken,
  getAccessToken,
  googleSignIn,
  initAuth,
  logout,
} from './services/googleAuth';
import {
  buildCsvContent,
  createDriveFolder,
  createFiscalYearSpreadsheet,
  exportFiscalYearToExcel,
  listDriveFoldersAndSheets,
  loadFiscalYearFromSheet,
  syncFiscalYearToSheet,
  uploadCsvBackupToDrive,
} from './services/googleWorkspace';
import {
  DriveItem,
  FISCAL_YEARS,
  FiscalYear,
  IncidentLogEntry,
  KPIDefinition,
  MonthlyUnitRecord,
  PendingConfirmation,
  QualityInnovationEntry,
} from './types/kpi';
import { ConfirmMutationModal } from './components/ConfirmMutationModal';
import { DataEntryView } from './components/DataEntryView';
import { GoogleSignInButton } from './components/GoogleSignInButton';
import { MonthlySummaryPrintView } from './components/MonthlySummaryPrintView';
import { OverviewDashboard } from './components/OverviewDashboard';
import { WorkspaceLookerView } from './components/WorkspaceLookerView';

type AppView = 'overview' | 'entry' | 'summary' | 'workspace';

interface FiscalYearStore {
  records: MonthlyUnitRecord[];
  incidents: IncidentLogEntry[];
  qualityLogs: QualityInnovationEntry[];
}

const STORAGE_DATA_KEY = 'icu1_kpi_production_data_v2';
const STORAGE_DEFS_KEY = 'icu1_kpi_definitions_v1';

function createInitialDataStore(): Record<FiscalYear, FiscalYearStore> {
  const store = {} as Record<FiscalYear, FiscalYearStore>;
  for (const fy of FISCAL_YEARS) {
    store[fy] = {
      records: createEmptyFiscalYearRecords(fy),
      incidents: [],
      qualityLogs: [],
    };
  }
  return store;
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('overview');
  const [entrySubTab, setEntrySubTab] = useState<
    'monthly' | 'incident' | 'quality' | 'targets'
  >('monthly');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [fiscalYear, setFiscalYear] = useState<FiscalYear>('2570');
  const [selectedMonthFilter, setSelectedMonthFilter] = useState<'all' | number>('all');

  const [kpiDefinitions, setKpiDefinitions] = useState<KPIDefinition[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_DEFS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_KPI_DEFINITIONS;
  });

  const [dataByYear, setDataByYear] = useState<Record<FiscalYear, FiscalYearStore>>(() => {
    const base = createInitialDataStore();
    try {
      const saved = localStorage.getItem(STORAGE_DATA_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<Record<FiscalYear, FiscalYearStore>>;
        for (const fy of FISCAL_YEARS) {
          if (parsed[fy] && Array.isArray(parsed[fy]?.records)) {
            base[fy] = {
              records: parsed[fy]!.records,
              incidents: Array.isArray(parsed[fy]?.incidents) ? parsed[fy]!.incidents : [],
              qualityLogs: Array.isArray(parsed[fy]?.qualityLogs) ? parsed[fy]!.qualityLogs : [],
            };
          }
        }
      }
    } catch {
      // ignore storage errors
    }
    return base;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_DATA_KEY, JSON.stringify(dataByYear));
    } catch {
      // ignore storage errors
    }
  }, [dataByYear]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_DEFS_KEY, JSON.stringify(kpiDefinitions));
    } catch {
      // ignore storage errors
    }
  }, [kpiDefinitions]);

  // Google Workspace Auth state (token stays strictly in memory inside googleAuth.ts)
  const [user, setUser] = useState<User | null>(null);
  const [needsAuth, setNeedsAuth] = useState<boolean>(true);
  const [isSigningIn, setIsSigningIn] = useState<boolean>(false);

  const [driveFolders, setDriveFolders] = useState<DriveItem[]>([]);
  const [driveSheets, setDriveSheets] = useState<DriveItem[]>([]);
  const [selectedFolderId, setSelectedFolderId] = useState<string>('');
  const [connectedSpreadsheetId, setConnectedSpreadsheetId] = useState<string>('');
  const [connectedSpreadsheetTitle, setConnectedSpreadsheetTitle] = useState<string>('');
  const [connectedSpreadsheetUrl, setConnectedSpreadsheetUrl] = useState<string>('');

  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [bannerMessage, setBannerMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmation | null>(null);

  const currentYearData = dataByYear[fiscalYear];
  const monthStart = selectedMonthFilter === 'all' ? 1 : selectedMonthFilter;
  const monthEnd = selectedMonthFilter === 'all' ? 12 : selectedMonthFilter;

  const notify = (type: 'success' | 'error', text: string) => {
    setBannerMessage({ type, text });
  };

  const refreshDriveList = useCallback(async (tokenOverride?: string) => {
    const token = tokenOverride || (await getAccessToken());
    if (!token) {
      setNeedsAuth(true);
      return;
    }
    setIsBusy(true);
    try {
      const res = await listDriveFoldersAndSheets(token);
      setDriveFolders(res.folders);
      setDriveSheets(res.spreadsheets);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'ไม่สามารถดึงรายการไฟล์จาก Google Drive ได้';
      if (msg.toLowerCase().includes('unauthorized') || msg.includes('401')) {
        clearToken();
        setNeedsAuth(true);
      }
      notify('error', msg);
    } finally {
      setIsBusy(false);
    }
  }, []);

  useEffect(() => {
    const unsub = initAuth(
      (authedUser, token) => {
        setUser(authedUser);
        setNeedsAuth(false);
        refreshDriveList(token);
      },
      (maybeUser) => {
        setUser(maybeUser);
        setNeedsAuth(true);
      }
    );
    return () => unsub();
  }, [refreshDriveList]);

  const handleGoogleLogin = async () => {
    setIsSigningIn(true);
    setBannerMessage(null);
    try {
      const { user: authedUser, accessToken } = await googleSignIn();
      setUser(authedUser);
      setNeedsAuth(false);
      notify('success', `เข้าสู่ระบบด้วย ${authedUser.email} เรียบร้อยแล้ว`);
      await refreshDriveList(accessToken);
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'การเข้าสู่ระบบ Google ไม่สำเร็จ'
      );
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setNeedsAuth(true);
    setDriveFolders([]);
    setDriveSheets([]);
    notify('success', 'ออกจากระบบบัญชี Google เรียบร้อยแล้ว');
  };

  const handleUpdateRecord = (updated: MonthlyUnitRecord) => {
    setDataByYear((prev) => {
      const yearStore = prev[fiscalYear];
      const nextRecords = yearStore.records.map((r) =>
        r.id === updated.id ? updated : r
      );
      return {
        ...prev,
        [fiscalYear]: { ...yearStore, records: nextRecords },
      };
    });
  };

  const handleAddIncident = (incident: IncidentLogEntry) => {
    setDataByYear((prev) => {
      const yearStore = prev[fiscalYear];
      return {
        ...prev,
        [fiscalYear]: {
          ...yearStore,
          incidents: [incident, ...yearStore.incidents],
        },
      };
    });
  };

  const handleUpdateIncident = (updated: IncidentLogEntry) => {
    setDataByYear((prev) => {
      const yearStore = prev[fiscalYear];
      return {
        ...prev,
        [fiscalYear]: {
          ...yearStore,
          incidents: yearStore.incidents.map((item) =>
            item.id === updated.id ? updated : item
          ),
        },
      };
    });
  };

  const handleDeleteIncident = (id: string) => {
    setDataByYear((prev) => {
      const yearStore = prev[fiscalYear];
      return {
        ...prev,
        [fiscalYear]: {
          ...yearStore,
          incidents: yearStore.incidents.filter((item) => item.id !== id),
        },
      };
    });
  };

  const handleAddQualityLog = (entry: QualityInnovationEntry) => {
    setDataByYear((prev) => {
      const yearStore = prev[fiscalYear];
      return {
        ...prev,
        [fiscalYear]: {
          ...yearStore,
          qualityLogs: [entry, ...yearStore.qualityLogs],
        },
      };
    });
  };

  const handleUpdateQualityLog = (updated: QualityInnovationEntry) => {
    setDataByYear((prev) => {
      const yearStore = prev[fiscalYear];
      return {
        ...prev,
        [fiscalYear]: {
          ...yearStore,
          qualityLogs: yearStore.qualityLogs.map((item) =>
            item.id === updated.id ? updated : item
          ),
        },
      };
    });
  };

  const handleDeleteQualityLog = (id: string) => {
    setDataByYear((prev) => {
      const yearStore = prev[fiscalYear];
      return {
        ...prev,
        [fiscalYear]: {
          ...yearStore,
          qualityLogs: yearStore.qualityLogs.filter((item) => item.id !== id),
        },
      };
    });
  };

  const requestCreateFolder = (folderName: string) => {
    setPendingConfirm({
      title: 'สร้างโฟลเดอร์ใหม่บน Google Drive',
      description: `คุณต้องการสร้างโฟลเดอร์ชื่อ "${folderName}" ใน Google Drive ของคุณใช่หรือไม่?`,
      details: [
        `ชื่อโฟลเดอร์: ${folderName}`,
        selectedFolderId
          ? 'ตำแหน่ง: ภายในโฟลเดอร์ที่เลือกไว้'
          : 'ตำแหน่ง: My Drive (โฟลเดอร์หลัก)',
      ],
      confirmLabel: 'ยืนยันสร้างโฟลเดอร์',
      onConfirm: async () => {
        const token = await getAccessToken();
        if (!token) {
          setNeedsAuth(true);
          return;
        }
        setIsBusy(true);
        try {
          const folder = await createDriveFolder(
            token,
            folderName,
            selectedFolderId || undefined
          );
          setSelectedFolderId(folder.id);
          notify('success', `สร้างโฟลเดอร์ "${folder.name}" บน Google Drive สำเร็จ`);
          await refreshDriveList(token);
        } catch (err) {
          notify('error', err instanceof Error ? err.message : 'สร้างโฟลเดอร์ไม่สำเร็จ');
        } finally {
          setIsBusy(false);
        }
      },
    });
  };

  const requestCreateFiscalSpreadsheet = () => {
    const targetFolder = driveFolders.find((f) => f.id === selectedFolderId);
    setPendingConfirm({
      title: `สร้างสเปรดชีตปีงบประมาณ ${fiscalYear} บน Google Sheets`,
      description: `ระบบจะสร้างไฟล์ Google Sheet ใหม่ชื่อ "ICU1_KPI_FY${fiscalYear}_Data" และเขียนข้อมูลภาพรวม ICU 1 ทั้ง 4 มิติและเกณฑ์ตัวชี้วัดลงใน 4 แท็บมาตรฐาน`,
      details: [
        `ชื่อไฟล์: ICU1_KPI_FY${fiscalYear}_Data`,
        `โฟลเดอร์ปลายทาง: ${targetFolder ? targetFolder.name : 'My Drive'}`,
        `ข้อมูลรายเดือน: ${currentYearData.records.length} เดือน (Monthly_KPI_Data)`,
        `บันทึกอุบัติการณ์/ร้องเรียน: ${currentYearData.incidents.length} รายการ`,
        `บันทึกอบรม/นวัตกรรม: ${currentYearData.qualityLogs.length} รายการ`,
      ],
      confirmLabel: 'สร้างไฟล์และบันทึกข้อมูล',
      onConfirm: async () => {
        const token = await getAccessToken();
        if (!token) {
          setNeedsAuth(true);
          return;
        }
        setIsBusy(true);
        try {
          const created = await createFiscalYearSpreadsheet(
            token,
            fiscalYear,
            selectedFolderId || undefined,
            currentYearData.records,
            currentYearData.incidents,
            currentYearData.qualityLogs,
            kpiDefinitions
          );
          setConnectedSpreadsheetId(created.spreadsheetId);
          setConnectedSpreadsheetTitle(created.title);
          setConnectedSpreadsheetUrl(created.webViewLink);
          notify(
            'success',
            `สร้างและส่งข้อมูลไปยังไฟล์ "${created.title}" เรียบร้อยแล้ว`
          );
          await refreshDriveList(token);
        } catch (err) {
          notify('error', err instanceof Error ? err.message : 'สร้างสเปรดชีตไม่สำเร็จ');
        } finally {
          setIsBusy(false);
        }
      },
    });
  };

  const requestSyncToSpreadsheet = () => {
    if (!connectedSpreadsheetId) return;
    setPendingConfirm({
      title: 'อัปเดตข้อมูลไปยัง Google Sheets',
      description: `การดำเนินการนี้จะเขียนทับข้อมูลในแท็บ Monthly_KPI_Data, Incident_Complaint_Log, Staff_Innovation_Log และ KPI_Targets_Metadata ของไฟล์ "${connectedSpreadsheetTitle}" ด้วยข้อมูลล่าสุดจากหน้าจอ`,
      details: [
        `สเปรดชีตเป้าหมาย: ${connectedSpreadsheetTitle}`,
        `ปีงบประมาณ: ${fiscalYear}`,
        `จำนวนแถวสถิติรายเดือน: ${currentYearData.records.length} เดือน`,
        `จำนวนบันทึกอุบัติการณ์: ${currentYearData.incidents.length} รายการ`,
        `จำนวนรายการพัฒนาคุณภาพ: ${currentYearData.qualityLogs.length} รายการ`,
      ],
      confirmLabel: 'ยืนยันอัปเดต Google Sheets',
      onConfirm: async () => {
        const token = await getAccessToken();
        if (!token) {
          setNeedsAuth(true);
          return;
        }
        setIsBusy(true);
        try {
          await syncFiscalYearToSheet(
            token,
            connectedSpreadsheetId,
            currentYearData.records,
            currentYearData.incidents,
            currentYearData.qualityLogs,
            kpiDefinitions
          );
          notify('success', `อัปเดตข้อมูลไปยัง "${connectedSpreadsheetTitle}" สำเร็จ`);
        } catch (err) {
          notify('error', err instanceof Error ? err.message : 'อัปเดตข้อมูลไม่สำเร็จ');
        } finally {
          setIsBusy(false);
        }
      },
    });
  };

  const handleLoadSpreadsheet = async (sheetId: string) => {
    const token = await getAccessToken();
    if (!token) {
      setNeedsAuth(true);
      return;
    }
    setIsBusy(true);
    try {
      const loaded = await loadFiscalYearFromSheet(token, sheetId);
      setConnectedSpreadsheetId(sheetId);
      setConnectedSpreadsheetTitle(loaded.title);
      setConnectedSpreadsheetUrl(loaded.spreadsheetUrl);

      if (loaded.customDefinitions) {
        setKpiDefinitions(loaded.customDefinitions);
      }

      if (loaded.records.length > 0) {
        const sheetFy = loaded.records[0].fiscalYear;
        setFiscalYear(sheetFy);
        setDataByYear((prev) => ({
          ...prev,
          [sheetFy]: {
            records: loaded.records,
            incidents: loaded.incidents,
            qualityLogs: loaded.qualityLogs,
          },
        }));
      }
      notify('success', `โหลดข้อมูลจาก "${loaded.title}" (${loaded.records.length} แถว) สำเร็จ`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'ไม่สามารถอ่านข้อมูลจากชีตได้');
    } finally {
      setIsBusy(false);
    }
  };

  const requestExportCsvToDrive = () => {
    const fileName = `ICU1_KPI_FY${fiscalYear}_Backup_${new Date().toISOString().slice(0, 10)}.csv`;
    const targetFolder = driveFolders.find((f) => f.id === selectedFolderId);
    setPendingConfirm({
      title: 'สำรองไฟล์ CSV ลง Google Drive',
      description: `ยืนยันการอัปโหลดไฟล์สำรองข้อมูล CSV ประจำปีงบประมาณ ${fiscalYear} ไปยัง Google Drive ของคุณ`,
      details: [
        `ชื่อไฟล์: ${fileName}`,
        `โฟลเดอร์ปลายทาง: ${targetFolder ? targetFolder.name : 'My Drive'}`,
        `จำนวนข้อมูล: ${currentYearData.records.length} แถว`,
      ],
      confirmLabel: 'อัปโหลดขึ้น Drive',
      onConfirm: async () => {
        const token = await getAccessToken();
        if (!token) {
          setNeedsAuth(true);
          return;
        }
        setIsBusy(true);
        try {
          const csv = buildCsvContent(currentYearData.records);
          const uploaded = await uploadCsvBackupToDrive(
            token,
            fileName,
            csv,
            selectedFolderId || undefined
          );
          notify('success', `สำรองไฟล์ "${uploaded.name}" ลง Google Drive เรียบร้อยแล้ว`);
        } catch (err) {
          notify('error', err instanceof Error ? err.message : 'อัปโหลดไฟล์ CSV ไม่สำเร็จ');
        } finally {
          setIsBusy(false);
        }
      },
    });
  };

  const requestResetYearToBlank = () => {
    setPendingConfirm({
      title: `ล้างข้อมูลปีงบประมาณ ${fiscalYear} เป็นค่าว่างเริ่มต้น`,
      description: `ระบบจะรีเซ็ตตัวเลขรายเดือน บันทึกอุบัติการณ์ และรายการคุณภาพ/นวัตกรรมของปีงบประมาณ ${fiscalYear} ให้เป็นค่าว่างเปล่า (0) เพื่อให้พร้อมเริ่มลงข้อมูลจริง`,
      details: [
        `ปีงบประมาณที่จะล้างข้อมูล: ${fiscalYear} (ต.ค.–ก.ย.)`,
        'หัวข้อตัวชี้วัด (KPI) และเกณฑ์เป้าหมายที่ปรับแก้ไว้จะยังคงอยู่ครบถ้วน',
      ],
      confirmLabel: `ยืนยันล้างข้อมูลปี ${fiscalYear}`,
      onConfirm: async () => {
        setDataByYear((prev) => ({
          ...prev,
          [fiscalYear]: {
            records: createEmptyFiscalYearRecords(fiscalYear),
            incidents: [],
            qualityLogs: [],
          },
        }));
        notify('success', `ล้างข้อมูลปีงบประมาณ ${fiscalYear} เป็นค่าว่างเรียบร้อยแล้ว พร้อมเริ่มใช้งานจริง`);
      },
    });
  };

  const handleDownloadLocalCsv = () => {
    const csv = buildCsvContent(currentYearData.records);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ICU1_KPI_FY${fiscalYear}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadExcel = () => {
    exportFiscalYearToExcel(
      fiscalYear,
      currentYearData.records,
      currentYearData.incidents,
      currentYearData.qualityLogs,
      kpiDefinitions
    );
    notify('success', `ดาวน์โหลดไฟล์ Excel (ICU1_KPI_FY${fiscalYear}_RawData.xlsx) เรียบร้อยแล้ว`);
  };

  const breadcrumbLabel = useMemo(() => {
    switch (activeView) {
      case 'overview':
        return 'ภาพรวม & แดชบอร์ดเสนอผลงาน';
      case 'entry':
        return 'ลงบันทึกข้อมูล & เพิ่ม/แก้ไขเกณฑ์ KPI';
      case 'summary':
        return 'สรุปสถิติรายเดือน & พิมพ์';
      case 'workspace':
        return 'ข้อมูลดิบ Excel & Google Sheets';
    }
  }, [activeView]);

  const navItems: { id: AppView; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'ภาพรวม & เสนอผลงาน', icon: <BarChart3 className="h-5 w-5 shrink-0" /> },
    { id: 'entry', label: 'ลงบันทึก & เพิ่ม/แก้ KPI', icon: <ClipboardEdit className="h-5 w-5 shrink-0" /> },
    { id: 'summary', label: 'สรุปรายเดือน & พิมพ์', icon: <Printer className="h-5 w-5 shrink-0" /> },
    { id: 'workspace', label: 'ข้อมูลดิบ Excel & Sheets', icon: <FileSpreadsheet className="h-5 w-5 shrink-0" /> },
  ];

  return (
    <div className="min-h-screen text-slate-900 flex">
      {/* Desktop Sidebar (288px) — Crisp Framed Pastel Theme */}
      <aside className="no-print hidden lg:flex lg:w-72 lg:flex-col lg:fixed lg:inset-y-0 border-r-2 border-sky-200 bg-white/95 backdrop-blur-sm">
        <div className="border-b-2 border-sky-200 bg-gradient-to-r from-sky-100 via-teal-50 to-violet-100 px-6 py-5">
          <div className="text-xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap">
            ICU 1 KPI Hub
          </div>
          <p className="mt-1 text-sm font-medium text-slate-700">
            หอผู้ป่วยหนัก 1 (ปีงบฯ 2570–2584)
          </p>
        </div>

        <div className="p-5 space-y-6 flex-1 overflow-y-auto">
          <div>
            <label
              htmlFor="sidebar-fy"
              className="block text-sm font-bold text-slate-800 mb-2"
            >
              ปีงบประมาณ (ต.ค. – ก.ย.)
            </label>
            <select
              id="sidebar-fy"
              value={fiscalYear}
              onChange={(e) => setFiscalYear(e.target.value as FiscalYear)}
              className="w-full rounded-lg border-2 border-sky-200 bg-sky-50/40 px-3.5 py-2.5 font-mono text-base font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
            >
              {FISCAL_YEARS.map((fy) => (
                <option key={fy} value={fy}>
                  ปีงบประมาณ {fy}
                </option>
              ))}
            </select>
          </div>

          <nav className="space-y-2" aria-label="เมนูหลัก">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'entry') setEntrySubTab('monthly');
                  setActiveView(item.id);
                }}
                className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-3 text-base transition-colors whitespace-nowrap border-2 ${
                  activeView === item.id
                    ? 'bg-gradient-to-r from-teal-50 to-sky-50 text-teal-950 border-teal-400 font-bold shadow-xs'
                    : 'text-slate-700 hover:bg-sky-50/60 hover:text-slate-900 hover:border-sky-200 border-transparent font-medium'
                }`}
              >
                {item.icon}
                <span className="truncate">{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="border-t border-slate-200 pt-5 text-sm space-y-2">
            <div className="font-semibold text-slate-800">สถานะการจัดเก็บข้อมูล</div>
            {connectedSpreadsheetId ? (
              <div className="space-y-1 text-teal-800">
                <div className="flex items-center gap-1.5 font-semibold">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-600" />
                  <span className="truncate">{connectedSpreadsheetTitle}</span>
                </div>
                <p className="text-slate-600">เชื่อมต่อ Google Sheets แล้ว</p>
              </div>
            ) : (
              <p className="text-slate-600 leading-relaxed">
                บันทึกข้อมูลในเครื่องอัตโนมัติ · สามารถเปิดข้อมูลดิบเป็น Excel หรือส่งขึ้น Google Sheets ได้ตลอดเวลา
              </p>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-50 w-76 max-w-[85vw] bg-white border-r border-slate-200 p-5 flex flex-col gap-5 text-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <span className="text-lg font-bold text-slate-900">ICU 1 KPI Hub</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded p-1.5 text-slate-600 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                ปีงบประมาณ (2570–2584)
              </label>
              <select
                value={fiscalYear}
                onChange={(e) => setFiscalYear(e.target.value as FiscalYear)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900"
              >
                {FISCAL_YEARS.map((fy) => (
                  <option key={fy} value={fy}>
                    ปีงบประมาณ {fy}
                  </option>
                ))}
              </select>
            </div>
            <nav className="space-y-1.5">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'entry') setEntrySubTab('monthly');
                    setActiveView(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-base font-medium ${
                    activeView === item.id
                      ? 'bg-teal-50 text-teal-900 border border-teal-300 font-semibold'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </nav>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="print-full flex-1 lg:pl-72 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-20 flex items-center justify-between gap-6 border-b-2 border-sky-200 bg-white/95 backdrop-blur-sm px-6 py-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-md p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
              aria-label="เปิดเมนู"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm text-slate-600 truncate">
              <span className="text-base font-extrabold text-slate-900 whitespace-nowrap">ICU 1</span>
              <span aria-hidden="true">/</span>
              <span className="font-mono font-bold whitespace-nowrap text-teal-700">
                ปีงบฯ {fiscalYear}
              </span>
              <span aria-hidden="true">/</span>
              <span className="text-slate-800 font-semibold truncate">{breadcrumbLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {needsAuth || !user ? (
              <GoogleSignInButton onClick={handleGoogleLogin} disabled={isSigningIn} />
            ) : (
              <button
                type="button"
                onClick={() =>
                  connectedSpreadsheetId
                    ? requestSyncToSpreadsheet()
                    : setActiveView('workspace')
                }
                disabled={isBusy}
                className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-bold text-white hover:bg-teal-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
              >
                {connectedSpreadsheetId
                  ? 'อัปเดตข้อมูลขึ้น Google Sheets'
                  : 'เชื่อมต่อ / สร้าง Google Sheet'}
              </button>
            )}
          </div>
        </header>

        {/* Annual / Monthly Filter Toolbar */}
        {activeView === 'overview' && (
          <div className="no-print border-b-2 border-sky-200 bg-gradient-to-r from-sky-50/90 via-white/90 to-violet-50/90 backdrop-blur-xs px-6 py-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-bold text-slate-800">
              บันทึกข้อมูลตามปีงบประมาณ {fiscalYear} · รายเดือน (ต.ค.–ก.ย.) รวมเป็นรายปี
            </span>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedMonthFilter('all')}
                className={`rounded-lg px-3.5 py-1.5 text-sm font-bold transition-colors whitespace-nowrap shrink-0 ${
                  selectedMonthFilter === 'all'
                    ? 'bg-teal-600 text-white'
                    : 'border-2 border-slate-300 bg-white text-slate-700 hover:text-slate-900'
                }`}
              >
                รวมทั้งปีงบฯ (12 เดือน)
              </button>

              <select
                aria-label="เลือกรายเดือน"
                value={selectedMonthFilter === 'all' ? 'all' : String(selectedMonthFilter)}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedMonthFilter(val === 'all' ? 'all' : Number(val));
                }}
                className="rounded-lg border-2 border-sky-300 bg-white px-3 py-1.5 text-sm font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
              >
                <option value="all">ดูข้อมูลรายเดือน: รวมทั้งปี (ต.ค.–ก.ย.)</option>
                {FISCAL_MONTHS.map((m) => (
                  <option key={m.index} value={m.index}>
                    เฉพาะเดือน {m.labelTh} (เดือนที่ {m.index})
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Banner notifications */}
        {bannerMessage && (
          <div className="no-print px-6 pt-4">
            <div
              className={`flex items-center justify-between gap-4 rounded-lg border px-4 py-3 text-sm font-semibold ${
                bannerMessage.type === 'success'
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                  : 'border-rose-300 bg-rose-50 text-rose-900'
              }`}
            >
              <span>{bannerMessage.text}</span>
              <button
                type="button"
                onClick={() => setBannerMessage(null)}
                className="text-current opacity-70 hover:opacity-100"
                aria-label="ปิดการแจ้งเตือน"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Main Viewport */}
        <main className="flex-1 p-6 max-w-[1440px] w-full mx-auto">
          {activeView === 'overview' && (
            <OverviewDashboard
              fiscalYear={fiscalYear}
              records={currentYearData.records}
              incidents={currentYearData.incidents}
              qualityLogs={currentYearData.qualityLogs}
              kpiDefinitions={kpiDefinitions}
              monthStart={monthStart}
              monthEnd={monthEnd}
              onGoToEntry={() => {
                setEntrySubTab('monthly');
                setActiveView('entry');
              }}
              onGoToTargets={() => {
                setEntrySubTab('targets');
                setActiveView('entry');
              }}
              onGoToPrintSummary={() => setActiveView('summary')}
              onGoToWorkspace={() => setActiveView('workspace')}
              onDownloadExcel={handleDownloadExcel}
            />
          )}

          {activeView === 'entry' && (
            <DataEntryView
              fiscalYear={fiscalYear}
              records={currentYearData.records}
              incidents={currentYearData.incidents}
              qualityLogs={currentYearData.qualityLogs}
              kpiDefinitions={kpiDefinitions}
              initialSubTab={entrySubTab}
              onUpdateRecord={handleUpdateRecord}
              onAddIncident={handleAddIncident}
              onUpdateIncident={handleUpdateIncident}
              onDeleteIncident={handleDeleteIncident}
              onAddQualityLog={handleAddQualityLog}
              onUpdateQualityLog={handleUpdateQualityLog}
              onDeleteQualityLog={handleDeleteQualityLog}
              onUpdateKpiDefinitions={setKpiDefinitions}
              isGoogleConnected={!needsAuth && !!user}
              hasSpreadsheet={!!connectedSpreadsheetId}
              onRequestSyncToSheet={requestSyncToSpreadsheet}
            />
          )}

          {activeView === 'summary' && (
            <MonthlySummaryPrintView
              fiscalYear={fiscalYear}
              records={currentYearData.records}
              incidents={currentYearData.incidents}
              qualityLogs={currentYearData.qualityLogs}
              kpiDefinitions={kpiDefinitions}
            />
          )}

          {activeView === 'workspace' && (
            <WorkspaceLookerView
              user={user}
              needsAuth={needsAuth}
              isSigningIn={isSigningIn}
              onGoogleLogin={handleGoogleLogin}
              onLogout={handleLogout}
              fiscalYear={fiscalYear}
              driveFolders={driveFolders}
              driveSheets={driveSheets}
              selectedFolderId={selectedFolderId}
              onSelectFolderId={setSelectedFolderId}
              connectedSpreadsheetId={connectedSpreadsheetId}
              connectedSpreadsheetTitle={connectedSpreadsheetTitle}
              connectedSpreadsheetUrl={connectedSpreadsheetUrl}
              isBusy={isBusy}
              onRefreshDrive={() => refreshDriveList()}
              onCreateDriveFolder={requestCreateFolder}
              onCreateFiscalSpreadsheet={requestCreateFiscalSpreadsheet}
              onLoadSpreadsheet={handleLoadSpreadsheet}
              onSyncToSpreadsheet={requestSyncToSpreadsheet}
              onExportCsvBackupToDrive={requestExportCsvToDrive}
              onDownloadLocalCsv={handleDownloadLocalCsv}
              onDownloadExcel={handleDownloadExcel}
              onResetYearToBlank={requestResetYearToBlank}
            />
          )}
        </main>
      </div>

      {/* Mandatory Confirmation Modal for Workspace Mutations */}
      <ConfirmMutationModal
        pending={pendingConfirm}
        onClose={() => setPendingConfirm(null)}
      />
    </div>
  );
}
