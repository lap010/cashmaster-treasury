const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf-8');

const targetNav = `<NavItem tab="reports" icon={<FileText className="w-5 h-5" />} label="التقارير" />`;
const replaceNav = `{allowedTabs.includes('reports') && <NavItem tab="reports" icon={<FileText className="w-5 h-5" />} label="التقارير" />}
            {allowedTabs.includes('settings') && <NavItem tab="settings" icon={<SettingsIcon className="w-5 h-5" />} label="الإعدادات" />}`;

code = code.replace(targetNav, replaceNav);

// Hide other tabs that are not allowed
code = code.replace(/<NavItem tab="dashboard"/, "{allowedTabs.includes('dashboard') && <NavItem tab=\"dashboard\"");
code = code.replace(/label="لوحة المؤشرات" \/>/, "label=\"لوحة المؤشرات\" />}");
code = code.replace(/<NavItem tab="transactions"/, "{allowedTabs.includes('transactions') && <NavItem tab=\"transactions\"");
code = code.replace(/label="دفتر اليومية" \/>/, "label=\"دفتر اليومية\" />}");
code = code.replace(/<NavItem tab="accounts"/, "{allowedTabs.includes('accounts') && <NavItem tab=\"accounts\"");
code = code.replace(/label="الخزينة والبنوك" \/>/, "label=\"الخزينة والبنوك\" />}");
code = code.replace(/<NavItem tab="custodies"/, "{allowedTabs.includes('custodies') && <NavItem tab=\"custodies\"");
code = code.replace(/label="إدارة العهد" \/>/, "label=\"إدارة العهد\" />}");
code = code.replace(/<NavItem tab="cheques"/, "{allowedTabs.includes('cheques') && <NavItem tab=\"cheques\"");
code = code.replace(/label="الشيكات" \/>/, "label=\"الشيكات\" />}");
code = code.replace(/<NavItem tab="transfers"/, "{allowedTabs.includes('transfers') && <NavItem tab=\"transfers\"");
code = code.replace(/label="التحويلات" \/>/, "label=\"التحويلات\" />}");
code = code.replace(/<NavItem tab="closings"/, "{allowedTabs.includes('closings') && <NavItem tab=\"closings\"");
code = code.replace(/label="الإقفالات" \/>/, "label=\"الإقفالات\" />}");

const targetRender = `{activeTab === 'reports' && (
                <Reports 
                  transactions={transactions} 
                  accounts={accounts}
                  accessToken={accessToken}
                  spreadsheetId={spreadsheetId}
                  onDataChanged={loadData}
                />
              )}`;
const replaceRender = `{activeTab === 'reports' && (
                <Reports 
                  transactions={transactions} 
                  accounts={accounts}
                  accessToken={accessToken}
                  spreadsheetId={spreadsheetId}
                  onDataChanged={loadData}
                />
              )}
              {activeTab === 'settings' && (
                <Settings
                  accessToken={accessToken}
                  spreadsheetId={spreadsheetId}
                  onUnauthorized={onLogout}
                  onDataRestored={loadData}
                  transactions={transactions}
                  accounts={accounts}
                  cheques={cheques}
                />
              )}`;

code = code.replace(targetRender, replaceRender);

fs.writeFileSync('src/App.tsx', code);
