import express from "express";
import path from "path";
import { google } from "googleapis";
import { createServer as createViteServer } from "vite";

const app = express();
const PORT = 3000;

app.use(express.json());

const getSheetsClient = (accessToken: string) => {
  const auth = new google.auth.OAuth2();
  auth.setCredentials({ access_token: accessToken });
  return google.sheets({ version: "v4", auth });
};

const getDriveClient = (accessToken: string) => {
  const auth = new google.auth.OAuth2();
  auth.setCredentials({ access_token: accessToken });
  return google.drive({ version: "v3", auth });
};

app.post("/api/init", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: "No auth header" });
  const token = authHeader.split(" ")[1];

  try {
    const { spreadsheetId } = req.body;
    const sheets = getSheetsClient(token);
    const drive = getDriveClient(token);
    
    let targetSpreadsheetId = spreadsheetId;

    if (!targetSpreadsheetId) {
      // Check if it already exists
      const searchRes = await drive.files.list({
        q: "name = 'نظام إدارة الخزينة المتقدم - Treasury System' and mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false",
        spaces: "drive",
        fields: "files(id, name)",
      });

      if (searchRes.data.files && searchRes.data.files.length > 0) {
        targetSpreadsheetId = searchRes.data.files[0].id;
        
        // Ensure Permissions sheet exists
        const spreadsheet = await sheets.spreadsheets.get({ spreadsheetId: targetSpreadsheetId });
        const hasPermissions = spreadsheet.data.sheets?.find(s => s.properties?.title === "Permissions");
        if (!hasPermissions) {
          await sheets.spreadsheets.batchUpdate({
            spreadsheetId: targetSpreadsheetId,
            requestBody: {
              requests: [{ addSheet: { properties: { title: "Permissions", gridProperties: { frozenRowCount: 1 } } } }]
            }
          });
          await sheets.spreadsheets.values.update({
            spreadsheetId: targetSpreadsheetId,
            range: "Permissions!A1:C1",
            valueInputOption: "USER_ENTERED",
            requestBody: { values: [["ID", "البريد الإلكتروني", "الصلاحيات"]] }
          });
        }
      } else {
        const createRes = await sheets.spreadsheets.create({
          requestBody: {
            properties: { title: "نظام إدارة الخزينة المتقدم - Treasury System" },
            sheets: [
              { properties: { title: "Ledger", gridProperties: { frozenRowCount: 1 } } },
              { properties: { title: "Accounts", gridProperties: { frozenRowCount: 1 } } },
              { properties: { title: "Cheques", gridProperties: { frozenRowCount: 1 } } },
            { properties: { title: "Transfers", gridProperties: { frozenRowCount: 1 } } },
            { properties: { title: "Closings", gridProperties: { frozenRowCount: 1 } } },
              { properties: { title: "Permissions", gridProperties: { frozenRowCount: 1 } } }
          ],
        },
      });
      targetSpreadsheetId = createRes.data.spreadsheetId;
      
      await sheets.spreadsheets.values.update({
        spreadsheetId: targetSpreadsheetId,
        range: "Ledger!A1:J1",
        valueInputOption: "USER_ENTERED",
        requestBody: {
          values: [["ID", "التاريخ", "النوع", "طريقة الدفع", "الحساب", "التصنيف", "المبلغ", "المرجع", "البيان", "ملاحظات"]],
        },
      });

      await sheets.spreadsheets.values.update({
        spreadsheetId: targetSpreadsheetId,
        range: "Accounts!A1:E1",
        valueInputOption: "USER_ENTERED",
        requestBody: {
          values: [["ID", "اسم الحساب", "النوع", "الرصيد الافتتاحي", "تاريخ الرصيد"]],
        },
      });

      await sheets.spreadsheets.values.update({
        spreadsheetId: targetSpreadsheetId,
        range: "Cheques!A1:J1",
        valueInputOption: "USER_ENTERED",
        requestBody: {
          values: [["ID", "رقم الشيك", "النوع", "البنك", "المستفيد / الساحب", "المبلغ", "تاريخ الإصدار", "تاريخ الاستحقاق", "الحالة", "البيان"]],
        },
      });

      await sheets.spreadsheets.values.update({
        spreadsheetId: targetSpreadsheetId,
        range: "Transfers!A1:H1",
        valueInputOption: "USER_ENTERED",
        requestBody: {
          values: [["ID", "رقم المرجع", "من حساب", "إلى حساب", "المبلغ", "التاريخ", "البيان", "المنفذ"]],
        },
      });

      await sheets.spreadsheets.values.update({
        spreadsheetId: targetSpreadsheetId,
        range: "Permissions!A1:C1",
        valueInputOption: "USER_ENTERED",
        requestBody: {
          values: [["ID", "البريد الإلكتروني", "الصلاحيات"]],
        },
      });

      await sheets.spreadsheets.values.update({
        spreadsheetId: targetSpreadsheetId,
        range: "Closings!A1:H1",
        valueInputOption: "USER_ENTERED",
        requestBody: {
          values: [["ID", "التاريخ", "الحساب", "الرصيد الدفتري", "الرصيد الفعلي", "الفرق", "البيان / الملاحظات", "المنفذ"]],
        },
      });
      
      await sheets.spreadsheets.batchUpdate({
        spreadsheetId: targetSpreadsheetId,
        requestBody: {
          requests: [
            {
              repeatCell: {
                range: { sheetId: createRes.data.sheets?.[0]?.properties?.sheetId, startRowIndex: 0, endRowIndex: 1 },
                cell: { userEnteredFormat: { textFormat: { bold: true }, horizontalAlignment: "CENTER" } },
                fields: "userEnteredFormat(textFormat,horizontalAlignment)",
              },
            },
            {
              repeatCell: {
                range: { sheetId: createRes.data.sheets?.[1]?.properties?.sheetId, startRowIndex: 0, endRowIndex: 1 },
                cell: { userEnteredFormat: { textFormat: { bold: true }, horizontalAlignment: "CENTER" } },
                fields: "userEnteredFormat(textFormat,horizontalAlignment)",
              },
            },
            {
              repeatCell: {
                range: { sheetId: createRes.data.sheets?.[2]?.properties?.sheetId, startRowIndex: 0, endRowIndex: 1 },
                cell: { userEnteredFormat: { textFormat: { bold: true }, horizontalAlignment: "CENTER" } },
                fields: "userEnteredFormat(textFormat,horizontalAlignment)",
              },
            },
            {
              repeatCell: {
                range: { sheetId: createRes.data.sheets?.[3]?.properties?.sheetId, startRowIndex: 0, endRowIndex: 1 },
                cell: { userEnteredFormat: { textFormat: { bold: true }, horizontalAlignment: "CENTER" } },
                fields: "userEnteredFormat(textFormat,horizontalAlignment)",
              },
            },
            {
              repeatCell: {
                range: { sheetId: createRes.data.sheets?.[4]?.properties?.sheetId, startRowIndex: 0, endRowIndex: 1 },
                cell: { userEnteredFormat: { textFormat: { bold: true }, horizontalAlignment: "CENTER" } },
                fields: "userEnteredFormat(textFormat,horizontalAlignment)",
              },
            }
          ],
        },
      });
      }
    } else {
      const spreadsheet = await sheets.spreadsheets.get({ spreadsheetId: targetSpreadsheetId });
      const hasLedger = spreadsheet.data.sheets?.some(s => s.properties?.title === "Ledger");
      if (!hasLedger) {
        await sheets.spreadsheets.batchUpdate({
          spreadsheetId: targetSpreadsheetId,
          requestBody: {
            requests: [{ addSheet: { properties: { title: "Ledger", gridProperties: { frozenRowCount: 1 } } } }]
          }
        });
        await sheets.spreadsheets.values.update({
          spreadsheetId: targetSpreadsheetId,
          range: "Ledger!A1:J1",
          valueInputOption: "USER_ENTERED",
          requestBody: {
            values: [["ID", "التاريخ", "النوع", "طريقة الدفع", "الحساب", "التصنيف", "المبلغ", "المرجع", "البيان", "ملاحظات"]],
          },
        });
      }

      const hasAccounts = spreadsheet.data.sheets?.some(s => s.properties?.title === "Accounts");
      if (!hasAccounts) {
        await sheets.spreadsheets.batchUpdate({
          spreadsheetId: targetSpreadsheetId,
          requestBody: {
            requests: [{ addSheet: { properties: { title: "Accounts", gridProperties: { frozenRowCount: 1 } } } }]
          }
        });
        await sheets.spreadsheets.values.update({
          spreadsheetId: targetSpreadsheetId,
          range: "Accounts!A1:F1",
          valueInputOption: "USER_ENTERED",
          requestBody: {
            values: [["ID", "اسم الحساب", "النوع", "الرصيد الافتتاحي", "تاريخ الرصيد", "الحد الأدنى"]],
          },
        });
      }

      const hasCheques = spreadsheet.data.sheets?.some(s => s.properties?.title === "Cheques");
      if (!hasCheques) {
        await sheets.spreadsheets.batchUpdate({
          spreadsheetId: targetSpreadsheetId,
          requestBody: {
            requests: [{ addSheet: { properties: { title: "Cheques", gridProperties: { frozenRowCount: 1 } } } }]
          }
        });
        await sheets.spreadsheets.values.update({
          spreadsheetId: targetSpreadsheetId,
          range: "Cheques!A1:J1",
          valueInputOption: "USER_ENTERED",
          requestBody: {
            values: [["ID", "رقم الشيك", "النوع", "البنك", "المستفيد / الساحب", "المبلغ", "تاريخ الإصدار", "تاريخ الاستحقاق", "الحالة", "البيان"]],
          },
        });
      }

      const hasTransfers = spreadsheet.data.sheets?.some(s => s.properties?.title === "Transfers");
      if (!hasTransfers) {
        await sheets.spreadsheets.batchUpdate({
          spreadsheetId: targetSpreadsheetId,
          requestBody: {
            requests: [{ addSheet: { properties: { title: "Transfers", gridProperties: { frozenRowCount: 1 } } } }]
          }
        });
        await sheets.spreadsheets.values.update({
          spreadsheetId: targetSpreadsheetId,
          range: "Transfers!A1:H1",
          valueInputOption: "USER_ENTERED",
          requestBody: {
            values: [["ID", "رقم المرجع", "من حساب", "إلى حساب", "المبلغ", "التاريخ", "البيان", "المنفذ"]],
          },
        });
      }

      const hasClosings = spreadsheet.data.sheets?.some(s => s.properties?.title === "Closings");
      if (!hasClosings) {
        await sheets.spreadsheets.batchUpdate({
          spreadsheetId: targetSpreadsheetId,
          requestBody: {
            requests: [{ addSheet: { properties: { title: "Closings", gridProperties: { frozenRowCount: 1 } } } }]
          }
        });
        await sheets.spreadsheets.values.update({
          spreadsheetId: targetSpreadsheetId,
          range: "Closings!A1:H1",
          valueInputOption: "USER_ENTERED",
          requestBody: {
            values: [["ID", "التاريخ", "الحساب", "الرصيد الدفتري", "الرصيد الفعلي", "الفرق", "البيان / الملاحظات", "المنفذ"]],
          },
        });
      }
    }

    res.json({ spreadsheetId: targetSpreadsheetId });
  } catch (error: any) {
    if (error.code === 401 || error.code === 403 || (error.response && (error.response.status === 401 || error.response.status === 403)) || (error.message && (error.message.includes("deleted") || error.message.includes("invalid authentication credentials") || error.message.includes("Invalid Credentials")))) { console.error(error); return res.status(401).json({ error: "Unauthorized" }); } 
    console.error(error);  res.status(500).json({ error: error.message });
  }
});

app.delete("/api/transactions/:id", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: "No auth header" });
  const token = authHeader.split(" ")[1];
  const { id } = req.params;
  const spreadsheetId = req.query.spreadsheetId as string;

  try {
    const sheets = getSheetsClient(token);
    
    // Find the row index
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: "Ledger!A2:A",
    });
    
    const rows = response.data.values || [];
    const rowIndex = rows.findIndex(row => row[0] === id);
    
    if (rowIndex === -1) {
      return res.status(404).json({ error: "Transaction not found" });
    }
    
    // Instead of deleting the row dimension (which requires sheetId), we can just clear the row
    await sheets.spreadsheets.values.clear({
      spreadsheetId,
      range: `Ledger!A${rowIndex + 2}:J${rowIndex + 2}`,
    });

    res.json({ success: true });
  } catch (error: any) {
    if (error.code === 401 || error.code === 403 || (error.response && (error.response.status === 401 || error.response.status === 403)) || (error.message && (error.message.includes("deleted") || error.message.includes("invalid authentication credentials") || error.message.includes("Invalid Credentials")))) { console.error(error); return res.status(401).json({ error: "Unauthorized" }); } 
    console.error(error);  res.status(500).json({ error: error.message });
  }
});

app.delete("/api/accounts/:id", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: "No auth header" });
  const token = authHeader.split(" ")[1];
  const { id } = req.params;
  const spreadsheetId = req.query.spreadsheetId as string;

  try {
    const sheets = getSheetsClient(token);
    
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: "Accounts!A2:B",
    });
    
    const rows = response.data.values || [];
    const rowIndex = rows.findIndex(row => row[0] === id);
    
    if (rowIndex === -1) {
      return res.status(404).json({ error: "Account not found" });
    }
    
    const accountName = rows[rowIndex][1];
    
    await sheets.spreadsheets.values.clear({
      spreadsheetId,
      range: `Accounts!A${rowIndex + 2}:F${rowIndex + 2}`,
    });

    if (accountName) {
      // Find and clear transactions in Ledger
      const ledgerResponse = await sheets.spreadsheets.values.get({
        spreadsheetId,
        range: "Ledger!A2:E",
      });
      const ledgerRows = ledgerResponse.data.values || [];
      for (let i = 0; i < ledgerRows.length; i++) {
        if (ledgerRows[i][4] === accountName) {
          await sheets.spreadsheets.values.clear({
            spreadsheetId,
            range: `Ledger!A${i + 2}:J${i + 2}`,
          });
        }
      }
      
      // Find and clear transfers involving this account
      const transferResponse = await sheets.spreadsheets.values.get({
        spreadsheetId,
        range: "Transfers!A2:D",
      });
      const transferRows = transferResponse.data.values || [];
      for (let i = 0; i < transferRows.length; i++) {
        if (transferRows[i][2] === accountName || transferRows[i][3] === accountName) {
          await sheets.spreadsheets.values.clear({
            spreadsheetId,
            range: `Transfers!A${i + 2}:H${i + 2}`,
          });
        }
      }
    }

    res.json({ success: true });
  } catch (error: any) {
    if (error.code === 401 || error.code === 403 || (error.response && (error.response.status === 401 || error.response.status === 403)) || (error.message && (error.message.includes("deleted") || error.message.includes("invalid authentication credentials") || error.message.includes("Invalid Credentials")))) { console.error(error); return res.status(401).json({ error: "Unauthorized" }); } 
    console.error(error);  res.status(500).json({ error: error.message });
  }
});

app.get("/api/transactions", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: "No auth header" });
  const token = authHeader.split(" ")[1];
  const spreadsheetId = req.query.spreadsheetId as string;

  if (!spreadsheetId) return res.status(400).json({ error: "Missing spreadsheetId" });

  try {
    const sheets = getSheetsClient(token);
    
    // Fetch valid accounts to filter out orphaned transactions
    const accountsResponse = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: "Accounts!B2:B",
    });
    const validAccounts = new Set((accountsResponse.data.values || []).map(row => row[0]));

    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: "Ledger!A2:J",
    });

    const rows = response.data.values || [];
    const transactions = rows
      .filter(row => row[0] && validAccounts.has(row[4])) // Filter out cleared rows and orphaned transactions
      .map((row) => ({
      id: row[0] || "",
      date: row[1] || "",
      type: row[2] || "",
      method: row[3] || "",
      account: row[4] || "",
      category: row[5] || "",
      amount: parseFloat(row[6]) || 0,
      reference: row[7] || "",
      description: row[8] || "",
      notes: row[9] || "",
    }));

    res.json({ transactions });
  } catch (error: any) {
    if (error.code === 401 || error.code === 403 || (error.response && (error.response.status === 401 || error.response.status === 403)) || (error.message && (error.message.includes("deleted") || error.message.includes("invalid authentication credentials") || error.message.includes("Invalid Credentials")))) { console.error(error); return res.status(401).json({ error: "Unauthorized" }); } 
    console.error(error);  res.status(500).json({ error: error.message });
  }
});

app.post("/api/transactions", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: "No auth header" });
  const token = authHeader.split(" ")[1];
  
  const { spreadsheetId, date, type, method, account, category, amount, reference, description, notes } = req.body;
  const id = Date.now().toString();

  try {
    const sheets = getSheetsClient(token);
    await sheets.spreadsheets.values.append({
      spreadsheetId,
      range: "Ledger!A2:J",
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [[id, date, type, method, account, category, amount, reference || "", description || "", notes || ""]],
      },
    });

    res.json({ success: true, id });
  } catch (error: any) {
    if (error.code === 401 || error.code === 403 || (error.response && (error.response.status === 401 || error.response.status === 403)) || (error.message && (error.message.includes("deleted") || error.message.includes("invalid authentication credentials") || error.message.includes("Invalid Credentials")))) { console.error(error); return res.status(401).json({ error: "Unauthorized" }); } 
    console.error(error);  res.status(500).json({ error: error.message });
  }
});

app.get("/api/accounts", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: "No auth header" });
  const token = authHeader.split(" ")[1];
  const spreadsheetId = req.query.spreadsheetId as string;

  if (!spreadsheetId) return res.status(400).json({ error: "Missing spreadsheetId" });

  try {
    const sheets = getSheetsClient(token);
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: "Accounts!A2:F",
    });

    const rows = response.data.values || [];
    const accounts = rows
      .filter(row => row[0]) // Filter out cleared rows
      .map((row) => ({
      id: row[0] || "",
      name: row[1] || "",
      type: row[2] || "",
      openingBalance: parseFloat(row[3]) || 0,
      balanceDate: row[4] || "",
      minThreshold: parseFloat(row[5]) || 0,
    }));

    res.json({ accounts });
  } catch (error: any) {
    if (error.code === 401 || error.code === 403 || (error.response && (error.response.status === 401 || error.response.status === 403)) || (error.message && (error.message.includes("deleted") || error.message.includes("invalid authentication credentials") || error.message.includes("Invalid Credentials")))) { console.error(error); return res.status(401).json({ error: "Unauthorized" }); } 
    console.error(error);  res.status(500).json({ error: error.message });
  }
});

app.post("/api/accounts", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: "No auth header" });
  const token = authHeader.split(" ")[1];
  
  const { spreadsheetId, name, type, openingBalance, balanceDate, minThreshold } = req.body;
  const id = Date.now().toString();

  try {
    const sheets = getSheetsClient(token);
    await sheets.spreadsheets.values.append({
      spreadsheetId,
      range: "Accounts!A2:F",
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [[id, name, type, openingBalance, balanceDate || "", minThreshold || 0]],
      },
    });

    res.json({ success: true, id });
  } catch (error: any) {
    if (error.code === 401 || error.code === 403 || (error.response && (error.response.status === 401 || error.response.status === 403)) || (error.message && (error.message.includes("deleted") || error.message.includes("invalid authentication credentials") || error.message.includes("Invalid Credentials")))) { console.error(error); return res.status(401).json({ error: "Unauthorized" }); } 
    console.error(error);  res.status(500).json({ error: error.message });
  }
});

app.put("/api/accounts/:id", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: "No auth header" });
  const token = authHeader.split(" ")[1];
  
  const { spreadsheetId, name, type, openingBalance, balanceDate, minThreshold } = req.body;
  const { id } = req.params;

  try {
    const sheets = getSheetsClient(token);
    
    // First, find the row index for this account ID
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: "Accounts!A2:A",
    });
    
    const rows = response.data.values || [];
    const rowIndex = rows.findIndex(row => row[0] === id);
    
    if (rowIndex === -1) {
      return res.status(404).json({ error: "Account not found" });
    }
    
    if (name !== undefined) {
      // Full update
      const range = `Accounts!A${rowIndex + 2}:F${rowIndex + 2}`;
      await sheets.spreadsheets.values.update({
        spreadsheetId,
        range,
        valueInputOption: "USER_ENTERED",
        requestBody: {
          values: [[id, name, type, openingBalance, balanceDate, minThreshold || 0]],
        },
      });
    } else {
      // Just minThreshold update (legacy)
      const range = `Accounts!F${rowIndex + 2}`;
      await sheets.spreadsheets.values.update({
        spreadsheetId,
        range,
        valueInputOption: "USER_ENTERED",
        requestBody: {
          values: [[minThreshold]],
        },
      });
    }

    res.json({ success: true });
  } catch (error: any) {
    if (error.code === 401 || error.code === 403 || (error.response && (error.response.status === 401 || error.response.status === 403)) || (error.message && (error.message.includes("deleted") || error.message.includes("invalid authentication credentials") || error.message.includes("Invalid Credentials")))) { console.error(error); return res.status(401).json({ error: "Unauthorized" }); } 
    console.error(error);  res.status(500).json({ error: error.message });
  }
});

app.get("/api/cheques", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: "No auth header" });
  const token = authHeader.split(" ")[1];
  const spreadsheetId = req.query.spreadsheetId as string;

  if (!spreadsheetId) return res.status(400).json({ error: "Missing spreadsheetId" });

  try {
    const sheets = getSheetsClient(token);
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: "Cheques!A2:J",
    });

    const rows = response.data.values || [];
    const cheques = rows.map((row) => ({
      id: row[0] || "",
      chequeNumber: row[1] || "",
      type: row[2] || "",
      bank: row[3] || "",
      beneficiary: row[4] || "",
      amount: parseFloat(row[5]) || 0,
      issueDate: row[6] || "",
      dueDate: row[7] || "",
      status: row[8] || "",
      notes: row[9] || "",
    }));

    res.json({ cheques });
  } catch (error: any) {
    if (error.code === 401 || error.code === 403 || (error.response && (error.response.status === 401 || error.response.status === 403)) || (error.message && (error.message.includes("deleted") || error.message.includes("invalid authentication credentials") || error.message.includes("Invalid Credentials")))) { console.error(error); return res.status(401).json({ error: "Unauthorized" }); } 
    console.error(error);  res.status(500).json({ error: error.message });
  }
});

app.post("/api/cheques", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: "No auth header" });
  const token = authHeader.split(" ")[1];
  
  const { spreadsheetId, chequeNumber, type, bank, beneficiary, amount, issueDate, dueDate, status, notes } = req.body;
  const id = Date.now().toString();

  try {
    const sheets = getSheetsClient(token);
    await sheets.spreadsheets.values.append({
      spreadsheetId,
      range: "Cheques!A2:J",
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [[id, chequeNumber, type, bank, beneficiary, amount, issueDate || "", dueDate || "", status, notes || ""]],
      },
    });

    res.json({ success: true, id });
  } catch (error: any) {
    if (error.code === 401 || error.code === 403 || (error.response && (error.response.status === 401 || error.response.status === 403)) || (error.message && (error.message.includes("deleted") || error.message.includes("invalid authentication credentials") || error.message.includes("Invalid Credentials")))) { console.error(error); return res.status(401).json({ error: "Unauthorized" }); } 
    console.error(error);  res.status(500).json({ error: error.message });
  }
});

app.put("/api/cheques/:id/status", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: "No auth header" });
  const token = authHeader.split(" ")[1];
  
  const { spreadsheetId, status } = req.body;
  const { id } = req.params;

  try {
    const sheets = getSheetsClient(token);
    
    // First, find the row index for this cheque ID
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: "Cheques!A2:A",
    });
    
    const rows = response.data.values || [];
    const rowIndex = rows.findIndex(row => row[0] === id);
    
    if (rowIndex === -1) {
      return res.status(404).json({ error: "Cheque not found" });
    }
    
    // Update the status column (Column I, 0-indexed it's 8)
    const range = `Cheques!I${rowIndex + 2}`;
    
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range,
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [[status]],
      },
    });

    res.json({ success: true });
  } catch (error: any) {
    if (error.code === 401 || error.code === 403 || (error.response && (error.response.status === 401 || error.response.status === 403)) || (error.message && (error.message.includes("deleted") || error.message.includes("invalid authentication credentials") || error.message.includes("Invalid Credentials")))) { console.error(error); return res.status(401).json({ error: "Unauthorized" }); } 
    console.error(error);  res.status(500).json({ error: error.message });
  }
});

app.get("/api/transfers", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: "No auth header" });
  const token = authHeader.split(" ")[1];
  const spreadsheetId = req.query.spreadsheetId as string;

  if (!spreadsheetId) return res.status(400).json({ error: "Missing spreadsheetId" });

  try {
    const sheets = getSheetsClient(token);
    
    // Fetch valid accounts to filter out orphaned transfers
    const accountsResponse = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: "Accounts!B2:B",
    });
    const validAccounts = new Set((accountsResponse.data.values || []).map(row => row[0]));

    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: "Transfers!A2:H",
    });

    const rows = response.data.values || [];
    const transfers = rows
      .filter(row => row[0] && validAccounts.has(row[2]) && validAccounts.has(row[3])) // Only include if both from and to accounts exist
      .map((row) => ({
      id: row[0] || "",
      reference: row[1] || "",
      fromAccount: row[2] || "",
      toAccount: row[3] || "",
      amount: parseFloat(row[4]) || 0,
      date: row[5] || "",
      notes: row[6] || "",
      executor: row[7] || "",
    }));

    res.json({ transfers });
  } catch (error: any) {
    if (error.code === 401 || error.code === 403 || (error.response && (error.response.status === 401 || error.response.status === 403)) || (error.message && (error.message.includes("deleted") || error.message.includes("invalid authentication credentials") || error.message.includes("Invalid Credentials")))) { console.error(error); return res.status(401).json({ error: "Unauthorized" }); } 
    console.error(error);  res.status(500).json({ error: error.message });
  }
});

app.post("/api/transfers", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: "No auth header" });
  const token = authHeader.split(" ")[1];
  
  const { spreadsheetId, reference, fromAccount, toAccount, amount, date, notes, executor } = req.body;
  const id = Date.now().toString();

  try {
    const sheets = getSheetsClient(token);
    
    // Add to Transfers sheet
    await sheets.spreadsheets.values.append({
      spreadsheetId,
      range: "Transfers!A2:H",
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [[id, reference || id, fromAccount, toAccount, amount, date, notes || "", executor || ""]],
      },
    });

    // Also add to Ledger as a transfer to maintain balances in Dashboard and other places
    // We can add one generic transaction representing the transfer so that the accounts manager can parse it
    // Wait, earlier we handled 'تحويل' by looking at the category, but if we have 'fromAccount' and 'toAccount', we should insert two rows in Ledger.
    // Or we can just insert two rows: one for 'سحب' (fromAccount) and one for 'إيداع' (toAccount)
    const ledgerRows = [
      [id + "_out", date, "تحويل", "تحويل داخلي", fromAccount, "تحويل صادر", amount, reference || id, notes || `تحويل إلى ${toAccount}`],
      [id + "_in", date, "تحويل", "تحويل داخلي", toAccount, "تحويل وارد", amount, reference || id, notes || `تحويل من ${fromAccount}`]
    ];
    
    await sheets.spreadsheets.values.append({
      spreadsheetId,
      range: "Ledger!A2:J",
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: ledgerRows,
      },
    });

    res.json({ success: true, id });
  } catch (error: any) {
    if (error.code === 401 || error.code === 403 || (error.response && (error.response.status === 401 || error.response.status === 403)) || (error.message && (error.message.includes("deleted") || error.message.includes("invalid authentication credentials") || error.message.includes("Invalid Credentials")))) { console.error(error); return res.status(401).json({ error: "Unauthorized" }); } 
    console.error(error);  res.status(500).json({ error: error.message });
  }
});

app.get("/api/closings", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: "No auth header" });
  const token = authHeader.split(" ")[1];
  const spreadsheetId = req.query.spreadsheetId as string;

  if (!spreadsheetId) return res.status(400).json({ error: "Missing spreadsheetId" });

  try {
    const sheets = getSheetsClient(token);
    
    // Fetch valid accounts to filter out orphaned closings
    const accountsResponse = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: "Accounts!B2:B",
    });
    const validAccounts = new Set((accountsResponse.data.values || []).map(row => row[0]));

    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: "Closings!A2:H",
    });

    const rows = response.data.values || [];
    const closings = rows
      .filter(row => row[0] && validAccounts.has(row[2]))
      .map((row) => ({
      id: row[0] || "",
      date: row[1] || "",
      account: row[2] || "",
      bookBalance: parseFloat(row[3]) || 0,
      actualBalance: parseFloat(row[4]) || 0,
      difference: parseFloat(row[5]) || 0,
      notes: row[6] || "",
      executor: row[7] || "",
    }));

    res.json({ closings });
  } catch (error: any) {
    if (error.code === 401 || error.code === 403 || (error.response && (error.response.status === 401 || error.response.status === 403)) || (error.message && (error.message.includes("deleted") || error.message.includes("invalid authentication credentials") || error.message.includes("Invalid Credentials")))) { console.error(error); return res.status(401).json({ error: "Unauthorized" }); } 
    console.error(error);  res.status(500).json({ error: error.message });
  }
});

app.post("/api/closings", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: "No auth header" });
  const token = authHeader.split(" ")[1];
  
  const { spreadsheetId, date, account, bookBalance, actualBalance, difference, notes, executor } = req.body;
  const id = Date.now().toString();

  try {
    const sheets = getSheetsClient(token);
    
    // Add to Closings sheet
    await sheets.spreadsheets.values.append({
      spreadsheetId,
      range: "Closings!A2:H",
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [[id, date, account, bookBalance, actualBalance, difference, notes || "", executor || ""]],
      },
    });

    // If there is a difference, we need to create an adjusting entry in the Ledger
    if (difference !== 0) {
      const type = difference > 0 ? "إيداع" : "سحب";
      const category = "تسوية جردية";
      const amount = Math.abs(difference);
      const ledgerNotes = `تسوية جردية - ${notes || ""}`;
      
      await sheets.spreadsheets.values.append({
        spreadsheetId,
        range: "Ledger!A2:J",
        valueInputOption: "USER_ENTERED",
        requestBody: {
          values: [[id + "_adj", date, type, "أخرى", account, category, amount, `CLS-${id}`, ledgerNotes]],
        },
      });
    }

    res.json({ success: true, id });
  } catch (error: any) {
    if (error.code === 401 || error.code === 403 || (error.response && (error.response.status === 401 || error.response.status === 403)) || (error.message && (error.message.includes("deleted") || error.message.includes("invalid authentication credentials") || error.message.includes("Invalid Credentials")))) { console.error(error); return res.status(401).json({ error: "Unauthorized" }); } 
    console.error(error);  res.status(500).json({ error: error.message });
  }
});


app.get("/api/permissions", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: "No auth header" });
  const token = authHeader.split(" ")[1];
  const spreadsheetId = req.query.spreadsheetId as string;

  if (!spreadsheetId) return res.status(400).json({ error: "Missing spreadsheetId" });

  try {
    const sheets = getSheetsClient(token);
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: "Permissions!A2:C",
    });

    const rows = response.data.values || [];
    const permissions = rows.map((row: any) => ({
      id: row[0],
      email: row[1],
      tabs: row[2] ? row[2].split(",") : [],
    }));

    res.json({ permissions });
  } catch (error: any) {
    if (error.code === 401 || error.code === 403 || (error.response && (error.response.status === 401 || error.response.status === 403)) || (error.message && (error.message.includes("deleted") || error.message.includes("invalid authentication credentials") || error.message.includes("Invalid Credentials")))) { console.error(error); return res.status(401).json({ error: "Unauthorized" }); }
    console.error(error);  res.status(500).json({ error: error.message });
  }
});

app.post("/api/permissions", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: "No auth header" });
  const token = authHeader.split(" ")[1];
  
  const { spreadsheetId, email, tabs } = req.body;
  const id = Date.now().toString();

  try {
    const sheets = getSheetsClient(token);
    await sheets.spreadsheets.values.append({
      spreadsheetId,
      range: "Permissions!A:C",
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [[id, email, tabs.join(",")]],
      },
    });

    res.json({ id, email, tabs });
  } catch (error: any) {
    if (error.code === 401 || error.code === 403 || (error.response && (error.response.status === 401 || error.response.status === 403)) || (error.message && (error.message.includes("deleted") || error.message.includes("invalid authentication credentials") || error.message.includes("Invalid Credentials")))) { console.error(error); return res.status(401).json({ error: "Unauthorized" }); }
    console.error(error);  res.status(500).json({ error: error.message });
  }
});

app.delete("/api/permissions/:id", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: "No auth header" });
  const token = authHeader.split(" ")[1];
  const { id } = req.params;
  const spreadsheetId = req.query.spreadsheetId as string;

  try {
    const sheets = getSheetsClient(token);
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: "Permissions!A:A",
    });

    const rows = response.data.values || [];
    const rowIndex = rows.findIndex((row: any) => row[0] === id);

    if (rowIndex === -1) {
      return res.status(404).json({ error: "Permission not found" });
    }

    const sheetInfo = await sheets.spreadsheets.get({ spreadsheetId });
    const sheetId = sheetInfo.data.sheets?.find(s => s.properties?.title === "Permissions")?.properties?.sheetId;

    if (sheetId === undefined) {
      return res.status(404).json({ error: "Sheet not found" });
    }

    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: [
          {
            deleteDimension: {
              range: {
                sheetId: sheetId,
                dimension: "ROWS",
                startIndex: rowIndex,
                endIndex: rowIndex + 1,
              },
            },
          },
        ],
      },
    });

    res.json({ success: true });
  } catch (error: any) {
    if (error.code === 401 || error.code === 403 || (error.response && (error.response.status === 401 || error.response.status === 403)) || (error.message && (error.message.includes("deleted") || error.message.includes("invalid authentication credentials") || error.message.includes("Invalid Credentials")))) { console.error(error); return res.status(401).json({ error: "Unauthorized" }); }
    console.error(error);  res.status(500).json({ error: error.message });
  }
});

// restore endpoint
app.post("/api/restore", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: "No auth header" });
  const token = authHeader.split(" ")[1];
  
  const { spreadsheetId, data } = req.body;
  
  try {
    const sheets = getSheetsClient(token);
    const sheetInfo = await sheets.spreadsheets.get({ spreadsheetId });
    
    // Clear existing data
    const rangesToClear = ["Ledger!A2:Z", "Accounts!A2:Z", "Cheques!A2:Z", "Transfers!A2:Z", "Closings!A2:Z"];
    await sheets.spreadsheets.values.batchClear({
      spreadsheetId,
      requestBody: { ranges: rangesToClear },
    });

    // Prepare update requests
    const dataToUpdate = [];
    if (data.transactions && data.transactions.length > 0) {
      dataToUpdate.push({
        range: "Ledger!A2:J",
        values: data.transactions.map((t: any) => [t.id, t.date, t.type, t.method, t.account, t.category, t.amount, t.reference, t.description, t.notes])
      });
    }
    if (data.accounts && data.accounts.length > 0) {
      dataToUpdate.push({
        range: "Accounts!A2:E",
        values: data.accounts.map((a: any) => [a.id, a.name, a.type, a.openingBalance, a.balanceDate])
      });
    }
    if (data.cheques && data.cheques.length > 0) {
      dataToUpdate.push({
        range: "Cheques!A2:J",
        values: data.cheques.map((c: any) => [c.id, c.chequeNumber, c.type, c.bank, c.beneficiary, c.amount, c.issueDate, c.dueDate, c.status, c.notes])
      });
    }
    // Note: Assuming we also want to backup transfers and closings if they are in the JSON
    if (data.transfers && data.transfers.length > 0) {
      dataToUpdate.push({
        range: "Transfers!A2:H",
        values: data.transfers.map((t: any) => [t.id, t.reference, t.fromAccount, t.toAccount, t.amount, t.date, t.notes, t.executor])
      });
    }
    if (data.closings && data.closings.length > 0) {
      dataToUpdate.push({
        range: "Closings!A2:H",
        values: data.closings.map((c: any) => [c.id, c.date, c.account, c.bookBalance, c.actualBalance, c.difference, c.notes, c.executor])
      });
    }
    
    if (dataToUpdate.length > 0) {
      await sheets.spreadsheets.values.batchUpdate({
        spreadsheetId,
        requestBody: {
          valueInputOption: "USER_ENTERED",
          data: dataToUpdate
        }
      });
    }

    res.json({ success: true });
  } catch (error: any) {
    if (error.code === 401 || error.code === 403 || (error.response && (error.response.status === 401 || error.response.status === 403)) || (error.message && (error.message.includes("deleted") || error.message.includes("invalid authentication credentials") || error.message.includes("Invalid Credentials")))) { console.error(error); return res.status(401).json({ error: "Unauthorized" }); }
    console.error(error);  res.status(500).json({ error: error.message });
  }
});

app.post("/api/clear-all", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: "No auth header" });
  const token = authHeader.split(" ")[1];
  try {
    const { spreadsheetId, password } = req.body;
    if (password !== "123pA$w0rd") {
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
    });
    res.json({ success: true });
  } catch (error: any) {
    if (error.code === 401 || error.code === 403 || (error.response && (error.response.status === 401 || error.response.status === 403)) || (error.message && (error.message.includes("deleted") || error.message.includes("invalid authentication credentials") || error.message.includes("Invalid Credentials")))) { console.error(error); return res.status(401).json({ error: "Unauthorized" }); } 
    console.error(error);  res.status(500).json({ error: error.message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
