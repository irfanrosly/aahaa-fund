import { MemberBalance } from '@/types/database';

export function formatMYR(amount: number): string {
  const num = Number(amount) || 0;
  const abs = Math.abs(num).toFixed(2);
  return num < 0 ? `-RM${abs}` : `RM${abs}`;
}

export function buildWhatsAppSummary(balances: MemberBalance[]): string {
  const lines = balances.map((b) => {
    const net = Number(b.net_balance) || 0;
    if (net > 0) return `• ${b.full_name}: +RM${net.toFixed(2)} (Advance)`;
    if (net < 0) return `• ${b.full_name}: -RM${Math.abs(net).toFixed(2)} (Due)`;
    return `• ${b.full_name}: RM0.00 (Settled)`;
  });

  return [
    `*Family Collection Update*`,
    ``,
    ...lines,
    ``,
    `Upload receipts anytime via the portal.`,
  ].join('\n');
}
