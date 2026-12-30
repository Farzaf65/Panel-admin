import { Currency } from '../types';

/**
 * Currency conversion and formatting utilities
 * 1 Toman = 10 Rials
 */

export const RIAL_TO_TOMAN_RATIO = 10;

export function convertToToman(amount: number, fromCurrency: Currency): number {
  if (fromCurrency === 'TOMAN') {
    return Math.round(amount);
  }
  return Math.round(amount / RIAL_TO_TOMAN_RATIO);
}

export function convertFromToman(amountInToman: number, toCurrency: Currency): number {
  if (toCurrency === 'TOMAN') {
    return Math.round(amountInToman);
  }
  return Math.round(amountInToman * RIAL_TO_TOMAN_RATIO);
}

export function formatCurrency(
  amountInToman: number,
  currency: Currency = 'TOMAN',
  showUnit: boolean = true
): string {
  const finalAmount = currency === 'TOMAN' ? amountInToman : amountInToman * RIAL_TO_TOMAN_RATIO;
  const formatted = new Intl.NumberFormat('fa-IR').format(finalAmount);
  if (!showUnit) return formatted;
  const unit = currency === 'TOMAN' ? 'تومان' : 'ریال';
  return `${formatted} ${unit}`;
}

export function formatNumber(num: number): string {
  return new Intl.NumberFormat('fa-IR').format(num);
}

export function toPersianDigits(str: string | number): string {
  const farsiDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(str).replace(/[0-9]/g, (w) => farsiDigits[+w]);
}
