import React, { useState, useEffect } from 'react';
import { Cheque, Account } from '../types';
import { fetchCheques, createCheque, updateChequeStatus } from '../api';
import { CreditCard, PlusCircle, Loader2, CheckCircle2, XCircle, Clock, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';

export function ChequesManager({ 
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
  const [cheques, setCheques] = useState<Cheque[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [filterType, setFilterType] = useState<string>('all'); // 'all', 'صادر', 'وارد'

  const loadCheques = async () => {
    setLoading(true);
    try {
      const data = await fetchCheques(accessToken, spreadsheetId);
      setCheques(data.reverse());
    } catch (e: any) {
      if (e.message === "Unauthorized") onUnauthorized();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCheques();
  }, []);

  const handleUpdateStatus = async (chequeId: string, newStatus: string) => {
    try {
      await updateChequeStatus(accessToken, spreadsheetId, chequeId, newStatus);
      loadCheques();
    } catch (err) {
      alert('حدث خطأ أثناء التحديث');
    }
  };

  const filteredCheques = filterType === 'all' 
    ? cheques 
    : cheques.filter(c => c.type === filterType);

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'محصل': case 'مدفوع': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      case 'تحت التحصيل': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'مرفوض': case 'مرتجع': return 'bg-rose-100 text-rose-700 border-rose-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch(status) {
      case 'محصل': case 'مدفوع': return <CheckCircle2 className="w-4 h-4 mr-1" />;
      case 'تحت التحصيل': return <Clock className="w-4 h-4 mr-1" />;
      case 'مرفوض': case 'مرتجع': return <XCircle className="w-4 h-4 mr-1" />;
      default: return <AlertCircle className="w-4 h-4 mr-1" />;
    }
  };

  const allStatuses = ['تحت التحصيل', 'محصل', 'مرفوض', 'مرتجع', 'مدفوع', 'غير مدفوع'];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-xl font-bold text-slate-800">إدارة الشيكات</h2>
        
        <div className="flex items-center gap-3">
          <select 
            className="border border-slate-300 rounded-lg p-2 focus:ring-2 focus:ring-indigo-500 bg-white text-sm"
            value={filterType}
            onChange={e => setFilterType(e.target.value)}
          >
            <option value="all">الكل</option>
            <option value="صادر">صادرة</option>
            <option value="وارد">واردة</option>
          </select>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="flex items-center bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
          >
            <PlusCircle className="w-5 h-5 ml-2" />
            إضافة شيك
          </button>
        </div>
      </div>

      {showAddForm && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
          <ChequeForm 
            accessToken={accessToken} 
            spreadsheetId={spreadsheetId}
            accounts={accounts}
            onSuccess={() => {
              setShowAddForm(false);
              loadCheques();
            }}
            onCancel={() => setShowAddForm(false)}
          />
        </div>
      )}

      {loading ? (
        <div className="flex justify-center p-12">
          <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
        </div>
      ) : cheques.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center text-slate-500">
          <CreditCard className="w-16 h-16 mx-auto mb-4 text-slate-300" />
          <h3 className="text-xl font-bold text-slate-800 mb-2">لا توجد شيكات مسجلة</h3>
          <p>قم بإضافة أول شيك للبدء بتتبع التحصيلات والمدفوعات.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="p-4 font-semibold">رقم الشيك</th>
                  <th className="p-4 font-semibold">النوع</th>
                  <th className="p-4 font-semibold">البنك</th>
                  <th className="p-4 font-semibold">المستفيد / الساحب</th>
                  <th className="p-4 font-semibold">المبلغ</th>
                  <th className="p-4 font-semibold">التاريخ</th>
                  <th className="p-4 font-semibold">الاستحقاق</th>
                  <th className="p-4 font-semibold">الحالة</th>
                  <th className="p-4 font-semibold">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCheques.map((cheque) => (
                  <tr key={cheque.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4 font-medium text-slate-900">{cheque.chequeNumber}</td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${
                        cheque.type === 'صادر' ? 'bg-orange-100 text-orange-700' : 'bg-cyan-100 text-cyan-700'
                      }`}>
                        {cheque.type}
                      </span>
                    </td>
                    <td className="p-4 text-slate-600">{cheque.bank}</td>
                    <td className="p-4 text-slate-800">{cheque.beneficiary}</td>
                    <td className="p-4 font-bold text-slate-900">{cheque.amount.toLocaleString()} ج.م</td>
                    <td className="p-4 text-slate-500">{cheque.issueDate}</td>
                    <td className="p-4 text-slate-500">{cheque.dueDate}</td>
                    <td className="p-4">
                      <div className={`inline-flex items-center px-2.5 py-1 text-xs font-medium rounded-full border ${getStatusColor(cheque.status)}`}>
                        {getStatusIcon(cheque.status)}
                        {cheque.status}
                      </div>
                    </td>
                    <td className="p-4">
                      <select
                        className="text-xs border border-slate-300 rounded p-1 bg-white"
                        value={cheque.status}
                        onChange={(e) => handleUpdateStatus(cheque.id, e.target.value)}
                      >
                        {allStatuses.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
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

function ChequeForm({ 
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
  
  const bankAccounts = accounts.filter(a => a.type === 'بنك');
  
  const [formData, setFormData] = useState({
    chequeNumber: '',
    type: 'وارد',
    bank: bankAccounts.length > 0 ? bankAccounts[0].name : '',
    beneficiary: '',
    amount: '',
    issueDate: format(new Date(), 'yyyy-MM-dd'),
    dueDate: format(new Date(), 'yyyy-MM-dd'),
    status: 'تحت التحصيل',
    notes: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.chequeNumber || !formData.amount) return;
    
    setLoading(true);
    try {
      await createCheque(accessToken, spreadsheetId, {
        chequeNumber: formData.chequeNumber,
        type: formData.type,
        bank: formData.bank,
        beneficiary: formData.beneficiary,
        amount: Number(formData.amount) || 0,
        issueDate: formData.issueDate,
        dueDate: formData.dueDate,
        status: formData.status,
        notes: formData.notes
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
          <label className="block text-sm font-medium text-slate-700 mb-1">رقم الشيك</label>
          <input 
            type="text" 
            required 
            className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500"
            value={formData.chequeNumber}
            onChange={(e) => setFormData({...formData, chequeNumber: e.target.value})}
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">النوع</label>
          <select 
            className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500 bg-white"
            value={formData.type}
            onChange={(e) => {
              const newType = e.target.value;
              setFormData({
                ...formData, 
                type: newType,
                status: newType === 'صادر' ? 'غير مدفوع' : 'تحت التحصيل'
              });
            }}
          >
            <option value="وارد">وارد (مقبوضات)</option>
            <option value="صادر">صادر (مدفوعات)</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            البنك (المسحوب عليه / المودع فيه)
          </label>
          <input 
            type="text"
            required
            list="bank-list"
            className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500"
            value={formData.bank}
            onChange={(e) => setFormData({...formData, bank: e.target.value})}
            placeholder="اسم البنك..."
          />
          <datalist id="bank-list">
            {bankAccounts.map(b => <option key={b.id} value={b.name} />)}
            <option value="البنك الأهلي" />
            <option value="بنك مصر" />
            <option value="CIB" />
          </datalist>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">المستفيد / الساحب</label>
          <input 
            type="text" 
            required 
            className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500"
            value={formData.beneficiary}
            onChange={(e) => setFormData({...formData, beneficiary: e.target.value})}
          />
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
          <label className="block text-sm font-medium text-slate-700 mb-1">الحالة</label>
          <select 
            className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500 bg-white"
            value={formData.status}
            onChange={(e) => setFormData({...formData, status: e.target.value})}
          >
            {formData.type === 'وارد' ? (
              <>
                <option value="تحت التحصيل">تحت التحصيل</option>
                <option value="محصل">محصل</option>
                <option value="مرفوض">مرفوض</option>
                <option value="مرتجع">مرتجع</option>
              </>
            ) : (
              <>
                <option value="غير مدفوع">غير مدفوع</option>
                <option value="مدفوع">مدفوع</option>
                <option value="مرتجع">مرتجع</option>
              </>
            )}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">تاريخ الإصدار / الاستلام</label>
          <input 
            type="date" 
            required 
            className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500"
            value={formData.issueDate}
            onChange={(e) => setFormData({...formData, issueDate: e.target.value})}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">تاريخ الاستحقاق</label>
          <input 
            type="date" 
            required 
            className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500"
            value={formData.dueDate}
            onChange={(e) => setFormData({...formData, dueDate: e.target.value})}
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">ملاحظات إضافية</label>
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
          حفظ الشيك
        </button>
      </div>
    </form>
  );
}
