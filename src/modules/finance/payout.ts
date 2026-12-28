export interface PayoutCalculation {
  grossAmount: number;
  taxAmount: number;
  netAmount: number;
}

/**
 * Calculates gross, 2.5% PPh withholding tax, and net IDR payout as whole integers.
 */
export function calculatePayout(
  grossAmount: number,
  taxRate = 0.025
): PayoutCalculation {
  const safeGross = Math.max(0, Math.round(grossAmount));
  const taxAmount = Math.round(safeGross * taxRate);
  const netAmount = safeGross - taxAmount;
  return { grossAmount: safeGross, taxAmount, netAmount };
}
