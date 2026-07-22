import React, { useState, useEffect } from 'react';
import { Settings as SettingsIcon, Save, Trash2, Download, Upload, AlertTriangle, PlusCircle } from 'lucide-react';
import { fetchPermissions, createPermission, deletePermission, restoreData, clearAllData } from '../api';
import { Permission, Transaction, Account, Cheque, Transfer, Closing } from '../types';

interface SettingsProps {
  accessToken: string;
  spreadsheetId: string;
  onUnauthorized: () => void;
  onDataRestored: () => void;
  transactions: Transaction[];
  accounts: Account[];
  cheques: Cheque[];
}

const TAB_OPTIONS = [
  { id: 'dashboard', label: 'اللوحة الرئيسية' },
  { id: 'transactions', label: 'دفتر اليومية' },
  { id: 'accounts', label: 'الخزينة والبنوك' },
  { id: 'custodies', label: 'إدارة العهد' },
  { id: 'cheques', label: 'إدارة الشيكات' },
  { id: 'transfers', label: 'التحويلات' },
  { id: 'closings', label: 'الإقفالات اليومية والتسويات' },
  { id: 'reports', label: 'التقارير المالية' },
  { id: 'settings', label: 'الإعدادات' }
];

export function Settings({ accessToken, spreadsheetId, onUnauthorized, onDataRestored, transactions, accounts, cheques }: SettingsProps) {
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [newEmail, setNewEmail] = useState('');
  const [newTabs, setNewTabs] = useState<string[]>([]);
  
  const [isClearModalOpen, setIsClearModalOpen] = useState(false);
  const [clearType, setClearType] = useState<"transactions" | "all">("all");
  const [isClearing, setIsClearing] = useState(false);
  const [clearPassword, setClearPassword] = useState('');

  const [isRestoring, setIsRestoring] = useState(false);

  useEffect(() => {
    loadPermissions();
  }, []);

  const loadPermissions = async () => {
    try {
      setLoading(true);
      const data = await fetchPermissions(accessToken, spreadsheetId);
      setPermissions(data);
    } catch (e: any) {
      if (e.message === "Unauthorized") onUnauthorized();
    } finally {
      setLoading(false);
    }
  };

  const handleAddPermission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail || newTabs.length === 0) {
      alert("الرجاء إدخال البريد الإلكتروني واختيار صلاحية واحدة على الأقل");
      return;
    }
    
    try {
      await createPermission(accessToken, spreadsheetId, { email: newEmail, tabs: newTabs });
      setNewEmail('');
      setNewTabs([]);
      loadPermissions();
    } catch (e: any) {
      if (e.message === "Unauthorized") onUnauthorized();
      else alert("حدث خطأ أثناء إضافة الصلاحية");
    }
  };

  const handleDeletePermission = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذه الصلاحية؟')) return;
    try {
      await deletePermission(accessToken, spreadsheetId, id);
      loadPermissions();
    } catch (e: any) {
      if (e.message === "Unauthorized") onUnauthorized();
      else alert("حدث خطأ أثناء حذف الصلاحية");
    }
  };

  const toggleTab = (tabId: string) => {
    if (newTabs.includes(tabId)) {
      setNewTabs(newTabs.filter(t => t !== tabId));
    } else {
      setNewTabs([...newTabs, tabId]);
    }
  };

  const handleBackup = () => {
    const data = {
      transactions,
      accounts,
      cheques,
      // Fetch transfers and closings if needed, but for now we backup what we have in state
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup_treasury_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!confirm('سيتم استبدال جميع البيانات الحالية بالبيانات المستردة. هل أنت متأكد؟')) {
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        setIsRestoring(true);
        const data = JSON.parse(event.target?.result as string);
        await restoreData(accessToken, spreadsheetId, data);
        alert('تم استعادة البيانات بنجاح!');
        onDataRestored();
      } catch (err: any) {
        console.error(err);
        if (err.message === "Unauthorized") onUnauthorized();
        else alert('حدث خطأ أثناء استعادة البيانات: ملف غير صالح أو خطأ في الخادم.');
      } finally {
        setIsRestoring(false);
        e.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  const handleClearData = async () => {
    setIsClearing(true);
    try {
      await clearAllData(accessToken, spreadsheetId, clearPassword, clearType);
      setIsClearModalOpen(false);
      setClearPassword('');
      onDataRestored(); // Reload data
    } catch (e: any) {
      alert(e.message || "حدث خطأ أثناء مسح البيانات");
    } finally {
      setIsClearing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">الإعدادات</h2>
          <p className="text-slate-600">إدارة الصلاحيات والنسخ الاحتياطي</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Data Management Card */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 bg-slate-50">
            <h3 className="font-semibold text-slate-800">إدارة البيانات</h3>
          </div>
          <div className="p-6 space-y-6">
            <div className="flex flex-col gap-4">
              <button 
                onClick={handleBackup}
                className="flex items-center justify-center gap-2 w-full px-4 py-3 bg-indigo-50 text-indigo-700 rounded-lg hover:bg-indigo-100 transition-colors"
              >
                <Download size={20} />
                <span>نسخ احتياطي للبيانات (تنزيل JSON)</span>
              </button>

              <label className="flex items-center justify-center gap-2 w-full px-4 py-3 bg-emerald-50 text-emerald-700 rounded-lg hover:bg-emerald-100 transition-colors cursor-pointer">
                <Upload size={20} />
                <span>{isRestoring ? 'جاري الاستعادة...' : 'استعادة البيانات (رفع JSON)'}</span>
                <input type="file" accept=".json" className="hidden" onChange={handleRestore} disabled={isRestoring} />
              </label>

              <div className="pt-4 border-t border-slate-100">
                <button
                  onClick={() => { setClearType('transactions'); setIsClearModalOpen(true); }}
                  className="flex items-center justify-center gap-2 w-full p-4 bg-orange-50 text-orange-700 rounded-xl hover:bg-orange-100 transition-colors border border-orange-200 mb-3"
                >
                  <Trash2 size={20} />
                  <span>مسح جميع الحركات والأرصدة فقط</span>
                </button>
                <button
                  onClick={() => { setClearType('all'); setIsClearModalOpen(true); }}
                  className="flex items-center justify-center gap-2 w-full p-4 bg-red-50 text-red-700 rounded-xl hover:bg-red-100 transition-colors border border-red-200"
                >
                  <Trash2 size={20} />
                  <span>مسح جميع البيانات كاملة</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Permissions Management Card */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 bg-slate-50">
            <h3 className="font-semibold text-slate-800">إدارة صلاحيات المستخدمين</h3>
          </div>
          <div className="p-6">
            <form onSubmit={handleAddPermission} className="space-y-4 mb-8">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">البريد الإلكتروني (Google)</label>
                <input
                  type="email"
                  required
                  className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="user@gmail.com"
                  dir="ltr"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">الشاشات المسموحة</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {TAB_OPTIONS.map(tab => (
                    <label key={tab.id} className="flex items-center gap-2 p-2 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                      <input 
                        type="checkbox" 
                        className="rounded text-indigo-600 focus:ring-indigo-500"
                        checked={newTabs.includes(tab.id)}
                        onChange={() => toggleTab(tab.id)}
                      />
                      <span className="text-sm">{tab.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
              >
                <PlusCircle size={20} />
                <span>إضافة صلاحية</span>
              </button>
            </form>

            <div className="border-t border-slate-100 pt-4">
              <h4 className="font-medium text-slate-800 mb-4">المستخدمين الحاليين</h4>
              
              {loading ? (
                <div className="text-center py-4 text-slate-500">جاري التحميل...</div>
              ) : permissions.length === 0 ? (
                <div className="text-center py-4 text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-300">
                  لا يوجد صلاحيات مخصصة. كل المستخدمين لديهم الصلاحيات الافتراضية.
                </div>
              ) : (
                <div className="space-y-3">
                  {permissions.map((p, i) => (
                    <div key={i} className="p-3 border border-slate-200 rounded-lg flex flex-col sm:flex-row justify-between gap-3">
                      <div>
                        <div className="font-medium text-slate-800" dir="ltr">{p.email}</div>
                        <div className="text-xs text-slate-500 mt-1 flex flex-wrap gap-1">
                          {p.tabs.map(t => (
                            <span key={t} className="px-2 py-0.5 bg-slate-100 rounded-full">
                              {TAB_OPTIONS.find(opt => opt.id === t)?.label || t}
                            </span>
                          ))}
                        </div>
                      </div>
                      <button 
                        onClick={() => handleDeletePermission(p.id)}
                        className="text-red-500 hover:text-red-700 hover:bg-red-50 p-2 rounded-lg self-start sm:self-center"
                        title="حذف"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {isClearModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-red-50">
              <h3 className="font-bold text-red-700 flex items-center gap-2">
                <AlertTriangle size={20} />
                تحذير: مسح جميع البيانات
              </h3>
            </div>
            <div className="p-6">
              <p className="text-slate-600 mb-4">
                {clearType === 'transactions' ? 'أنت على وشك مسح جميع الحركات والأرصدة (العمليات، الشيكات، التحويلات). هذا الإجراء لا يمكن التراجع عنه.' : 'أنت على وشك مسح جميع البيانات كاملة بما في ذلك الحسابات والصلاحيات. هذا الإجراء لا يمكن التراجع عنه.'}
              </p>
              <div className="mb-6">
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  كلمة المرور لتأكيد المسح
                </label>
                <input
                  type="password"
                  className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500"
                  value={clearPassword}
                  onChange={(e) => setClearPassword(e.target.value)}
                  placeholder="أدخل كلمة المرور"
                  dir="ltr"
                />
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setIsClearModalOpen(false);
                    setClearPassword('');
                  }}
                  className="flex-1 px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors"
                >
                  إلغاء
                </button>
                <button
                  onClick={handleClearData}
                  disabled={!clearPassword || isClearing}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
                >
                  {isClearing ? 'جاري المسح...' : 'تأكيد المسح'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
