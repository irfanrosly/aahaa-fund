'use client';

import { MonthlyDue, Payment } from '@/types/database';
import { deletePendingPayment } from '@/lib/actions/payments';
import { formatMYR } from '@/lib/utils/format';
import { ArrowDownLeft, ArrowUpRight, ExternalLink, Trash2 } from 'lucide-react';

type PaymentWithUrl = Payment & { signed_url: string | null };

export function LedgerTimeline({
  openingBalance,
  dues,
  payments,
}: {
  openingBalance: number;
  dues: MonthlyDue[];
  payments: PaymentWithUrl[];
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
        <h2 className="font-bold text-[#1E3A8A]">Your Ledger History</h2>
        <span className="text-xs text-slate-400">Opening: {formatMYR(openingBalance)}</span>
      </div>

      <div className="divide-y divide-slate-100">
        {payments.map((p) => (
          <div key={p.id} className="px-5 py-3.5 flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 p-2 rounded-lg bg-emerald-50 text-emerald-600">
                <ArrowDownLeft className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-sm text-slate-800">
                    Transfer — {formatMYR(p.amount)}
                  </p>
                  <StatusBadge status={p.status} />
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {p.paid_at} {p.notes ? `• ${p.notes}` : ''}
                </p>
                {p.status === 'rejected' && p.rejection_reason && (
                  <p className="text-xs text-red-600 mt-1 font-medium">
                    Reason: {p.rejection_reason}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {p.signed_url && (
                <a
                  href={p.signed_url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-[#2563EB] hover:underline inline-flex items-center gap-1"
                >
                  Receipt <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {p.status === 'pending' && (
                <button
                  onClick={() => deletePendingPayment(p.id, p.receipt_url)}
                  title="Delete pending submission"
                  className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}

        {dues.map((d) => (
          <div key={d.id} className="px-5 py-3.5 flex items-center justify-between gap-3 bg-slate-50/50">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-slate-100 text-slate-500">
                <ArrowUpRight className="w-4 h-4" />
              </div>
              <div>
                <p className="font-medium text-sm text-slate-700">
                  Monthly Due ({d.billing_month.slice(0, 7)})
                </p>
                {d.notes && <p className="text-xs text-slate-400">{d.notes}</p>}
              </div>
            </div>
            <p className="text-sm font-semibold text-slate-600">-{formatMYR(d.amount_due)}</p>
          </div>
        ))}

        {payments.length === 0 && dues.length === 0 && (
          <p className="px-5 py-8 text-center text-sm text-slate-400">
            No transactions yet. Carry-forward balance: {formatMYR(openingBalance)}.
          </p>
        )}
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: Payment['status'] }) {
  if (status === 'verified') {
    return (
      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-700">
        Verified
      </span>
    );
  }
  if (status === 'rejected') {
    return (
      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-100 text-red-700">
        Rejected
      </span>
    );
  }
  return (
    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800">
      Pending
    </span>
  );
}
