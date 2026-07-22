export interface Transaction {
  id: string;
  date: string;
  type: string;
  method: string;
  account: string;
  category: string;
  amount: number;
  reference: string;
  description: string;
  notes?: string;
}

export interface Account {
  id: string;
  name: string;
  type: string;
  openingBalance: number;
  balanceDate: string;
  minThreshold?: number;
}

export interface Cheque {
  id: string;
  chequeNumber: string;
  type: string; // 'صادر' | 'وارد'
  bank: string;
  beneficiary: string;
  amount: number;
  issueDate: string;
  dueDate: string;
  status: string; // 'تحت التحصيل' | 'محصل' | 'مرفوض' | 'مرتجع' | 'مدفوع' | 'غير مدفوع'
  notes: string;
}

export interface Transfer {
  id: string;
  reference: string;
  fromAccount: string;
  toAccount: string;
  amount: number;
  date: string;
  notes: string;
  executor: string;
}

export interface Closing {
  id: string;
  date: string;
  account: string;
  bookBalance: number;
  actualBalance: number;
  difference: number;
  notes: string;
  executor: string;
}

export type TabType = 
  | 'dashboard' 
  | 'transactions' 
  | 'accounts' 
  | 'cheques' 
  | 'transfers' 
  | 'closings'
  | 'reports'
  | 'custodies'
  | 'settings';

export interface Permission {
  id: string;
  email: string;
  tabs: string[];
}
