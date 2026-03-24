import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function validateVAT(vat: string): boolean {
  if (!vat || vat.length !== 11 || !/^\d+$/.test(vat)) return false;
  let s = 0;
  for (let i = 0; i < 10; i++) {
    let n = parseInt(vat[i]);
    if (i % 2 !== 0) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    s += n;
  }
  const check = (10 - (s % 10)) % 10;
  return check === parseInt(vat[10]);
}

export function validateTaxCode(cf: string): boolean {
  if (!cf || cf.length !== 16) return false;
  return /^[A-Z]{6}\d{2}[A-Z]\d{2}[A-Z]\d{3}[A-Z]$/.test(cf.toUpperCase());
}

export function formatTimestamp(ts: number): string {
  return new Date(ts).toLocaleString('it-IT');
}
