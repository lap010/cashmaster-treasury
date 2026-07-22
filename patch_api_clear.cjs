const fs = require('fs');
let code = fs.readFileSync('src/api.ts', 'utf-8');

code = code.replace(
  'export const clearAllData = async (accessToken: string, spreadsheetId: string, password: string) => {',
  'export const clearAllData = async (accessToken: string, spreadsheetId: string, password: string, clearType: "transactions" | "all" = "all") => {'
);

code = code.replace(
  'body: JSON.stringify({ spreadsheetId, password }),',
  'body: JSON.stringify({ spreadsheetId, password, clearType }),'
);

fs.writeFileSync('src/api.ts', code);
