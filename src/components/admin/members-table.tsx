'use client';

import { useState } from 'react';
import { MemberBalance } from '@/types/database';
import { buildWhatsAppSummary, formatMYR } from '@/lib/utils/format';
import { Copy, Check } from 'lucide-react';

export function MembersTable({ balances }: { balances: MemberBalance[] }) {
  const [copied, setCopied] = useState(false);

  async function handleCopyWhatsApp() {
    const text = buildWhatsAppSummary(balances);
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
        <div>
          <h2 className="font-bold text-[#1E3A8A]">Siblings Standing ({balances.length})</h2>
          <p className="text-xs text-slate-500">Live net balances including opening dues</p>
        </div>

        <button
          onClick={handleCopyWhatsApp}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold transition cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copied for WhatsApp!' : 'Copy WhatsApp Summary'}
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-100">
            <tr>
              <th className="px-5 py-3">Sibling</th>
              <th className="px-4 py-3 text-right">Monthly</th>
              <th className="px-4 py-3 text-right">Verified Paid</th>
              <th className="px-4 py-3 text-right">Pending</th>
              <th className="px-5 py-3 text-right">Net Balance</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {balances.map((m) => {
              const net = Number(m.net_balance) || 0;
              return (
                <tr key={m.user_id} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3.5 font-semibold text-slate-800">{m.full_name}</td>
                  <td className="px-4 py-3.5 text-right text-slate-600">
                    {formatMYR(m.monthly_commitment)}
                  </td>
                  <td className="px-4 py-3.5 text-right text-slate-700">
                    {formatMYR(m.total_verified_paid)}
                  </td>
                  <td className="px-4 py-3.5 text-right text-amber-600">
                    {Number(m.total_pending_paid) > 0 ? formatMYR(m.total_pending_paid) : '—'}
                  </td>
                  <td className="px-5 py-3.5 text-right font-bold">
                    <span
                      className={
                        net > 0
                          ? 'text-emerald-600'
                          : net < 0
                          ? 'text-[#F97316]'
                          : 'text-slate-700'
                      }
                    >
                      {net > 0 ? `+${formatMYR(net)}` : formatMYR(net)}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
