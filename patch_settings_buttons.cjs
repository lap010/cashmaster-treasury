const fs = require('fs');
let code = fs.readFileSync('src/components/Settings.tsx', 'utf-8');

code = code.replace(
  'const [isClearModalOpen, setIsClearModalOpen] = useState(false);',
  'const [isClearModalOpen, setIsClearModalOpen] = useState(false);\n  const [clearType, setClearType] = useState<"transactions" | "all">("all");'
);

code = code.replace(
  'await clearAllData(accessToken, spreadsheetId, clearPassword);',
  'await clearAllData(accessToken, spreadsheetId, clearPassword, clearType);'
);

const oldClearButton = `<button
                  onClick={() => setIsClearModalOpen(true)}
                  className="flex items-center justify-center gap-2 w-full p-4 bg-red-50 text-red-700 rounded-xl hover:bg-red-100 transition-colors border border-red-200"
                >
                  <Trash2 size={20} />
                  <span>مسح جميع البيانات (تصفير الخزينة)</span>
                </button>`;

const newClearButtons = `<button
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
                </button>`;

code = code.replace(oldClearButton, newClearButtons);

const oldModalText = `أنت على وشك مسح جميع البيانات (الحسابات، المعاملات، الشيكات). هذا الإجراء لا يمكن التراجع عنه.`;
const newModalText = `{clearType === 'transactions' ? 'أنت على وشك مسح جميع الحركات والأرصدة (العمليات، الشيكات، التحويلات). هذا الإجراء لا يمكن التراجع عنه.' : 'أنت على وشك مسح جميع البيانات كاملة بما في ذلك الحسابات والصلاحيات. هذا الإجراء لا يمكن التراجع عنه.'}`;

code = code.replace(oldModalText, newModalText);

fs.writeFileSync('src/components/Settings.tsx', code);
