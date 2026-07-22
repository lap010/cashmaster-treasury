/// <reference types="vite/client" />
import React, { useState, useEffect } from "react";
import { GoogleOAuthProvider, useGoogleLogin } from "@react-oauth/google";
import { 
  LogOut, 
  FileSpreadsheet, 
  Settings as SettingsIcon, 
  Wallet, 
  Loader2, 
  LayoutDashboard, 
  ListOrdered,
  PlusCircle,
  Building2,
  RefreshCcw,
  Menu,
  X,
  CreditCard,
  ArrowLeftRight,
  LockKeyhole,
  FileText,
  Bell,
  Trash2,
  AlertTriangle
} from "lucide-react";
import { TransactionForm } from "./components/TransactionForm";
import { Dashboard } from "./components/Dashboard";
import { TransactionsList } from "./components/TransactionsList";
import { AccountsManager } from "./components/AccountsManager";
import { CustodiesManager } from "./components/CustodiesManager";
import { ChequesManager } from "./components/ChequesManager";
import { TransfersManager } from "./components/TransfersManager";
import { ClosingsManager } from "./components/ClosingsManager";
import { Reports } from "./components/Reports";
import { fetchTransactions, fetchAccounts, fetchCheques, clearAllData, fetchPermissions } from "./api";
import { Settings } from "./components/Settings";
import { Transaction, TabType, Account, Cheque } from "./types";
import { isBefore, addDays, startOfDay, parseISO } from "date-fns";

import { Component, ErrorInfo, ReactNode } from "react";

class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean, error: Error | null }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-rose-50 flex items-center justify-center p-4" dir="rtl">
          <div className="bg-white p-8 rounded-xl shadow-lg max-w-lg w-full text-center">
            <h1 className="text-2xl font-bold text-rose-600 mb-4">حدث خطأ غير متوقع</h1>
            <p className="text-slate-600 mb-4">نعتذر، لقد واجه النظام خطأ أثناء التشغيل.</p>
            <pre className="bg-slate-100 p-4 rounded text-left text-xs text-rose-500 overflow-auto max-h-40 mb-4">
              {this.state.error?.toString()}
            </pre>
            <button
              onClick={() => window.location.reload()}
              className="bg-rose-600 text-white px-6 py-2 rounded-lg font-bold hover:bg-rose-700"
            >
              إعادة تحميل الصفحة
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";

export default function App() {
  if (!CLIENT_ID) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-xl shadow-sm border border-rose-200 max-w-md text-center">
          <div className="text-rose-500 mb-4 flex justify-center">
            <LockKeyhole className="w-12 h-12" />
          </div>
          <h1 className="text-xl font-bold text-slate-800 mb-2">إعدادات ناقصة</h1>
          <p className="text-slate-600 mb-4">
            يرجى إضافة <code>VITE_GOOGLE_CLIENT_ID</code> في إعدادات التطبيق (Secrets) للمتابعة.
          </p>
          <p className="text-sm text-slate-500">
            تم حذف المشروع القديم، يجب إنشاء مشروع جديد في Google Cloud ووضع Client ID الخاص به هنا.
          </p>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>\n    <GoogleOAuthProvider clientId={CLIENT_ID}>
      <MainApp />
    </GoogleOAuthProvider>\n    </ErrorBoundary>
  );
}

function MainApp() {
  const [accessToken, setAccessToken] = useState<string | null>(localStorage.getItem("google_access_token"));
  const [spreadsheetId, setSpreadsheetId] = useState<string | null>(localStorage.getItem("treasury_spreadsheet_id"));
  const [isInitializing, setIsInitializing] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(localStorage.getItem("user_email"));
  const [initError, setInitError] = useState<string | null>(null);
  
  const login = useGoogleLogin({
    onSuccess: async (codeResponse) => {
      setAccessToken(codeResponse.access_token);
      localStorage.setItem("google_access_token", codeResponse.access_token);
      
      // Fetch user info
      try {
        const userInfoResponse = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${codeResponse.access_token}` },
        });
        const userInfo = await userInfoResponse.json();
        if (userInfo.email) {
          setUserEmail(userInfo.email);
          localStorage.setItem("user_email", userInfo.email);
        }
      } catch (err) {
        console.error("Failed to fetch user email", err);
      }
    },
    scope: "https://www.googleapis.com/auth/spreadsheets https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/userinfo.email",
    flow: "implicit",
    prompt: "consent",
  });

  const handleLogout = () => {
    setAccessToken(null);
    setSpreadsheetId(null);
    localStorage.removeItem("google_access_token");
    localStorage.removeItem("treasury_spreadsheet_id");
    setUserEmail(null);
    localStorage.removeItem("user_email");
  };

  useEffect(() => {
    if (accessToken) {
      initSheet();
    }
  }, [accessToken]);

  const initSheet = async () => {
    setIsInitializing(true);
    setInitError(null);
    try {
      const res = await fetch("/api/init", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ spreadsheetId: localStorage.getItem("treasury_spreadsheet_id") }),
      });
      if (res.ok) {
        const data = await res.json();
        setSpreadsheetId(data.spreadsheetId);
        localStorage.setItem("treasury_spreadsheet_id", data.spreadsheetId);
      } else {
        if (res.status === 401) { setInitError("فشل التحقق: لم يتم منح الصلاحيات المطلوبة. إذا لم تظهر لك مربعات الاختيار أثناء تسجيل الدخول، يرجى الذهاب إلى إعدادات حساب Google الخاص بك (الأمان -> الاتصالات مع تطبيقات خارجية)، وحذف التطبيق، ثم المحاولة مرة أخرى. تأكد أيضاً من إضافة صلاحيات Sheets و Drive في Google Cloud Console."); } else { const err = await res.json(); setInitError(err.error || "Unknown error"); }
      }
    } catch (e) {
      console.error(e);
      setInitError(e.message);
    } finally {
      setIsInitializing(false);
    }
  };

  if (!accessToken) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4" dir="rtl">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-200">
          <div className="bg-indigo-600 p-8 text-center">
            <Wallet className="w-16 h-16 text-white mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-white mb-2">إدارة الخزينة المتقدمة</h1>
            <p className="text-indigo-100">نظام متكامل لإدارة الصناديق، البنوك، العهد، والتحويلات المربوطة بجداول بيانات جوجل.</p>
          </div>
          <div className="p-8 text-center">
            <button
              onClick={() => login()}
              className="flex items-center justify-center w-full bg-white border border-slate-300 text-slate-700 font-medium py-3 px-4 rounded-xl hover:bg-slate-50 transition-colors shadow-sm"
            >
              <img src="https://www.svgrepo.com/show/475656/google-color.svg" className="w-5 h-5 ml-3" alt="Google" />
              تسجيل الدخول بحساب Google
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4" dir="rtl">
        <Loader2 className="w-10 h-10 text-indigo-600 animate-spin mb-4" />
        <p className="text-slate-600 font-medium">جاري إعداد وتهيئة النظام...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans" dir="rtl">
      { (spreadsheetId && !initError) ? (
        <AppShell 
          accessToken={accessToken} 
          spreadsheetId={spreadsheetId} 
          onLogout={handleLogout} 
        />
      ) : (
        <div className="text-center py-12">
          <p className="text-red-600">حدث خطأ أثناء إعداد النظام.</p>
          {initError && (
            <div className="mt-2 text-sm text-red-600 bg-red-50 p-4 rounded-lg text-right border border-red-200">
              <p className="font-bold mb-2">فشل التحقق من الصلاحيات</p>
              <p className="mb-2">لم يتم منح التطبيق صلاحيات قراءة وتعديل جداول البيانات (Google Sheets).</p>
              <ul className="list-disc list-inside mb-4 space-y-1">
                <li>إذا لم تظهر لك مربعات الاختيار أثناء تسجيل الدخول، فهذا يعني أنك قد منحت التطبيق صلاحيات جزئية مسبقاً.</li>
                <li>يجب عليك إزالة التطبيق من حسابك للبدء من جديد.</li>
              </ul>
              <a 
                href="https://myaccount.google.com/connections" 
                target="_blank" 
                rel="noreferrer"
                className="inline-block bg-white text-red-600 px-4 py-2 rounded border border-red-200 hover:bg-red-50 transition-colors font-medium mb-4"
              >
                1. اضغط هنا لإدارة تطبيقات Google واحذف هذا التطبيق
              </a>
              <p>2. بعد حذفه، ارجع واضغط على "تسجيل الخروج وإعادة الدخول".</p>
            </div>
          )}
          <div className="mt-4 flex flex-col gap-2 items-center"><button onClick={initSheet} className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700">إعادة المحاولة</button><button onClick={handleLogout} className="px-4 py-2 bg-slate-200 text-slate-700 rounded hover:bg-slate-300">تسجيل الخروج و اعادة الدخول</button></div>
        </div>
      )}
    </div>
  );
}

const TAB_TITLES = {
  dashboard: 'لوحة المؤشرات',
  transactions: 'دفتر اليومية (مقبوضات / مدفوعات)',
  accounts: 'الخزينة والبنوك',
  custodies: 'إدارة العهد',
  cheques: 'إدارة الشيكات',
  transfers: 'التحويلات',
  closings: 'الإقفالات اليومية والتسويات',
  reports: 'التقارير المالية',
  settings: 'الإعدادات'
};

function AppShell({ accessToken, spreadsheetId, onLogout }: { accessToken: string; spreadsheetId: string; onLogout: () => void }) {
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [allowedTabs, setAllowedTabs] = useState<string[]>(['dashboard', 'transactions', 'accounts', 'cheques', 'transfers', 'closings', 'custodies', 'reports', 'settings']);
  
  // Ensure active tab is allowed
  useEffect(() => {
    if (!allowedTabs.includes(activeTab) && allowedTabs.length > 0) {
      setActiveTab(allowedTabs[0] as any);
    }
  }, [activeTab, allowedTabs]);
  // -------------------------

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [cheques, setCheques] = useState<Cheque[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  
  const loadData = async () => {
    setLoading(true);
    try {
      const [txData, accountsData, chequesData, permissions] = await Promise.all([
        fetchTransactions(accessToken, spreadsheetId),
        fetchAccounts(accessToken, spreadsheetId),
        fetchCheques(accessToken, spreadsheetId),
        fetchPermissions(accessToken, spreadsheetId)
      ]);
      
      const email = localStorage.getItem("user_email");
      const userPerms = permissions.find((p: any) => p.email === email);
      if (userPerms && userPerms.tabs.length > 0) {
        setAllowedTabs([...userPerms.tabs, 'settings']);
      } else if (permissions.length > 0) {
         // If there are permissions defined but user is not in list, they get NO access.
         setAllowedTabs([]);
      }

      setTransactions(txData.reverse()); // Show newest first
      setAccounts(accountsData);
      setCheques(chequesData);
    } catch (e: any) {
      if (e.message === "Unauthorized") onLogout();
    } finally {
      setLoading(false);
    }
  };

  const today = startOfDay(new Date());
  const threeDaysFromNow = addDays(today, 3);
  
  const dueCheques = cheques.filter(cheque => {
    if (cheque.status !== 'تحت التحصيل') return false;
    const dueDate = parseISO(cheque.dueDate);
    return isBefore(dueDate, threeDaysFromNow);
  });

  useEffect(() => {
    loadData();
  }, []);

  const NavItem = ({ tab, icon, label }: { tab: TabType; icon: React.ReactNode; label: string }) => (
    <button
      onClick={() => { setActiveTab(tab); setIsMobileMenuOpen(false); }}
      className={`flex items-center w-full px-4 py-3 rounded-lg font-medium transition-colors ${
        activeTab === tab 
          ? 'bg-indigo-50 text-indigo-700' 
          : 'text-slate-600 hover:bg-slate-100'
      }`}
    >
      <div className="ml-3 shrink-0">{icon}</div>
      <span className="truncate">{label}</span>
    </button>
  );

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 right-0 z-50 w-64 bg-white border-l border-slate-200 transform transition-transform duration-200 ease-in-out lg:translate-x-0 lg:static ${isMobileMenuOpen ? 'translate-x-0' : 'translate-x-full'}`}>
        <div className="h-full flex flex-col">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center">
              <Wallet className="w-8 h-8 text-indigo-600 ml-2" />
              <span className="text-xl font-bold text-slate-900">برنامج كاش برو لإدارة الخزينة</span>
            </div>
            <div className="px-4 py-2 mt-2 bg-slate-100 text-slate-700 text-xs rounded-lg truncate" dir="ltr">{localStorage.getItem("user_email")}</div>
            <button className="lg:hidden text-slate-500" onClick={() => setIsMobileMenuOpen(false)}>
              <X className="w-6 h-6" />
            </button>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 space-y-1">
            {allowedTabs.includes('dashboard') && <NavItem tab="dashboard" icon={<LayoutDashboard className="w-5 h-5" />} label="لوحة المؤشرات" />}
            {allowedTabs.includes('transactions') && <NavItem tab="transactions" icon={<ListOrdered className="w-5 h-5" />} label="دفتر اليومية" />}
            {allowedTabs.includes('accounts') && <NavItem tab="accounts" icon={<Building2 className="w-5 h-5" />} label="الخزينة والبنوك" />}
            {allowedTabs.includes('custodies') && <NavItem tab="custodies" icon={<Wallet className="w-5 h-5" />} label="إدارة العهد" />}
            {allowedTabs.includes('cheques') && <NavItem tab="cheques" icon={<CreditCard className="w-5 h-5" />} label="الشيكات" />}
            {allowedTabs.includes('transfers') && <NavItem tab="transfers" icon={<ArrowLeftRight className="w-5 h-5" />} label="التحويلات" />}
            {allowedTabs.includes('closings') && <NavItem tab="closings" icon={<LockKeyhole className="w-5 h-5" />} label="الإقفالات" />}
            {allowedTabs.includes('reports') && <NavItem tab="reports" icon={<FileText className="w-5 h-5" />} label="التقارير" />}
            {allowedTabs.includes('settings') && <NavItem tab="settings" icon={<SettingsIcon className="w-5 h-5" />} label="الإعدادات" />}
            
            <div className="pt-4 mt-4 border-t border-slate-200">
              <p className="px-4 text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">إجراءات سريعة</p>
              <button
                onClick={() => { setShowAddForm(true); setIsMobileMenuOpen(false); }}
                className="flex items-center w-full px-4 py-3 rounded-lg font-medium bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
              >
                <PlusCircle className="w-5 h-5 ml-3" />
                تسجيل حركة
              </button>
            </div>
          </div>

          <div className="p-4 border-t border-slate-200 space-y-2">
            <a
              href={`https://docs.google.com/spreadsheets/d/${spreadsheetId}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center w-full px-4 py-2 rounded-lg font-medium text-slate-600 hover:bg-slate-100 transition-colors text-sm"
            >
              <FileSpreadsheet className="w-5 h-5 ml-3" />
              قاعدة البيانات (Sheets)
            </a>
            
            <button
              onClick={onLogout}
              className="flex items-center w-full px-4 py-2 rounded-lg font-medium text-slate-600 hover:bg-slate-100 transition-colors text-sm"
            >
              <LogOut className="w-5 h-5 ml-3" />
              تسجيل الخروج
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        <header className="bg-white border-b border-slate-200 h-16 flex items-center justify-between px-4 lg:px-8 shrink-0">
          <div className="flex items-center">
            <button className="lg:hidden text-slate-500 mr-2" onClick={() => setIsMobileMenuOpen(true)}>
              <Menu className="w-6 h-6" />
            </button>
            <h1 className="text-xl font-bold text-slate-800">
              {TAB_TITLES[activeTab]}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-2 text-slate-500 hover:bg-slate-100 rounded-full transition-colors relative"
                title="الإشعارات"
              >
                <Bell className="w-5 h-5" />
                {dueCheques.length > 0 && (
                  <span className="absolute top-1 right-1 flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500"></span>
                  </span>
                )}
              </button>
              
              {showNotifications && (
                <div className="absolute left-0 mt-2 w-80 bg-white rounded-xl shadow-lg border border-slate-200 z-50 overflow-hidden">
                  <div className="p-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
                    <h3 className="font-bold text-slate-800">إشعارات الشيكات</h3>
                    <span className="bg-indigo-100 text-indigo-700 py-1 px-2 rounded-full text-xs font-bold">
                      {dueCheques.length}
                    </span>
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {dueCheques.length > 0 ? (
                      <div className="divide-y divide-slate-100">
                        {dueCheques.map(cheque => (
                          <div 
                            key={cheque.id} 
                            className="p-4 hover:bg-slate-50 transition-colors cursor-pointer"
                            onClick={() => {
                              setActiveTab('cheques');
                              setShowNotifications(false);
                            }}
                          >
                            <div className="flex justify-between items-start mb-1">
                              <span className="font-semibold text-slate-800 text-sm">{cheque.bank}</span>
                              <span className="font-bold text-rose-600 text-sm">
                                {cheque.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 mb-1">شيك رقم: {cheque.chequeNumber}</p>
                            <div className="flex justify-between items-center mt-2">
                              <span className="text-xs font-medium text-slate-600 bg-slate-100 px-2 py-1 rounded">
                                استحقاق: {cheque.dueDate}
                              </span>
                              <span className="text-xs font-medium text-amber-600 bg-amber-50 px-2 py-1 rounded">
                                {cheque.type}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-8 text-center text-slate-500">
                        <Bell className="w-8 h-8 mx-auto mb-2 opacity-20" />
                        <p className="text-sm">لا توجد شيكات مستحقة قريباً</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <button 
              onClick={loadData}
              className="p-2 text-slate-500 hover:bg-slate-100 rounded-full transition-colors"
              title="تحديث البيانات"
            >
              <RefreshCcw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 lg:p-8">
          {showAddForm ? (
            <div className="max-w-4xl mx-auto">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-slate-800">إضافة حركة جديدة (إيرادات / مصروفات / وغيرها)</h2>
                <button onClick={() => setShowAddForm(false)} className="text-slate-500 hover:text-slate-700">العودة</button>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <TransactionForm
                  accessToken={accessToken}
                  spreadsheetId={spreadsheetId}
                  accounts={accounts}
                  onSuccess={() => {
                    setShowAddForm(false);
                    loadData();
                  }}
                  onCancel={() => setShowAddForm(false)}
                />
              </div>
            </div>
          ) : (
            <div className="h-full">
              {allowedTabs.length === 0 && (
                <div className="flex flex-col items-center justify-center h-full text-slate-500">
                  <AlertTriangle size={48} className="mb-4 text-red-400" />
                  <h2 className="text-xl font-bold text-slate-700 mb-2">غير مصرح لك</h2>
                  <p>ليس لديك صلاحيات للوصول إلى أي شاشة في هذا التطبيق.</p>
                </div>
              )}
              {allowedTabs.includes('dashboard') && activeTab === 'dashboard' && <Dashboard transactions={transactions} accounts={accounts} />}
              {activeTab === 'transactions' && <TransactionsList transactions={transactions} />}
              
              {activeTab === 'accounts' && (
                <AccountsManager 
                  accessToken={accessToken} 
                  spreadsheetId={spreadsheetId} 
                  transactions={transactions}
                  onUnauthorized={onLogout}
                />
              )}
              {activeTab === 'cheques' && (
                <ChequesManager 
                  accessToken={accessToken} 
                  spreadsheetId={spreadsheetId} 
                  accounts={accounts}
                  onUnauthorized={onLogout}
                />
              )}
              {activeTab === 'transfers' && (
                <TransfersManager 
                  accessToken={accessToken} 
                  spreadsheetId={spreadsheetId} 
                  accounts={accounts}
                  onUnauthorized={onLogout}
                />
              )}
              {activeTab === 'closings' && (
                <ClosingsManager 
                  accessToken={accessToken} 
                  spreadsheetId={spreadsheetId} 
                  accounts={accounts}
                  onUnauthorized={onLogout}
                />
              )}
              {activeTab === 'custodies' && (
                <CustodiesManager 
                  accessToken={accessToken} 
                  spreadsheetId={spreadsheetId} 
                  accounts={accounts}
                  transactions={transactions}
                  onDataChanged={loadData}
                  onUnauthorized={onLogout}
                />
              )}
              {activeTab === 'reports' && (
                <Reports 
                  transactions={transactions} 
                  accounts={accounts}
                  accessToken={accessToken}
                  spreadsheetId={spreadsheetId}
                  onDataChanged={loadData}
                />
              )}
              {activeTab === 'settings' && (
                <Settings
                  accessToken={accessToken}
                  spreadsheetId={spreadsheetId}
                  onUnauthorized={onLogout}
                  onDataRestored={loadData}
                  transactions={transactions}
                  accounts={accounts}
                  cheques={cheques}
                />
              )}
            </div>
          )}
        </main>
      </div>

      {/* Mobile Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/50 z-40 lg:hidden" 
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}
      
    </div>
  );
}

function EmptyState({ icon, title }: { icon: any, title: string }) {
  const Icon = icon.type;
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-16 text-center text-slate-500">
      <Icon className="w-20 h-20 mx-auto mb-6 text-indigo-200" />
      <h3 className="text-2xl font-bold text-slate-800 mb-2">{title}</h3>
      <p className="text-lg">هذه الوحدة قيد التطوير وسيتم إطلاقها قريباً لتوفير إدارة متكاملة.</p>
    </div>
  );
}

