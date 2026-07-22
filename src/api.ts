import { Transaction, Account, Cheque, Transfer, Closing } from './types';

export const fetchTransactions = async (accessToken: string, spreadsheetId: string): Promise<Transaction[]> => {
  const res = await fetch(`/api/transactions?spreadsheetId=${spreadsheetId}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    if (res.status === 401) throw new Error("Unauthorized"); throw new Error("Failed to fetch");
  }
  const data = await res.json();
  return data.transactions;
};

export const createTransaction = async (
  accessToken: string,
  spreadsheetId: string,
  payload: Omit<Transaction, 'id'>
) => {
  const res = await fetch("/api/transactions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      spreadsheetId,
      ...payload,
    }),
  });
  if (!res.ok) {
    if (res.status === 401) throw new Error("Unauthorized"); throw new Error("Failed to save");
  }
  return res.json();
};

export const deleteTransaction = async (accessToken: string, spreadsheetId: string, id: string) => {
  const res = await fetch(`/api/transactions/${id}?spreadsheetId=${spreadsheetId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    if (res.status === 401) throw new Error("Unauthorized"); throw new Error("Failed to delete transaction");
  }
  return res.json();
};

export const fetchAccounts = async (accessToken: string, spreadsheetId: string): Promise<Account[]> => {
  const res = await fetch(`/api/accounts?spreadsheetId=${spreadsheetId}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    if (res.status === 401) throw new Error("Unauthorized"); throw new Error("Failed to fetch accounts");
  }
  const data = await res.json();
  return data.accounts;
};

export const createAccount = async (
  accessToken: string,
  spreadsheetId: string,
  payload: Omit<Account, 'id'>
) => {
  const res = await fetch("/api/accounts", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      spreadsheetId,
      ...payload,
    }),
  });
  if (!res.ok) {
    if (res.status === 401) throw new Error("Unauthorized"); throw new Error("Failed to save account");
  }
  return res.json();
};

export const deleteAccount = async (accessToken: string, spreadsheetId: string, id: string) => {
  const res = await fetch(`/api/accounts/${id}?spreadsheetId=${spreadsheetId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    if (res.status === 401) throw new Error("Unauthorized"); throw new Error("Failed to delete account");
  }
  return res.json();
};

export const updateAccountThreshold = async (
  accessToken: string,
  spreadsheetId: string,
  accountId: string,
  minThreshold: number
) => {
  const res = await fetch(`/api/accounts/${accountId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      spreadsheetId,
      minThreshold,
    }),
  });
  if (!res.ok) {
    if (res.status === 401) throw new Error("Unauthorized"); throw new Error("Failed to update account threshold");
  }
  return res.json();
};

export const fetchCheques = async (accessToken: string, spreadsheetId: string): Promise<Cheque[]> => {
  const res = await fetch(`/api/cheques?spreadsheetId=${spreadsheetId}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    if (res.status === 401) throw new Error("Unauthorized"); throw new Error("Failed to fetch cheques");
  }
  const data = await res.json();
  return data.cheques;
};

export const createCheque = async (
  accessToken: string,
  spreadsheetId: string,
  payload: Omit<Cheque, 'id'>
) => {
  const res = await fetch("/api/cheques", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      spreadsheetId,
      ...payload,
    }),
  });
  if (!res.ok) {
    if (res.status === 401) throw new Error("Unauthorized"); throw new Error("Failed to save cheque");
  }
  return res.json();
};

export const updateChequeStatus = async (
  accessToken: string,
  spreadsheetId: string,
  chequeId: string,
  status: string
) => {
  const res = await fetch(`/api/cheques/${chequeId}/status`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      spreadsheetId,
      status,
    }),
  });
  if (!res.ok) {
    if (res.status === 401) throw new Error("Unauthorized"); throw new Error("Failed to update cheque status");
  }
  return res.json();
};

export const fetchTransfers = async (accessToken: string, spreadsheetId: string): Promise<Transfer[]> => {
  const res = await fetch(`/api/transfers?spreadsheetId=${spreadsheetId}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    if (res.status === 401) throw new Error("Unauthorized"); throw new Error("Failed to fetch transfers");
  }
  const data = await res.json();
  return data.transfers;
};

export const createTransfer = async (
  accessToken: string,
  spreadsheetId: string,
  payload: Omit<Transfer, 'id'>
) => {
  const res = await fetch("/api/transfers", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      spreadsheetId,
      ...payload,
    }),
  });
  if (!res.ok) {
    if (res.status === 401) throw new Error("Unauthorized"); throw new Error("Failed to save transfer");
  }
  return res.json();
};

export const fetchClosings = async (accessToken: string, spreadsheetId: string): Promise<Closing[]> => {
  const res = await fetch(`/api/closings?spreadsheetId=${spreadsheetId}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    if (res.status === 401) throw new Error("Unauthorized"); throw new Error("Failed to fetch closings");
  }
  const data = await res.json();
  return data.closings;
};

export const createClosing = async (
  accessToken: string,
  spreadsheetId: string,
  payload: Omit<Closing, 'id'>
) => {
  const res = await fetch("/api/closings", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      spreadsheetId,
      ...payload,
    }),
  });
  if (!res.ok) {
    if (res.status === 401) throw new Error("Unauthorized"); throw new Error("Failed to save closing");
  }
  return res.json();
};

export const clearAllData = async (accessToken: string, spreadsheetId: string, password: string, clearType: "transactions" | "all" = "all") => {
  const res = await fetch("/api/clear-all", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ spreadsheetId, password, clearType }),
  });
  if (!res.ok) {
    if (res.status === 401) throw new Error("Unauthorized");
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || "Failed to clear data");
  }
  return res.json();
};

export const updateAccount = async (
  accessToken: string,
  spreadsheetId: string,
  account: Account
) => {
  const res = await fetch(`/api/accounts/${account.id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      spreadsheetId,
      name: account.name,
      type: account.type,
      openingBalance: account.openingBalance,
      balanceDate: account.balanceDate,
      minThreshold: account.minThreshold,
    }),
  });
  if (!res.ok) {
    if (res.status === 401) throw new Error("Unauthorized"); throw new Error("Failed to update account");
  }
  return res.json();
};

import { Permission } from './types';

export const fetchPermissions = async (accessToken: string, spreadsheetId: string): Promise<Permission[]> => {
  const res = await fetch(`/api/permissions?spreadsheetId=${spreadsheetId}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    if (res.status === 401) throw new Error("Unauthorized"); throw new Error("Failed to fetch");
  }
  const data = await res.json();
  return data.permissions || [];
};

export const createPermission = async (
  accessToken: string,
  spreadsheetId: string,
  payload: Omit<Permission, 'id'>
) => {
  const res = await fetch("/api/permissions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      spreadsheetId,
      ...payload,
    }),
  });
  if (!res.ok) {
    if (res.status === 401) throw new Error("Unauthorized"); throw new Error("Failed to save");
  }
  return res.json();
};

export const deletePermission = async (accessToken: string, spreadsheetId: string, id: string) => {
  const res = await fetch(`/api/permissions/${id}?spreadsheetId=${spreadsheetId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    if (res.status === 401) throw new Error("Unauthorized"); throw new Error("Failed to delete");
  }
};

export const restoreData = async (accessToken: string, spreadsheetId: string, data: any) => {
  const res = await fetch("/api/restore", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      spreadsheetId,
      data,
    }),
  });
  if (!res.ok) {
    if (res.status === 401) throw new Error("Unauthorized"); throw new Error("Failed to restore");
  }
  return res.json();
};
