export function formatCurrency(amount: number): string {
  if (Number.isNaN(amount)) return "Rp 0";
  return "Rp " + Math.round(amount).toLocaleString("id-ID");
}
