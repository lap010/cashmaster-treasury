const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf-8');

const target = `    if (password !== "123pA$$w0rd") {
      return res.status(403).json({ error: "كلمة المرور غير صحيحة" });
    }
    const sheets = getSheetsClient(token);
    await sheets.spreadsheets.values.batchClear({
      spreadsheetId,
      requestBody: {
        ranges: [
          "Ledger!A2:Z",
          "Accounts!A2:Z",
          "Cheques!A2:Z",
          "Transfers!A2:Z",
          "Closings!A2:Z"
        ]
      }
    });`;

const replace = `    if (password !== "123pA$$w0rd") {
      return res.status(403).json({ error: "كلمة المرور غير صحيحة" });
    }
    const { clearType } = req.body;
    const sheets = getSheetsClient(token);
    let ranges = [
      "Ledger!A2:Z",
      "Transfers!A2:Z",
      "Closings!A2:Z",
      "Cheques!A2:Z",
      "Accounts!E2:E" // Assuming column E is the balance/opening balance? Wait, better to clear all accounts if requested, or just their amounts. Let's clear the entire Accounts for both, or just clear "Accounts!A2:Z" for both?
    ];
    
    if (clearType === 'transactions') {
       ranges = ["Ledger!A2:Z", "Transfers!A2:Z", "Closings!A2:Z"]; // Keeping accounts and cheques? No, the prompt says "مسح جميع الحركات والارصدة". Let's clear Accounts, Ledger, Transfers, Closings, Cheques.
       // Actually, let's make 'transactions' clear: Ledger, Transfers, Closings, Cheques.
       // And 'all' clear: Ledger, Transfers, Closings, Cheques, Accounts, Permissions.
    }
    
    if (clearType === 'transactions') {
        ranges = [
          "Ledger!A2:Z",
          "Accounts!A2:Z",
          "Cheques!A2:Z",
          "Transfers!A2:Z",
          "Closings!A2:Z"
        ];
    } else {
        ranges = [
          "Ledger!A2:Z",
          "Accounts!A2:Z",
          "Cheques!A2:Z",
          "Transfers!A2:Z",
          "Closings!A2:Z",
          "Permissions!A2:Z"
        ];
    }

    await sheets.spreadsheets.values.batchClear({
      spreadsheetId,
      requestBody: {
        ranges
      }
    });`;

code = code.replace(target, replace);
fs.writeFileSync('server.ts', code);
