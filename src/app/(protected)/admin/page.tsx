import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { Expense, MemberBalance, Payment } from '@/types/database';
import { VerificationQueue } from '@/components/admin/verification-queue';
import { MembersTable } from '@/components/admin/members-table';
import { AdminQuickModals } from '@/components/admin/admin-quick-modals';
import { deleteExpense } from '@/lib/actions/expenses';
import { formatMYR } from '@/lib/utils/format';

type PendingPaymentRow = Payment & {
  profiles: { full_name: string } | null;
  signed_url: string | null;
};

export default async function AdminPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'admin') redirect('/dashboard');

  const [balancesRes, pendingRes, expensesRes] = await Promise.all([
    supabase.from('member_balances').select('*').order('full_name'),
    supabase
      .from('payments')
      .select('*, profiles!payments_user_id_fkey(full_name)')
      .eq('status', 'pending')
      .order('created_at', { ascending: true }),
    supabase.from('expenses').select('*').order('spent_at', { ascending: false }).limit(15),
  ]);

  const balances = (balancesRes.data ?? []) as MemberBalance[];
  const rawPending = pendingRes.data ?? [];
  const expenses = (expensesRes.data ?? []) as Expense[];

  const pendingWithUrls: PendingPaymentRow[] = await Promise.all(
    rawPending.map(async (p) => {
      if (!p.receipt_url) return { ...p, signed_url: null };
      const { data } = await supabase.storage.from('receipts').createSignedUrl(p.receipt_url, 900);
      return { ...p, signed_url: data?.signedUrl ?? null };
    })
  );

  return (
    <div className="max-w-4xl mx-auto px-4 pt-6 pb-16 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#F97316]">Treasurer Console</p>
          <h1 className="text-2xl font-bold text-[#1E3A8A]">Family Collection Overview</h1>
        </div>
        <AdminQuickModals members={balances} />
      </div>

      <VerificationQueue items={pendingWithUrls} />

      <MembersTable balances={balances} />

      {/* Shared Expenses Management */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="font-bold text-[#1E3A8A]">Shared Fund Expenses</h2>
        </div>
        {expenses.length === 0 ? (
          <p className="px-5 py-6 text-center text-sm text-slate-400">No shared expenses logged yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {expenses.map((exp) => (
              <div key={exp.id} className="px-5 py-3 flex items-center justify-between text-sm">
                <div>
                  <p className="font-semibold text-slate-800">{exp.title}</p>
                  <p className="text-xs text-slate-400">
                    {exp.spent_at} {exp.notes ? `• ${exp.notes}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-slate-800">-{formatMYR(exp.amount)}</span>
                  <form
                    action={async () => {
                      'use server';
                      await deleteExpense(exp.id);
                    }}
                  >
                    <button
                      type="submit"
                      className="text-xs text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      Remove
                    </button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
