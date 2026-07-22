import React, { useState, useEffect } from 'react';
import { Closing, Account } from '../types';
import { fetchClosings, createClosing } from '../api';
import { LockKeyhole, PlusCircle, Loader2, Info } from 'lucide-react';
import { format } from 'date-fns';

export function ClosingsManager({ 
  accessToken, 
  spreadsheetId, 
  accounts,
  onUnauthorized 
}: { 
  accessToken: string; 
  spreadsheetId: string;
  accounts: Account[];
  onUnauthorized: () => void;
}) {
  const [closings, setClosings] = useState<Closing[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);

  const loadClosings = async () => {
    setLoading(true);
    try {
      const data = await fetchClosings(accessToken, spreadsheetId);
      setClosings(data.reverse());
    } catch (e: any) {
      if (e.message === "Unauthorized") onUnauthorized();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClosings();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-xl font-bold text-slate-800">الإقفالات اليومية والتسويات</h2>
        
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="flex items-center bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
        >
          <PlusCircle className="w-5 h-5 ml-2" />
          إقفال جديد
        </button>
      </div>

      {showAddForm && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
          <ClosingForm 
            accessToken={accessToken} 
            spreadsheetId={spreadsheetId}
            accounts={accounts}
            onSuccess={() => {
              setShowAddForm(false);
              loadClosings();
            }}
            onCancel={() => setShowAddForm(false)}
          />
        </div>
      )}

      {loading ? (
        <div className="flex justify-center p-12">
          <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
        </div>
      ) : closings.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center text-slate-500">
          <LockKeyhole className="w-16 h-16 mx-auto mb-4 text-slate-300" />
          <h3 className="text-xl font-bold text-slate-800 mb-2">لا توجد إقفالات مسجلة</h3>
          <p>قم بإضافة أول إقفال يومي لصندوق أو حساب.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="p-4 font-semibold">التاريخ</th>
                  <th className="p-4 font-semibold">الحساب / الخزينة</th>
                  <th className="p-4 font-semibold">الرصيد الدفتري</th>
                  <th className="p-4 font-semibold">الرصيد الفعلي (الجرد)</th>
                  <th className="p-4 font-semibold">الفرق</th>
                  <th className="p-4 font-semibold">ملاحظات</th>
                  <th className="p-4 font-semibold">المنفذ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {closings.map((closing) => (
                  <tr key={closing.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4 text-slate-500">{closing.date}</td>
                    <td className="p-4 font-medium text-slate-900">{closing.account}</td>
                    <td className="p-4 font-bold text-slate-700">{closing.bookBalance.toLocaleString()} ج.م</td>
                    <td className="p-4 font-bold text-slate-900">{closing.actualBalance.toLocaleString()} ج.م</td>
                    <td className="p-4">
                      {closing.difference === 0 ? (
                        <span className="text-emerald-600 font-bold bg-emerald-50 px-2 py-1 rounded">مطابق</span>
                      ) : (
                        <span className={`font-bold px-2 py-1 rounded ${closing.difference > 0 ? 'bg-indigo-50 text-indigo-700' : 'bg-rose-50 text-rose-700'}`}>
                          {closing.difference > 0 ? '+' : ''}{closing.difference.toLocaleString()} ج.م
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-slate-600 max-w-[200px] truncate">{closing.notes}</td>
                    <td className="p-4 text-slate-500">{closing.executor}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function ClosingForm({ 
  accessToken, 
  spreadsheetId, 
  accounts,
  onSuccess, 
  onCancel 
}: { 
  accessToken: string; 
  spreadsheetId: string; 
  accounts: Account[];
  onSuccess: () => void; 
  onCancel: () => void 
}) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    date: format(new Date(), 'yyyy-MM-dd'),
    account: accounts.length > 0 ? accounts[0].name : '',
    bookBalance: '',
    actualBalance: '',
    notes: '',
    executor: ''
  });

  React.useEffect(() => {
    if (accounts.length > 0) {
      setFormData(prev => ({
        ...prev,
        account: prev.account || accounts[0].name
      }));
    }
  }, [accounts]);

  // Calculate book balance based on account selection (in a real app, this should be fetched or calculated from transactions)
  // For now, we will allow manual entry or if there's a known balance we can show it. 
  // Let's assume manual entry for the book balance for simplicity, or prefill if we know the balance.
  // Actually, we could find the selected account's balance if we had it, but accounts array might not have current balance.
  // We will leave it as manual input for book balance to let user input what the system says vs what is in the box.

  const difference = (Number(formData.actualBalance) || 0) - (Number(formData.bookBalance) || 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.account || formData.bookBalance === '' || formData.actualBalance === '') return;
    
    setLoading(true);
    try {
      await createClosing(accessToken, spreadsheetId, {
        date: formData.date,
        account: formData.account,
        bookBalance: Number(formData.bookBalance),
        actualBalance: Number(formData.actualBalance),
        difference: difference,
        notes: formData.notes,
        executor: formData.executor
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
      <div className="bg-indigo-50 border border-indigo-100 rounded-lg p-4 mb-4 flex gap-3 text-indigo-800 text-sm">
        <Info className="w-5 h-5 flex-shrink-0 text-indigo-600" />
        <p>
          إجراء الإقفال اليومي سيقوم بتسجيل الرصيد الفعلي للخزينة ومقارنته بالرصيد الدفتري.
          في حال وجود عجز أو زيادة، سيتم إنشاء قيد تسوية جردية تلقائياً في دفتر الأستاذ لتسوية الرصيد.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">الخزينة / الحساب</label>
          <select 
            required 
            className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500 bg-white"
            value={formData.account}
            onChange={(e) => setFormData({...formData, account: e.target.value})}
          >
            {accounts.map(a => <option key={`acc-${a.id}`} value={a.name}>{a.name}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">تاريخ الإقفال / الجرد</label>
          <input 
            type="date" 
            required 
            className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500"
            value={formData.date}
            onChange={(e) => setFormData({...formData, date: e.target.value})}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">المنفذ / أمين الصندوق</label>
          <input 
            type="text" 
            required
            className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500"
            value={formData.executor}
            onChange={(e) => setFormData({...formData, executor: e.target.value})}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">الرصيد الدفتري (حسب النظام)</label>
          <input 
            type="number" 
            step="0.01"
            required
            className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500 bg-slate-50"
            value={formData.bookBalance}
            onChange={(e) => setFormData({...formData, bookBalance: e.target.value})}
            placeholder="الرصيد المسجل في النظام..."
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">الرصيد الفعلي (بعد الجرد)</label>
          <input 
            type="number" 
            step="0.01"
            required
            className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500"
            value={formData.actualBalance}
            onChange={(e) => setFormData({...formData, actualBalance: e.target.value})}
            placeholder="الرصيد الفعلي بالخزينة..."
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">الفرق (زيادة / عجز)</label>
          <div className={`w-full border rounded-lg p-2.5 font-bold flex items-center justify-between ${
            difference === 0 ? 'bg-emerald-50 border-emerald-200 text-emerald-700' :
            difference > 0 ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}>
            <span>{difference === 0 ? 'مطابق' : difference > 0 ? 'زيادة' : 'عجز'}</span>
            <span dir="ltr">{difference > 0 ? '+' : ''}{difference.toLocaleString()}</span>
          </div>
        </div>

        <div className="md:col-span-2 lg:col-span-3">
          <label className="block text-sm font-medium text-slate-700 mb-1">البيان / ملاحظات التسوية</label>
          <input 
            type="text"
            className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500"
            value={formData.notes}
            onChange={(e) => setFormData({...formData, notes: e.target.value})}
            placeholder={difference !== 0 ? "يرجى توضيح سبب العجز أو الزيادة..." : "ملاحظات إضافية..."}
            required={difference !== 0}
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
          اعتماد الإقفال
        </button>
      </div>
    </form>
  );
}
