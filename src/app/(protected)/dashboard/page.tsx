import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { Expense, MemberBalance, MonthlyDue, Payment, PoolSummary } from '@/types/database';
import { BalanceCard } from '@/components/dashboard/balance-card';
import { SubmitPaymentModal } from '@/components/dashboard/submit-payment-modal';
import { LedgerTimeline } from '@/components/dashboard/ledger-timeline';
import { formatMYR } from '@/lib/utils/format';

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const [balanceRes, duesRes, paymentsRes, poolRes, expensesRes] = await Promise.all([
    supabase.from('member_balances').select('*').eq('user_id', user.id).single(),
    supabase.from('monthly_dues').select('*').eq('user_id', user.id).order('billing_month', { ascending: false }),
    supabase.from('payments').select('*').eq('user_id', user.id).order('paid_at', { ascending: false }),
    supabase.rpc('get_pool_summary').single(),
    supabase.from('expenses').select('*').order('spent_at', { ascending: false }).limit(5),
  ]);

  const balance = balanceRes.data as MemberBalance;
  const dues = (duesRes.data ?? []) as MonthlyDue[];
  const rawPayments = (paymentsRes.data ?? []) as Payment[];
  const pool = poolRes.data as PoolSummary | null;
  const expenses = (expensesRes.data ?? []) as Expense[];

  const paymentsWithUrls = await Promise.all(
    rawPayments.map(async (p) => {
      if (!p.receipt_url) return { ...p, signed_url: null };
      const { data } = await supabase.storage.from('receipts').createSignedUrl(p.receipt_url, 900);
      return { ...p, signed_url: data?.signedUrl ?? null };
    })
  );

  return (
    <div className="max-w-3xl mx-auto px-4 pt-6 pb-16 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Family Ledger</p>
          <h1 className="text-2xl font-bold text-[#1E3A8A]">Hi, {balance?.full_name}</h1>
        </div>
        <SubmitPaymentModal userId={user.id} defaultAmount={balance?.monthly_commitment ?? 100} />
      </div>

      {balance && <BalanceCard balance={balance} />}

      {pool && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs text-slate-500">Group Pool Remaining</p>
              <p className="text-lg font-bold text-[#1E3A8A]">{formatMYR(pool.remaining_pool_cash)}</p>
            </div>
            <div className="flex gap-6 text-sm">
              <div>
                <p className="text-xs text-slate-400">Net Collected</p>
                <p className="font-semibold text-slate-700">{formatMYR(pool.total_verified_collected)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Total Spent</p>
                <p className="font-semibold text-slate-700">{formatMYR(pool.total_expenses_spent)}</p>
              </div>
            </div>
          </div>

          {expenses.length > 0 && (
            <div className="pt-3 border-t border-slate-100 space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Recent Shared Expenses
              </p>
              {expenses.map((exp) => (
                <div key={exp.id} className="flex items-center justify-between text-xs text-slate-600">
                  <span>
                    {exp.title} <span className="text-slate-400">({exp.spent_at})</span>
                  </span>
                  <span className="font-semibold text-slate-800">-{formatMYR(exp.amount)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <LedgerTimeline
        openingBalance={balance?.opening_balance ?? 0}
        dues={dues}
        payments={paymentsWithUrls}
      />
    </div>
  );
}
