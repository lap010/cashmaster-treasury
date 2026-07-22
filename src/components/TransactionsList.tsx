import { useState, useMemo } from 'react';
import { Transaction } from '../types';
import { Filter, Search, ArrowDownRight, ArrowUpRight, ArrowLeftRight } from 'lucide-react';
import { format, startOfMonth, endOfMonth, parseISO, isAfter, isBefore, isEqual } from 'date-fns';

export function TransactionsList({ transactions }: { transactions: Transaction[] }) {
  const [filterType, setFilterType] = useState<string>('all');
  const [filterAccount, setFilterAccount] = useState<string>('all');
  const [search, setSearch] = useState('');
  
  const today = new Date();
  const [startDate, setStartDate] = useState(format(startOfMonth(today), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(endOfMonth(today), 'yyyy-MM-dd'));

  const filtered = useMemo(() => {
    return transactions.filter(t => {
      const matchType = filterType === 'all' || t.type === filterType;
      const matchAccount = filterAccount === 'all' || t.account === filterAccount;
      const matchSearch = t.description.includes(search) || t.category.includes(search) || t.reference.includes(search) || (t.notes && t.notes.includes(search));
      
      let inDateRange = true;
      if (startDate && endDate) {
        try {
          const tDate = parseISO(t.date);
          const sDate = parseISO(startDate);
          const eDate = parseISO(endDate);
          inDateRange = 
            (isAfter(tDate, sDate) || isEqual(tDate, sDate)) && 
            (isBefore(tDate, eDate) || isEqual(tDate, eDate));
        } catch (e) {
          // Fallback if dates are invalid
        }
      }

      return matchType && matchAccount && matchSearch && inDateRange;
    });
  }, [transactions, filterType, filterAccount, search, startDate, endDate]);

  const uniqueAccounts = useMemo(() => {
    const accs = new Set(transactions.map(t => t.account));
    return Array.from(accs);
  }, [transactions]);

  const uniqueTypes = useMemo(() => {
    const types = new Set(transactions.map(t => t.type));
    return Array.from(types);
  }, [transactions]);


  const { totalIncome, totalExpense, totalTransfers } = useMemo(() => {
    return filtered.reduce((acc, curr) => {
      if (curr.type === 'مقبوضات') acc.totalIncome += curr.amount;
      else if (curr.type === 'مدفوعات') acc.totalExpense += curr.amount;
      else if (curr.type === 'تحويل') acc.totalTransfers += curr.amount;
      return acc;
    }, { totalIncome: 0, totalExpense: 0, totalTransfers: 0 });
  }, [filtered]);

  return (

    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-full">
      <div className="p-4 border-b border-slate-200 bg-slate-50 flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-64">
          <Search className="w-5 h-5 absolute right-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="بحث في البيان، التصنيف، المرجع..."
            className="w-full pl-3 pr-10 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2 w-full md:w-auto items-center">
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-500 hidden lg:inline">من:</span>
            <input
              type="date"
              className="px-3 py-2 border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500 text-sm"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-500 hidden lg:inline">إلى:</span>
            <input
              type="date"
              className="px-3 py-2 border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500 text-sm"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
          <div className="relative">
            <Filter className="w-4 h-4 absolute right-3 top-3 text-slate-400" />
            <select
              className="pl-3 pr-9 py-2 border border-slate-300 rounded-lg appearance-none bg-white focus:ring-2 focus:ring-indigo-500 text-sm"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
            >
              <option value="all">كل الأنواع</option>
              {uniqueTypes.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="relative">
            <select
              className="px-3 py-2 border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500 text-sm"
              value={filterAccount}
              onChange={(e) => setFilterAccount(e.target.value)}
            >
              <option value="all">كل الحسابات</option>
              {uniqueAccounts.map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
        </div>
      </div>


      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 border-b border-slate-200 bg-slate-50">
        <div className="bg-white p-4 rounded-xl border border-emerald-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-sm text-emerald-600 font-medium mb-1">إجمالي المقبوضات</p>
            <p className="text-2xl font-bold text-emerald-700">{totalIncome.toLocaleString()} ج.م</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
            <ArrowDownRight className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-rose-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-sm text-rose-600 font-medium mb-1">إجمالي المدفوعات</p>
            <p className="text-2xl font-bold text-rose-700">{totalExpense.toLocaleString()} ج.م</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-rose-100 flex items-center justify-center text-rose-600">
            <ArrowUpRight className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-blue-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-sm text-blue-600 font-medium mb-1">إجمالي التحويلات</p>
            <p className="text-2xl font-bold text-blue-700">{totalTransfers.toLocaleString()} ج.م</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
            <ArrowLeftRight className="w-5 h-5" />
          </div>
        </div>
      </div>
      <div className="overflow-x-auto flex-1">

        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50 sticky top-0">
            <tr>
              <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase">التاريخ</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase">النوع / طريقة الدفع</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase">الحساب</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase">التصنيف</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase">البيان / الملاحظات</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase">المبلغ</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-slate-200">
            {filtered.map((t) => (
              <tr key={t.id} className="hover:bg-slate-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">{t.date}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center gap-2">
                    {t.type === 'مقبوضات' ? <ArrowDownRight className="w-4 h-4 text-emerald-600" /> : 
                     t.type === 'مدفوعات' ? <ArrowUpRight className="w-4 h-4 text-rose-600" /> : 
                     <ArrowLeftRight className="w-4 h-4 text-indigo-600" />}
                    <div>
                      <div className="text-sm font-medium text-slate-900">{t.type}</div>
                      <div className="text-xs text-slate-500">{t.method}</div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">{t.account}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">{t.category}</td>
                <td className="px-6 py-4 text-sm text-slate-500">
                  <div className="max-w-xs truncate font-medium text-slate-700" title={t.description}>{t.description}</div>
                  {t.notes && <div className="text-xs text-slate-500 mt-0.5" title={t.notes}>{t.notes}</div>}
                  {t.reference && <div className="text-xs text-slate-400 mt-0.5">مرجع: {t.reference}</div>}
                </td>
                <td className={`px-6 py-4 whitespace-nowrap text-sm font-bold ${
                  t.type === 'مقبوضات' ? 'text-emerald-600' : 
                  t.type === 'مدفوعات' ? 'text-rose-600' : 'text-indigo-600'
                }`}>
                  {t.type === 'مقبوضات' ? '+' : t.type === 'مدفوعات' ? '-' : ''}{t.amount.toLocaleString()} ج.م
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="text-center py-12 text-slate-500">
            لا توجد حركات تطابق معايير البحث
          </div>
        )}
      </div>
    </div>
  );
}
