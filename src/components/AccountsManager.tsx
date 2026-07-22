import React, { useState, useEffect, useMemo } from 'react';
import { Account, Transaction } from '../types';
import { fetchAccounts, createAccount, deleteAccount, updateAccount } from '../api';
import { Building2, Wallet, PlusCircle, Loader2, Landmark, Trash2, Edit2 } from 'lucide-react';
import { format } from 'date-fns';
import { ConfirmDialog } from './ConfirmDialog';

export function AccountsManager({ 
  accessToken, 
  spreadsheetId, 
  transactions,
  onUnauthorized 
}: { 
  accessToken: string; 
  spreadsheetId: string; 
  transactions: Transaction[];
  onUnauthorized: () => void;
}) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [accountToEdit, setAccountToEdit] = useState<Account | null>(null);
  const [accountToDelete, setAccountToDelete] = useState<Account | null>(null);

  const handleDeleteAccount = async () => {
    if (!accountToDelete) return;
    try {
      await deleteAccount(accessToken, spreadsheetId, accountToDelete.id);
      await loadAccounts();
    } catch (e: any) {
      alert('حدث خطأ أثناء الحذف');
    }
  };

  const loadAccounts = async () => {
    setLoading(true);
    try {
      const data = await fetchAccounts(accessToken, spreadsheetId);
      setAccounts(data);
    } catch (e: any) {
      if (e.message === "Unauthorized") onUnauthorized();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAccounts();
  }, []);

  // Calculate current balances
  const accountsWithBalances = useMemo(() => {
    return accounts
      .filter(acc => acc.type !== 'عهدة' && !acc.name.includes('عهدة'))
      .map(acc => {
        // Find transactions related to this account
      // "مقبوضات" -> increase balance
      // "مدفوعات" -> decrease balance
      // "تحويل" -> depends if it's the source or destination. 
      // For simplicity in current data model, we assumed 'account' is the primary account for the transaction.
      // If it's a transfer, we'd need fromAccount and toAccount. Currently we only have 'account' field.
      // So 'مقبوضات' -> +, 'مدفوعات' -> -, 'تحويل' with category 'إيداع' or 'وارد' -> +, 'سحب' or 'منصرف' -> -
      let currentBalance = acc.openingBalance;
      
      transactions.forEach(t => {
        if (t.account === acc.name) {
          if (t.type === 'مقبوضات') {
            currentBalance += t.amount;
          } else if (t.type === 'مدفوعات') {
            currentBalance -= t.amount;
          } else if (t.type === 'تحويل') {
            if (t.category.includes('إيداع') || t.category.includes('وارد')) {
              currentBalance += t.amount;
            } else if (t.category.includes('سحب') || t.category.includes('منصرف') || t.category.includes('صادر')) {
              currentBalance -= t.amount;
            } else {
              // Default to decrease if it's a generic transfer out of this account
              currentBalance -= t.amount;
            }
          }
        }
      });
      return { ...acc, currentBalance };
    });
  }, [accounts, transactions]);

  const totalBalance = accountsWithBalances.reduce((sum, acc) => sum + acc.currentBalance, 0);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-slate-800">إدارة الخزائن والحسابات</h2>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="flex items-center bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
        >
          <PlusCircle className="w-5 h-5 ml-2" />
          إضافة حساب جديد
        </button>
      </div>

      {(showAddForm || accountToEdit) && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
          <h3 className="text-lg font-bold text-slate-800 mb-4">{accountToEdit ? 'تعديل الحساب' : 'إضافة حساب / خزينة جديدة'}</h3>
          <AccountForm 
            accessToken={accessToken} 
            spreadsheetId={spreadsheetId} 
            initialData={accountToEdit}
            onSuccess={() => {
              setShowAddForm(false);
              setAccountToEdit(null);
              loadAccounts();
            }}
            onCancel={() => {
              setShowAddForm(false);
              setAccountToEdit(null);
            }}
          />
        </div>
      )}

      {loading ? (
        <div className="flex justify-center p-12">
          <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
        </div>
      ) : accounts.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center text-slate-500">
          <Building2 className="w-16 h-16 mx-auto mb-4 text-slate-300" />
          <h3 className="text-xl font-bold text-slate-800 mb-2">لا توجد حسابات مسجلة</h3>
          <p>قم بإضافة أول خزينة أو حساب بنكي للبدء بتتبع الأرصدة.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {accountsWithBalances.map(acc => (
            <div key={acc.id} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
              <div className={`p-4 border-b border-slate-100 flex items-center justify-between ${
                acc.type === 'بنك' ? 'bg-blue-50/50' : 
                acc.type === 'خزينة' ? 'bg-emerald-50/50' : 'bg-slate-50/50'
              }`}>
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    acc.type === 'بنك' ? 'bg-blue-100 text-blue-600' : 
                    acc.type === 'خزينة' ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-200 text-slate-600'
                  }`}>
                    {acc.type === 'بنك' ? <Landmark className="w-5 h-5" /> : <Wallet className="w-5 h-5" />}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800">{acc.name}</h3>
                    <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-500">
                      {acc.type}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setAccountToEdit(acc)}
                    className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                    title="تعديل الحساب"
                  >
                    <Edit2 className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => setAccountToDelete(acc)}
                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                    title="حذف الحساب"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <div className="p-4 flex-1 space-y-3">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-500">الرصيد الافتتاحي</span>
                  <span className="font-medium text-slate-700">{acc.openingBalance.toLocaleString()} ج.م</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-500">التاريخ الافتتاحي</span>
                  <span className="text-slate-700">{acc.balanceDate}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-500">الحد الأدنى للرصيد</span>
                  <span className="font-medium text-amber-600">{(acc.minThreshold || 0).toLocaleString()} ج.م</span>
                </div>
                <div className="pt-3 border-t border-slate-100">
                  <div className="flex justify-between items-center">
                    <span className="font-medium text-slate-700">الرصيد الحالي</span>
                    <span className={`font-bold text-lg ${acc.currentBalance < (acc.minThreshold || 0) ? 'text-rose-600' : (acc.currentBalance >= 0 ? 'text-emerald-600' : 'text-rose-600')}`}>
                      {acc.currentBalance.toLocaleString()} ج.م
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
          
          <div className="bg-indigo-600 rounded-xl shadow-sm text-white p-6 flex flex-col justify-center items-center text-center">
            <h3 className="text-indigo-100 font-medium mb-2">إجمالي الأرصدة الحالية</h3>
            <div className="text-3xl font-bold">{totalBalance.toLocaleString()} ج.م</div>
            <p className="text-indigo-200 text-sm mt-4">مجموع أرصدة جميع الخزائن والبنوك والعهد</p>
          </div>
        </div>
      )}
      
      <ConfirmDialog
        isOpen={!!accountToDelete}
        title="تأكيد حذف الحساب"
        message={`هل أنت متأكد من حذف حساب "${accountToDelete?.name}"؟ لا يمكن التراجع عن هذا الإجراء.`}
        confirmText="حذف"
        onConfirm={handleDeleteAccount}
        onCancel={() => setAccountToDelete(null)}
      />
    </div>
  );
}

function AccountForm({ accessToken, spreadsheetId, onSuccess, onCancel, initialData }: { accessToken: string; spreadsheetId: string; onSuccess: () => void; onCancel: () => void; initialData?: Account | null }) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: initialData?.name || '',
    type: initialData?.type || 'خزينة',
    openingBalance: initialData?.openingBalance !== undefined ? String(initialData.openingBalance) : '',
    balanceDate: initialData?.balanceDate || format(new Date(), 'yyyy-MM-dd'),
    minThreshold: initialData?.minThreshold !== undefined ? String(initialData.minThreshold) : ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) return;
    
    setLoading(true);
    try {
      if (initialData) {
        await updateAccount(accessToken, spreadsheetId, {
          ...initialData,
          name: formData.name,
          type: formData.type,
          openingBalance: Number(formData.openingBalance) || 0,
          balanceDate: formData.balanceDate,
          minThreshold: Number(formData.minThreshold) || 0
        });
      } else {
        await createAccount(accessToken, spreadsheetId, {
          name: formData.name,
          type: formData.type,
          openingBalance: Number(formData.openingBalance) || 0,
          balanceDate: formData.balanceDate,
          minThreshold: Number(formData.minThreshold) || 0
        });
      }
      onSuccess();
    } catch (err) {
      console.error(err);
      alert('حدث خطأ أثناء الحفظ');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">اسم الحساب / الخزينة</label>
          <input 
            type="text" 
            required 
            className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500"
            value={formData.name}
            onChange={(e) => setFormData({...formData, name: e.target.value})}
            placeholder="مثال: الخزينة الرئيسية، بنك الأهلي، عهدة علي..."
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">النوع</label>
          <select 
            className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500 bg-white"
            value={formData.type}
            onChange={(e) => setFormData({...formData, type: e.target.value})}
          >
            <option value="خزينة">خزينة نقدية</option>
            <option value="بنك">حساب بنكي</option>
            <option value="عهدة">عهدة نقدية</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">الرصيد الافتتاحي (ج.م)</label>
          <input 
            type="number" 
            step="0.01"
            className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500"
            value={formData.openingBalance}
            onChange={(e) => setFormData({...formData, openingBalance: e.target.value})}
            placeholder="0.00"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">تاريخ الرصيد الافتتاحي</label>
          <input 
            type="date" 
            required 
            className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500"
            value={formData.balanceDate}
            onChange={(e) => setFormData({...formData, balanceDate: e.target.value})}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">الحد الأدنى للرصيد (للتنبيه)</label>
          <input 
            type="number" 
            step="0.01"
            className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500"
            value={formData.minThreshold}
            onChange={(e) => setFormData({...formData, minThreshold: e.target.value})}
            placeholder="0.00"
          />
        </div>
      </div>
      <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 font-medium transition-colors"
        >
          إلغاء
        </button>
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium transition-colors flex items-center disabled:opacity-50"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin ml-2" /> : null}
          إضافة الحساب
        </button>
      </div>
    </form>
  );
}
