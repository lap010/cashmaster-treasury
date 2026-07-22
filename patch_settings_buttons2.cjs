const fs = require('fs');
let code = fs.readFileSync('src/components/Settings.tsx', 'utf-8');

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

code = code.replace(/<button[^>]*onClick=\{\(\) => setIsClearModalOpen\(true\)\}[^>]*>[\s\S]*?<\/button>/, newClearButtons);

fs.writeFileSync('src/components/Settings.tsx', code);
