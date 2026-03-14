import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount);
}

export function calculateGST(subtotal: number, taxRate: number, taxType: 'CGST_SGST' | 'IGST') {
  if (taxType === 'CGST_SGST') {
    const cgst = (subtotal * (taxRate / 2)) / 100;
    const sgst = cgst;
    return { cgst, sgst, igst: 0, totalTax: cgst + sgst };
  } else {
    const igst = (subtotal * taxRate) / 100;
    return { cgst: 0, sgst: 0, igst, totalTax: igst };
  }
}
