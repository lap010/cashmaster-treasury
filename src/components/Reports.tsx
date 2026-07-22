import React, { useState, useMemo, useRef } from 'react';
import { Transaction, Account } from '../types';
import { Printer, FileText, Download, FileSpreadsheet, Trash2 } from 'lucide-react';
import { format, parseISO, isAfter, isBefore, isEqual, startOfMonth, endOfMonth } from 'date-fns';
import * as XLSX from 'xlsx';
import html2pdf from 'html2pdf.js';
import { ConfirmDialog } from './ConfirmDialog';
import { deleteTransaction } from '../api';

export function Reports({ 
  transactions, 
  accounts,
  accessToken,
  spreadsheetId,
  onDataChanged
}: { 
  transactions: Transaction[]; 
  accounts: Account[]; 
  accessToken: string;
  spreadsheetId: string;
  onDataChanged: () => void;
}) {
  const [reportType, setReportType] = useState<'statement' | 'summary'>('statement');
  const [selectedAccount, setSelectedAccount] = useState<string>('الكل');
  const reportRef = useRef<HTMLDivElement>(null);
  const [transactionToDelete, setTransactionToDelete] = useState<Transaction | null>(null);

  const handleDeleteTransaction = async () => {
    if (!transactionToDelete) return;
    try {
      await deleteTransaction(accessToken, spreadsheetId, transactionToDelete.id);
      onDataChanged();
    } catch (err) {
      console.error(err);
      alert('حدث خطأ أثناء حذف الحركة');
    }
  };
  
  const today = new Date();
  const [startDate, setStartDate] = useState(format(startOfMonth(today), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(endOfMonth(today), 'yyyy-MM-dd'));

  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      const tDate = parseISO(t.date);
      const sDate = parseISO(startDate);
      const eDate = parseISO(endDate);
      
      const inDateRange = 
        (isAfter(tDate, sDate) || isEqual(tDate, sDate)) && 
        (isBefore(tDate, eDate) || isEqual(tDate, eDate));
        
      const matchAccount = selectedAccount === 'الكل' ? true : t.account === selectedAccount;
      
      return inDateRange && matchAccount;
    });
  }, [transactions, startDate, endDate, selectedAccount]);

  const handlePrint = () => {
    window.print();
  };

  const exportToExcel = () => {
    if (reportType === 'summary') {
      const data = [
        { "البيان": "إجمالي المقبوضات (الوارد)", "القيمة": summaryIncome },
        { "البيان": "إجمالي المدفوعات (الصادر)", "القيمة": summaryExpense },
        { "البيان": "صافي الحركة للفترة", "القيمة": netIncome }
      ];
      const ws = XLSX.utils.json_to_sheet(data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "ملخص الحركة");
      XLSX.writeFile(wb, `ملخص_الحركة_${startDate}_إلى_${endDate}.xlsx`);
    } else {
      const data = filteredTransactions.map(t => ({
        "التاريخ": t.date,
        "رقم السند": t.reference,
        "الحساب": t.account,
        "البيان": [t.description, t.notes].filter(Boolean).join(" - ") || t.category,
        "وارد (مقبوضات)": getIncomeAmount(t),
        "صادر (مدفوعات)": getExpenseAmount(t)
      }));
      const ws = XLSX.utils.json_to_sheet(data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "كشف حساب");
      XLSX.writeFile(wb, `كشف_حساب_${startDate}_إلى_${endDate}.xlsx`);
    }
  };

  const exportToPDF = () => {
    if (!reportRef.current) return;
    const element = reportRef.current;
    
    // Configure PDF options
    const opt = {
      margin: 10,
      filename: `تقرير_${reportType === 'statement' ? 'كشف_حساب' : 'ملخص'}_${startDate}.pdf`,
      image: { type: 'jpeg' as const, quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, logging: false },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' as const }
    };

    html2pdf().set(opt).from(element).save();
  };

  // Calculations for summary report
  const getIncomeAmount = (t: Transaction) => {
    if (t.type === 'مقبوضات') return t.amount;
    if (t.type === 'تحويل' && (t.category.includes('إيداع') || t.category.includes('وارد'))) return t.amount;
    return 0;
  };

  const getExpenseAmount = (t: Transaction) => {
    if (t.type === 'مدفوعات') return t.amount;
    if (t.type === 'تحويل' && (t.category.includes('سحب') || t.category.includes('منصرف') || t.category.includes('صادر'))) return t.amount;
    if (t.type === 'تحويل' && !t.category.includes('إيداع') && !t.category.includes('وارد') && !t.category.includes('سحب') && !t.category.includes('منصرف') && !t.category.includes('صادر')) return t.amount;
    return 0;
  };

  const summaryIncome = filteredTransactions.reduce((sum, t) => sum + getIncomeAmount(t), 0);
  const summaryExpense = filteredTransactions.reduce((sum, t) => sum + getExpenseAmount(t), 0);
  const netIncome = summaryIncome - summaryExpense;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 print:hidden">
        <h2 className="text-xl font-bold text-slate-800">التقارير</h2>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handlePrint}
            className="flex items-center bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-lg font-medium transition-colors"
          >
            <Printer className="w-5 h-5 ml-2" />
            طباعة
          </button>
          <button
            onClick={exportToPDF}
            className="flex items-center bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
          >
            <Download className="w-5 h-5 ml-2" />
            تصدير PDF
          </button>
          <button
            onClick={exportToExcel}
            className="flex items-center bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
          >
            <FileSpreadsheet className="w-5 h-5 ml-2" />
            تصدير Excel
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 print:hidden">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">نوع التقرير</label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value as any)}
              className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500 bg-white"
            >
              <option value="statement">كشف حساب تفصيلي</option>
              <option value="summary">ملخص الحركة المجمعة</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">الحساب</label>
            <select
              value={selectedAccount}
              onChange={(e) => setSelectedAccount(e.target.value)}
              className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500 bg-white"
            >
              <option value="الكل">جميع الحسابات</option>
              {accounts.map(acc => (
                <option key={acc.id} value={acc.name}>{acc.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">من تاريخ</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">إلى تاريخ</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>
      </div>

      {/* Printable Area */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden print:border-none print:shadow-none">
        <div className="p-8 print:p-0" ref={reportRef}>
          <div className="text-center mb-8 pb-8 border-b border-slate-200 print:border-slate-800">
            <h1 className="text-2xl font-bold text-slate-900 mb-2">
              {reportType === 'statement' ? 'كشف حساب' : 'ملخص الحركة المالية'}
            </h1>
            <p className="text-slate-600">
              الفترة من {startDate} إلى {endDate}
            </p>
            {selectedAccount !== 'الكل' && (
              <p className="text-slate-800 font-medium mt-2">الحساب: {selectedAccount}</p>
            )}
          </div>

          {reportType === 'summary' ? (
            <div className="max-w-2xl mx-auto space-y-6">
              <div className="flex justify-between items-center p-4 bg-emerald-50 text-emerald-800 rounded-lg print:border print:border-emerald-300">
                <span className="font-bold text-lg">إجمالي المقبوضات (الوارد)</span>
                <span className="font-bold text-xl">{summaryIncome.toLocaleString()} ج.م</span>
              </div>
              <div className="flex justify-between items-center p-4 bg-rose-50 text-rose-800 rounded-lg print:border print:border-rose-300">
                <span className="font-bold text-lg">إجمالي المدفوعات (الصادر)</span>
                <span className="font-bold text-xl">{summaryExpense.toLocaleString()} ج.م</span>
              </div>
              <div className={`flex justify-between items-center p-4 text-white rounded-lg print:border ${netIncome >= 0 ? 'bg-indigo-600 print:text-indigo-900 print:border-indigo-600' : 'bg-rose-600 print:text-rose-900 print:border-rose-600'}`}>
                <span className="font-bold text-lg">صافي الحركة للفترة</span>
                <span className="font-bold text-xl" dir="ltr">{netIncome.toLocaleString()} ج.م</span>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 print:bg-slate-100">
                  <tr>
                    <th className="p-3 font-semibold">التاريخ</th>
                    <th className="p-3 font-semibold">رقم السند</th>
                    <th className="p-3 font-semibold">الحساب</th>
                    <th className="p-3 font-semibold">البيان</th>
                    <th className="p-3 font-semibold">وارد (مقبوضات)</th>
                    <th className="p-3 font-semibold">صادر (مدفوعات)</th>
                    <th className="p-3 font-semibold print:hidden w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTransactions.length > 0 ? filteredTransactions.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                      <td className="p-3 text-slate-500">{t.date}</td>
                      <td className="p-3 text-slate-500">{t.reference}</td>
                      <td className="p-3 font-medium text-slate-900">{t.account}</td>
                      <td className="p-3 text-slate-600">{[t.description, t.notes].filter(Boolean).join(" - ") || t.category}</td>
                      <td className="p-3 font-bold text-emerald-600">
                        {getIncomeAmount(t) > 0 ? getIncomeAmount(t).toLocaleString() : '-'}
                      </td>
                      <td className="p-3 font-bold text-rose-600">
                        {getExpenseAmount(t) > 0 ? getExpenseAmount(t).toLocaleString() : '-'}
                      </td>
                      <td className="p-3 print:hidden">
                        <button
                          onClick={() => setTransactionToDelete(t)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          title="حذف الحركة"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-slate-500">
                        لا توجد حركات في هذه الفترة
                      </td>
                    </tr>
                  )}
                </tbody>
                <tfoot className="bg-slate-50 border-t-2 border-slate-200 print:bg-slate-100 font-bold">
                  <tr>
                    <td colSpan={4} className="p-4 text-left">الإجمالي:</td>
                    <td className="p-4 text-emerald-700">{summaryIncome.toLocaleString()}</td>
                    <td className="p-4 text-rose-700">{summaryExpense.toLocaleString()}</td>
                    <td className="print:hidden"></td>
                  </tr>
                  <tr>
                    <td colSpan={4} className="p-4 text-left border-t border-slate-200">الصافي:</td>
                    <td colSpan={2} className="p-4 text-center border-t border-slate-200 text-lg text-indigo-700" dir="ltr">
                      {netIncome.toLocaleString()} ج.م
                    </td>
                    <td className="print:hidden border-t border-slate-200"></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        isOpen={!!transactionToDelete}
        title="تأكيد حذف الحركة المالية"
        message={`هل أنت متأكد من حذف الحركة بمبلغ ${transactionToDelete?.amount} ج.م (${transactionToDelete?.category})؟`}
        confirmText="حذف"
        onConfirm={handleDeleteTransaction}
        onCancel={() => setTransactionToDelete(null)}
      />
    </div>
  );
}
