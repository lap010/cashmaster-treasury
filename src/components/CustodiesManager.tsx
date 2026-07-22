import React, { useState, useMemo, useEffect } from 'react';
import { Account, Transaction } from '../types';
import { createAccount, createTransfer, createTransaction } from '../api';
import { Wallet, PlusCircle, ArrowUpRight, ArrowDownRight, RefreshCcw, Loader2 } from 'lucide-react';
import { format } from 'date-fns';

export function CustodiesManager({ 
  accessToken, 
  spreadsheetId, 
  accounts,
  transactions,
  onDataChanged,
  onUnauthorized 
}: { 
  accessToken: string; 
  spreadsheetId: string;
  accounts: Account[];
  transactions: Transaction[];
  onDataChanged: () => void;
  onUnauthorized: () => void;
}) {
  const [showAddCustody, setShowAddCustody] = useState(false);
  const [showActionModal, setShowActionModal] = useState<string | null>(null);
  const [selectedCustody, setSelectedCustody] = useState<Account | null>(null);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    amount: '',
    reference: '',
    notes: '',
    date: format(new Date(), 'yyyy-MM-dd'),
    counterAccount: ''
  });

  // Calculate current balances
  const custodies = useMemo(() => {
    return accounts
      .filter(acc => acc.type === 'عهدة' || acc.name.includes('عهدة'))
      .map(acc => {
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
                currentBalance -= t.amount;
              }
            }
          }
        });
        return { ...acc, currentBalance };
      });
  }, [accounts, transactions]);

  const nonCustodyAccounts = useMemo(() => {
    return accounts.filter(acc => acc.type !== 'عهدة' && !acc.name.includes('عهدة'));
  }, [accounts]);

  useEffect(() => {
    if (nonCustodyAccounts.length > 0 && !formData.counterAccount) {
      setFormData(prev => ({ ...prev, counterAccount: nonCustodyAccounts[0].name }));
    }
  }, [nonCustodyAccounts]);

  const handleAddCustody = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) return;
    
    setLoading(true);
    try {
      await createAccount(accessToken, spreadsheetId, {
        name: `عهدة ${formData.name}`,
        type: 'عهدة',
        openingBalance: Number(formData.amount) || 0,
        balanceDate: formData.date,
      });
      setShowAddCustody(false);
      setFormData({ ...formData, name: '', amount: '' });
      onDataChanged();
    } catch (error: any) {
      if (error.message === "Unauthorized") onUnauthorized();
      alert('حدث خطأ أثناء حفظ العهدة');
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustody || !formData.amount) return;
    const amountNum = Number(formData.amount);
    if (isNaN(amountNum) || amountNum <= 0) return;

    setLoading(true);
    try {
      if (showActionModal === 'topup') {
        // Transfer from main account to custody
        await createTransfer(accessToken, spreadsheetId, {
          reference: formData.reference || `TRF-${Date.now().toString().slice(-6)}`,
          fromAccount: formData.counterAccount,
          toAccount: selectedCustody.name,
          amount: amountNum,
          date: formData.date,
          notes: formData.notes || `صرف عهدة`,
          executor: 'النظام'
        });
      } else if (showActionModal === 'refund') {
        // Transfer from custody to main account
        await createTransfer(accessToken, spreadsheetId, {
          reference: formData.reference || `TRF-${Date.now().toString().slice(-6)}`,
          fromAccount: selectedCustody.name,
          toAccount: formData.counterAccount,
          amount: amountNum,
          date: formData.date,
          notes: formData.notes || `استرداد عهدة`,
          executor: 'النظام'
        });
      } else if (showActionModal === 'expense') {
        // Add expense transaction for the custody
        await createTransaction(accessToken, spreadsheetId, {
          date: formData.date,
          type: 'مدفوعات',
          method: 'نقدي',
          account: selectedCustody.name,
          category: formData.counterAccount || 'مصروفات متنوعة', // reusing counterAccount for category
          amount: amountNum,
          reference: formData.reference,
          description: formData.notes || `تسوية مصروفات عهدة`,
          notes: formData.notes
        });
      }
      
      setShowActionModal(null);
      setSelectedCustody(null);
      setFormData({ ...formData, amount: '', reference: '', notes: '' });
      onDataChanged();
    } catch (error: any) {
      if (error.message === "Unauthorized") onUnauthorized();
      alert('حدث خطأ أثناء تنفيذ العملية');
    } finally {
      setLoading(false);
    }
  };

  const openModal = (action: string, custody: Account) => {
    setSelectedCustody(custody);
    setShowActionModal(action);
    setFormData(prev => ({ 
      ...prev, 
      amount: '', 
      notes: '', 
      reference: '',
      counterAccount: action === 'expense' ? '' : (nonCustodyAccounts[0]?.name || '')
    }));
  };

  const totalCustodyBalance = custodies.reduce((sum, acc) => sum + (acc.currentBalance || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">إدارة العهد</h2>
          <p className="text-slate-500">إجمالي العهد الحالية: {totalCustodyBalance.toLocaleString()} ج.م</p>
        </div>
        <button
          onClick={() => setShowAddCustody(!showAddCustody)}
          className="flex items-center bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
        >
          <PlusCircle className="w-5 h-5 ml-2" />
          إنشاء عهدة جديدة
        </button>
      </div>

      {showAddCustody && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-lg font-semibold text-slate-800 mb-4">بيانات العهدة الجديدة</h3>
          <form onSubmit={handleAddCustody} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">اسم الموظف / العهدة</label>
                <input
                  type="text"
                  required
                  className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="مثال: أحمد محمد"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">تاريخ صرف العهدة</label>
                <input
                  type="date"
                  required
                  className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">الرصيد الافتتاحي (ج.م)</label>
                <input
                  type="number"
                  min="0"
                  className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  placeholder="اختياري"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowAddCustody(false)}
                className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 flex items-center"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin ml-2" /> : null}
                حفظ العهدة
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {custodies.map(custody => (
          <div key={custody.id} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
            <div className="p-5 border-b border-slate-100 flex-1">
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600">
                    <Wallet className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">{custody.name}</h3>
                    <p className="text-xs text-slate-500">منذ {custody.balanceDate}</p>
                  </div>
                </div>
              </div>
              <div className="mt-4">
                <p className="text-sm text-slate-500 mb-1">الرصيد الحالي</p>
                <p className={`text-2xl font-bold ${
                  (custody.currentBalance || 0) < 0 ? 'text-rose-600' : 'text-slate-800'
                }`}>
                  {(custody.currentBalance || 0).toLocaleString()} ج.م
                </p>
              </div>
            </div>
            <div className="p-3 bg-slate-50 grid grid-cols-3 gap-2 border-t border-slate-200">
              <button
                onClick={() => openModal('topup', custody)}
                className="flex flex-col items-center justify-center py-2 px-1 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                title="صرف للعهدة"
              >
                <ArrowDownRight className="w-5 h-5 mb-1" />
                <span className="text-xs font-medium text-center">صرف للعهدة</span>
              </button>
              <button
                onClick={() => openModal('expense', custody)}
                className="flex flex-col items-center justify-center py-2 px-1 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                title="تسوية مصروفات"
              >
                <RefreshCcw className="w-5 h-5 mb-1" />
                <span className="text-xs font-medium text-center">تسوية مصروفات</span>
              </button>
              <button
                onClick={() => openModal('refund', custody)}
                className="flex flex-col items-center justify-center py-2 px-1 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                title="استرداد نقدي"
              >
                <ArrowUpRight className="w-5 h-5 mb-1" />
                <span className="text-xs font-medium text-center">استرداد نقدي</span>
              </button>
            </div>
          </div>
        ))}
        {custodies.length === 0 && !showAddCustody && (
          <div className="col-span-full bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center">
            <Wallet className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-slate-900 mb-1">لا توجد عهد مسجلة</h3>
            <p className="text-slate-500 mb-4">قم بإنشاء عهدة جديدة للبدء في تتبع المصروفات للموظفين</p>
            <button
              onClick={() => setShowAddCustody(true)}
              className="inline-flex items-center text-indigo-600 hover:text-indigo-700 font-medium"
            >
              <PlusCircle className="w-5 h-5 ml-2" />
              إنشاء عهدة جديدة
            </button>
          </div>
        )}
      </div>

      {showActionModal && selectedCustody && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className={`p-4 border-b ${
              showActionModal === 'topup' ? 'bg-indigo-50 border-indigo-100 text-indigo-800' :
              showActionModal === 'expense' ? 'bg-emerald-50 border-emerald-100 text-emerald-800' :
              'bg-rose-50 border-rose-100 text-rose-800'
            }`}>
              <h3 className="text-lg font-bold">
                {showActionModal === 'topup' ? `صرف للعهدة: ${selectedCustody.name}` :
                 showActionModal === 'expense' ? `تسوية مصروفات: ${selectedCustody.name}` :
                 `استرداد نقدي من: ${selectedCustody.name}`}
              </h3>
            </div>
            
            <form onSubmit={handleAction} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">تاريخ العملية</label>
                <input
                  type="date"
                  required
                  className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">المبلغ (ج.م)</label>
                <input
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                />
              </div>

              {showActionModal !== 'expense' ? (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {showActionModal === 'topup' ? 'من حساب (الخزينة/البنك)' : 'إلى حساب (الخزينة/البنك)'}
                  </label>
                  <select
                    required
                    className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500 bg-white"
                    value={formData.counterAccount}
                    onChange={(e) => setFormData({ ...formData, counterAccount: e.target.value })}
                  >
                    {nonCustodyAccounts.map(a => <option key={a.name} value={a.name}>{a.name}</option>)}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">تصنيف المصروف</label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: بوفيه، مواصلات، صيانة..."
                    className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500"
                    value={formData.counterAccount}
                    onChange={(e) => setFormData({ ...formData, counterAccount: e.target.value })}
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">البيان / الملاحظات</label>
                <input
                  type="text"
                  required
                  className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">رقم المرجع (اختياري)</label>
                <input
                  type="text"
                  className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500"
                  value={formData.reference}
                  onChange={(e) => setFormData({ ...formData, reference: e.target.value })}
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowActionModal(null)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className={`px-4 py-2 text-white rounded-lg transition-colors disabled:opacity-50 flex items-center ${
                    showActionModal === 'topup' ? 'bg-indigo-600 hover:bg-indigo-700' :
                    showActionModal === 'expense' ? 'bg-emerald-600 hover:bg-emerald-700' :
                    'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin ml-2" /> : null}
                  تأكيد وحفظ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
