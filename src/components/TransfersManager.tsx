import React, { useState, useEffect } from 'react';
import { Transfer, Account } from '../types';
import { fetchTransfers, createTransfer } from '../api';
import { ArrowLeftRight, PlusCircle, Loader2 } from 'lucide-react';
import { format } from 'date-fns';

export function TransfersManager({ 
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
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);

  const loadTransfers = async () => {
    setLoading(true);
    try {
      const data = await fetchTransfers(accessToken, spreadsheetId);
      setTransfers(data.reverse());
    } catch (e: any) {
      if (e.message === "Unauthorized") onUnauthorized();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTransfers();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-xl font-bold text-slate-800">سجل التحويلات</h2>
        
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="flex items-center bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
        >
          <PlusCircle className="w-5 h-5 ml-2" />
          تحويل جديد
        </button>
      </div>

      {showAddForm && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
          <TransferForm 
            accessToken={accessToken} 
            spreadsheetId={spreadsheetId}
            accounts={accounts}
            onSuccess={() => {
              setShowAddForm(false);
              loadTransfers();
            }}
            onCancel={() => setShowAddForm(false)}
          />
        </div>
      )}

      {loading ? (
        <div className="flex justify-center p-12">
          <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
        </div>
      ) : transfers.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center text-slate-500">
          <ArrowLeftRight className="w-16 h-16 mx-auto mb-4 text-slate-300" />
          <h3 className="text-xl font-bold text-slate-800 mb-2">لا توجد تحويلات مسجلة</h3>
          <p>قم بإضافة أول عملية تحويل بين الحسابات.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="p-4 font-semibold">المرجع</th>
                  <th className="p-4 font-semibold">التاريخ</th>
                  <th className="p-4 font-semibold">من حساب</th>
                  <th className="p-4 font-semibold">إلى حساب</th>
                  <th className="p-4 font-semibold">المبلغ</th>
                  <th className="p-4 font-semibold">البيان</th>
                  <th className="p-4 font-semibold">المنفذ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transfers.map((transfer) => (
                  <tr key={transfer.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4 text-slate-500">{transfer.reference}</td>
                    <td className="p-4 text-slate-500">{transfer.date}</td>
                    <td className="p-4 font-medium text-rose-600">{transfer.fromAccount}</td>
                    <td className="p-4 font-medium text-emerald-600">{transfer.toAccount}</td>
                    <td className="p-4 font-bold text-slate-900">{transfer.amount.toLocaleString()} ج.م</td>
                    <td className="p-4 text-slate-600">{transfer.notes}</td>
                    <td className="p-4 text-slate-500">{transfer.executor}</td>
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

function TransferForm({ 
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
    reference: '',
    fromAccount: accounts.length > 0 ? accounts[0].name : '',
    toAccount: accounts.length > 1 ? accounts[1].name : (accounts.length > 0 ? accounts[0].name : ''),
    amount: '',
    date: format(new Date(), 'yyyy-MM-dd'),
    notes: '',
    executor: ''
  });

  React.useEffect(() => {
    if (accounts.length > 0) {
      setFormData(prev => ({
        ...prev,
        fromAccount: prev.fromAccount || accounts[0].name,
        toAccount: prev.toAccount || (accounts.length > 1 ? accounts[1].name : accounts[0].name)
      }));
    }
  }, [accounts]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.amount || !formData.fromAccount || !formData.toAccount) return;
    if (formData.fromAccount === formData.toAccount) {
      alert("لا يمكن التحويل لنفس الحساب");
      return;
    }
    
    setLoading(true);
    try {
      await createTransfer(accessToken, spreadsheetId, {
        reference: formData.reference || `TRF-${Date.now().toString().slice(-6)}`,
        fromAccount: formData.fromAccount,
        toAccount: formData.toAccount,
        amount: Number(formData.amount) || 0,
        date: formData.date,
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
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">من حساب (المرسل)</label>
          <select 
            required 
            className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500 bg-white"
            value={formData.fromAccount}
            onChange={(e) => setFormData({...formData, fromAccount: e.target.value})}
          >
            {accounts.map(a => <option key={`from-${a.id}`} value={a.name}>{a.name}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">إلى حساب (المستقبل)</label>
          <select 
            required 
            className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500 bg-white"
            value={formData.toAccount}
            onChange={(e) => setFormData({...formData, toAccount: e.target.value})}
          >
            {accounts.map(a => <option key={`to-${a.id}`} value={a.name}>{a.name}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">المبلغ (ج.م)</label>
          <input 
            type="number" 
            step="0.01"
            required
            className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500"
            value={formData.amount}
            onChange={(e) => setFormData({...formData, amount: e.target.value})}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">التاريخ</label>
          <input 
            type="date" 
            required 
            className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500"
            value={formData.date}
            onChange={(e) => setFormData({...formData, date: e.target.value})}
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">المرجع (اختياري)</label>
          <input 
            type="text"
            className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500"
            value={formData.reference}
            placeholder="يتم توليده تلقائياً إن ترك فارغاً"
            onChange={(e) => setFormData({...formData, reference: e.target.value})}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">المنفذ</label>
          <input 
            type="text" 
            className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500"
            value={formData.executor}
            onChange={(e) => setFormData({...formData, executor: e.target.value})}
          />
        </div>

        <div className="md:col-span-2 lg:col-span-3">
          <label className="block text-sm font-medium text-slate-700 mb-1">البيان / ملاحظات</label>
          <input 
            type="text"
            className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500"
            value={formData.notes}
            onChange={(e) => setFormData({...formData, notes: e.target.value})}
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
          تنفيذ التحويل
        </button>
      </div>
    </form>
  );
}
