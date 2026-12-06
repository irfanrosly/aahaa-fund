'use client';

import { useState } from 'react';
import { Payment } from '@/types/database';
import { verifyPayment, rejectPayment } from '@/lib/actions/payments';
import { formatMYR } from '@/lib/utils/format';
import { Check, X, ExternalLink, Inbox } from 'lucide-react';

type PendingItem = Payment & {
  profiles: { full_name: string } | null;
  signed_url: string | null;
};

export function VerificationQueue({ items }: { items: PendingItem[] }) {
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  async function handleVerify(id: string) {
    setBusyId(id);
    try {
      await verifyPayment(id);
    } finally {
      setBusyId(null);
    }
  }

  async function handleReject(id: string) {
    if (!reason.trim()) return;
    setBusyId(id);
    try {
      await rejectPayment(id, reason.trim());
      setRejectingId(null);
      setReason('');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
        <h2 className="font-bold text-[#1E3A8A]">Pending Verifications</h2>
        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#F97316]/15 text-[#F97316]">
          {items.length} waiting
        </span>
      </div>

      {items.length === 0 ? (
        <div className="px-5 py-8 text-center text-slate-400 text-sm flex flex-col items-center gap-2">
          <Inbox className="w-6 h-6 text-slate-300" />
          <span>All receipts verified. Nothing pending.</span>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {items.map((item) => (
            <div key={item.id} className="p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-bold text-slate-900">
                    {item.profiles?.full_name ?? 'Member'} —{' '}
                    <span className="text-[#2563EB]">{formatMYR(item.amount)}</span>
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Transfer date: {item.paid_at} {item.notes ? `• "${item.notes}"` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {item.signed_url && (
                    <a
                      href={item.signed_url}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1"
                    >
                      View Receipt <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}

                  <button
                    disabled={busyId === item.id}
                    onClick={() => handleVerify(item.id)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" /> Verify
                  </button>

                  <button
                    disabled={busyId === item.id}
                    onClick={() => {
                      setRejectingId(rejectingId === item.id ? null : item.id);
                      setReason('');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" /> Reject
                  </button>
                </div>
              </div>

              {rejectingId === item.id && (
                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    placeholder="Reason (e.g. Receipt unclear, wrong amount)"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                  <button
                    onClick={() => handleReject(item.id)}
                    disabled={!reason.trim() || busyId === item.id}
                    className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    Confirm Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
