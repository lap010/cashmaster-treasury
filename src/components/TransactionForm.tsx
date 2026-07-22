import React, { useState, useEffect } from 'react';
import { Transaction, Account } from '../types';
import { createTransaction } from '../api';
import { format } from 'date-fns';
import { Loader2 } from 'lucide-react';

const TRANSACTION_TYPES = ['مقبوضات', 'مدفوعات', 'تحويل', 'تسوية'];
const METHODS = ['نقدي', 'شيك', 'تحويل بنكي'];
const DEFAULT_ACCOUNTS = ['الخزينة الرئيسية', 'صندوق فرعي', 'بنك الأهلي', 'بنك مصر', 'عهدة نقدية'];

export function TransactionForm({
  accessToken,
  spreadsheetId,
  accounts = [],
  onSuccess,
  onCancel,
  defaultType = 'مقبوضات',
}: {
  accessToken: string;
  spreadsheetId: string;
  accounts?: Account[];
  onSuccess: () => void;
  onCancel: () => void;
  defaultType?: string;
}) {
  const accountOptions = accounts.length > 0 ? accounts.map(a => a.name) : DEFAULT_ACCOUNTS;

  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    date: format(new Date(), 'yyyy-MM-dd'),
    type: defaultType,
    method: 'نقدي',
    account: accountOptions[0] || 'الخزينة الرئيسية',
    category: '',
    amount: '',
    reference: '',
    description: '',
    notes: '',
  });

  useEffect(() => {
    if (accounts.length > 0 && !accounts.find(a => a.name === formData.account)) {
      setFormData(prev => ({ ...prev, account: accountOptions[0] || '' }));
    }
  }, [accounts]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.amount || isNaN(Number(formData.amount))) return;

    setLoading(true);
    try {
      await createTransaction(accessToken, spreadsheetId, {
        ...formData,
        amount: Number(formData.amount),
      });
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
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">النوع</label>
          <select
            className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500 bg-white"
            value={formData.type}
            onChange={(e) => setFormData({ ...formData, type: e.target.value })}
          >
            {TRANSACTION_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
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
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">التاريخ</label>
          <input
            type="date"
            required
            className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500"
            value={formData.date}
            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">طريقة الدفع</label>
          <select
            className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500 bg-white"
            value={formData.method}
            onChange={(e) => setFormData({ ...formData, method: e.target.value })}
          >
            {METHODS.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">الحساب / الصندوق</label>
          <select
            className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500 bg-white"
            value={formData.account}
            onChange={(e) => setFormData({ ...formData, account: e.target.value })}
          >
            {accountOptions.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">التصنيف</label>
          <input
            type="text"
            required
            className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500"
            value={formData.category}
            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            placeholder="رواتب, إيجار, مبيعات..."
          />
        </div>

        <div className="md:col-span-1">
          <label className="block text-sm font-medium text-slate-700 mb-1">رقم المرجع / الشيك</label>
          <input
            type="text"
            className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500"
            value={formData.reference}
            onChange={(e) => setFormData({ ...formData, reference: e.target.value })}
            placeholder="اختياري"
          />
        </div>
        <div className="md:col-span-1">
          <label className="block text-sm font-medium text-slate-700 mb-1">البيان / الوصف</label>
          <input
            type="text"
            required
            className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-slate-700 mb-1">ملاحظات</label>
          <input
            type="text"
            className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500"
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            placeholder="اختياري"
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
          className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium flex items-center disabled:opacity-50"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin ml-2" /> : null}
          حفظ الحركة
        </button>
      </div>
    </form>
  );
}
