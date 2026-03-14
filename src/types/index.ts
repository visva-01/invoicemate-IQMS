export type TaxType = 'CGST_SGST' | 'IGST';
export type DocumentType = 'quotation' | 'invoice';
export type DocumentStatus = 'draft' | 'sent' | 'pending' | 'partial' | 'paid' | 'overdue';

export interface BusinessSettings {
  businessName: string;
  gstin: string;
  address: string;
  phone: string;
  email: string;
  logoUrl: string;
  defaultTaxRate: number;
  defaultTaxType: TaxType;
  bankDetails?: string;
}

export interface Client {
  id: string;
  name: string;
  email: string;
  phone: string;
  gstin?: string;
  address?: string;
}

export interface LineItem {
  id: string;
  description: string;
  hsnSac?: string;
  quantity: number;
  rate: number;
  amount: number;
}

export interface Document {
  id: string;
  type: DocumentType;
  number: string;
  clientId: string;
  date: string;
  dueDate?: string;
  items: LineItem[];
  subtotal: number;
  taxRate: number;
  taxType: TaxType;
  cgstAmount?: number;
  sgstAmount?: number;
  igstAmount?: number;
  totalTax: number;
  grandTotal: number;
  status?: DocumentStatus;
  amountPaid: number;
  notes?: string;
  terms?: string;
}
