import { MemberBalance } from '@/types/database';
import { formatMYR } from '@/lib/utils/format';
import { CheckCircle2, AlertCircle, TrendingUp, Clock } from 'lucide-react';

export function BalanceCard({ balance }: { balance: MemberBalance }) {
  const net = Number(balance.net_balance) || 0;
  const isAdvance = net > 0;
  const isOverdue = net < 0;

  return (
    <div className="rounded-2xl bg-[#1E3A8A] text-white p-6 shadow-md space-y-4">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-blue-200 text-sm font-medium">Your Net Standing</p>
          <p className="text-4xl font-extrabold tracking-tight mt-1">
            {isAdvance ? `+${formatMYR(net)}` : formatMYR(net)}
          </p>
        </div>

        {isAdvance && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
            <TrendingUp className="w-3.5 h-3.5" />
            {Math.abs(balance.months_delta)} mo advance
          </span>
        )}
        {isOverdue && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#F97316] text-white">
            <AlertCircle className="w-3.5 h-3.5" />
            {Math.abs(balance.months_delta)} mo overdue
          </span>
        )}
        {!isAdvance && !isOverdue && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/30 text-blue-100 border border-blue-400/30">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Settled
          </span>
        )}
      </div>

      {Number(balance.total_pending_paid) > 0 && (
        <div className="flex items-center gap-2 text-xs bg-white/10 rounded-lg px-3 py-2 text-amber-200">
          <Clock className="w-4 h-4 shrink-0" />
          <span>
            <strong>{formatMYR(balance.total_pending_paid)}</strong> pending treasurer verification.
          </span>
        </div>
      )}

      <div className="grid grid-cols-3 gap-2 pt-3 border-t border-blue-800 text-xs">
        <div>
          <p className="text-blue-300">Monthly Rate</p>
          <p className="font-semibold text-sm">{formatMYR(balance.monthly_commitment)}</p>
        </div>
        <div>
          <p className="text-blue-300">Verified Paid</p>
          <p className="font-semibold text-sm">{formatMYR(balance.total_verified_paid)}</p>
        </div>
        <div>
          <p className="text-blue-300">Opening Bal</p>
          <p className="font-semibold text-sm">{formatMYR(balance.opening_balance)}</p>
        </div>
      </div>
    </div>
  );
}
