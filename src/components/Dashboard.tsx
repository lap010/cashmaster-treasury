import { Transaction, Account } from '../types';
import { ArrowDownRight, ArrowUpRight, Wallet, Banknote, FileText, AlertTriangle } from 'lucide-react';

export function Dashboard({ transactions, accounts = [] }: { transactions: Transaction[], accounts?: Account[] }) {
  const getSum = (filterFn: (t: Transaction) => boolean) => 
    transactions.filter(filterFn).reduce((sum, t) => sum + t.amount, 0);

  const totalIncome = getSum(t => t.type === 'مقبوضات' || (t.type === 'تحويل' && t.category.includes('إيداع')));
  const totalExpense = getSum(t => t.type === 'مدفوعات' || (t.type === 'تحويل' && t.category.includes('سحب')));
  
  // Compute balances from accounts and transactions
  const accountsWithBalances = accounts.map(acc => {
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

  const totalBalance = accountsWithBalances.length > 0 
    ? accountsWithBalances.reduce((sum, a) => sum + a.currentBalance, 0)
    : (totalIncome - totalExpense);

  const cashBalance = accountsWithBalances.length > 0 
    ? accountsWithBalances.filter(a => a.type === 'خزينة' || a.type === 'عهدة').reduce((sum, a) => sum + a.currentBalance, 0)
    : getSum(t => t.method === 'نقدي' && t.type === 'مقبوضات') - getSum(t => t.method === 'نقدي' && t.type === 'مدفوعات');
    
  const bankBalance = accountsWithBalances.length > 0 
    ? accountsWithBalances.filter(a => a.type === 'بنك').reduce((sum, a) => sum + a.currentBalance, 0)
    : getSum(t => (t.method === 'شيك' || t.method === 'تحويل بنكي') && t.type === 'مقبوضات') - 
      getSum(t => (t.method === 'شيك' || t.method === 'تحويل بنكي') && t.type === 'مدفوعات');

  const lowBalanceAccounts = accountsWithBalances.filter(
    a => a.minThreshold !== undefined && a.minThreshold > 0 && a.currentBalance < a.minThreshold
  );

  return (
    <div className="space-y-6">
      {lowBalanceAccounts.length > 0 && (
        <div className="bg-rose-50 border-r-4 border-rose-500 rounded-lg p-4 shadow-sm">
          <div className="flex items-start">
            <AlertTriangle className="w-5 h-5 text-rose-600 ml-3 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="text-rose-800 font-bold mb-1">تنبيه انخفاض رصيد</h3>
              <ul className="space-y-1 text-rose-700 text-sm">
                {lowBalanceAccounts.map(a => (
                  <li key={a.id}>
                    رصيد <strong>{a.name}</strong> ({a.currentBalance.toLocaleString()} ج.م) أقل من الحد الأدنى المحدد ({a.minThreshold?.toLocaleString()} ج.م).
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard 
          title="الرصيد الإجمالي" 
          value={totalBalance} 
          icon={<Wallet className="w-6 h-6 text-indigo-600" />} 
          colorClass="bg-indigo-50" 
          textColorClass="text-indigo-600"
        />
        <StatCard 
          title="إجمالي المقبوضات" 
          value={totalIncome} 
          icon={<ArrowDownRight className="w-6 h-6 text-emerald-600" />} 
          colorClass="bg-emerald-50"
          textColorClass="text-emerald-600"
        />
        <StatCard 
          title="إجمالي المدفوعات" 
          value={totalExpense} 
          icon={<ArrowUpRight className="w-6 h-6 text-rose-600" />} 
          colorClass="bg-rose-50"
          textColorClass="text-rose-600"
        />
        <StatCard 
          title="التسويات المعلقة" 
          value={0} 
          icon={<FileText className="w-6 h-6 text-amber-600" />} 
          colorClass="bg-amber-50"
          textColorClass="text-amber-600"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center">
            <Banknote className="w-5 h-5 ml-2 text-slate-500" />
            أرصدة الصناديق والبنوك
          </h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
              <span className="font-medium text-slate-700">النقدية بالخزينة</span>
              <span className="font-bold text-slate-900">{cashBalance.toLocaleString()} ج.م</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
              <span className="font-medium text-slate-700">أرصدة البنوك</span>
              <span className="font-bold text-slate-900">{bankBalance.toLocaleString()} ج.م</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
              <span className="font-medium text-slate-700">العهد النقدية</span>
              <span className="font-bold text-slate-900">0 ج.م</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center">
            <ArrowDownRight className="w-5 h-5 ml-2 text-slate-500" />
            أحدث الحركات
          </h3>
          <div className="space-y-3">
            {transactions.slice(0, 5).map(t => (
              <div key={t.id} className="flex justify-between items-center py-2 border-b border-slate-100 last:border-0">
                <div>
                  <p className="font-medium text-sm text-slate-800">{t.description}</p>
                  <p className="text-xs text-slate-500">{t.date} • {t.account}</p>
                </div>
                <div className={`font-bold text-sm ${t.type === 'مقبوضات' ? 'text-emerald-600' : t.type === 'مدفوعات' ? 'text-rose-600' : 'text-slate-600'}`}>
                  {t.type === 'مقبوضات' ? '+' : t.type === 'مدفوعات' ? '-' : ''}{t.amount.toLocaleString()} ج.م
                </div>
              </div>
            ))}
            {transactions.length === 0 && (
              <p className="text-sm text-slate-500 text-center py-4">لا توجد حركات مسجلة</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, colorClass, textColorClass }: any) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex items-center">
      <div className={`w-12 h-12 rounded-full flex items-center justify-center ml-4 ${colorClass}`}>
        {icon}
      </div>
      <div>
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <p className={`text-2xl font-bold ${textColorClass}`}>{value.toLocaleString()} ج.م</p>
      </div>
    </div>
  );
}
