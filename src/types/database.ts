export type UserRole = 'admin' | 'member';
export type PaymentStatus = 'pending' | 'verified' | 'rejected';
export type BalanceStatus = 'advance' | 'settled' | 'overdue';

export interface Profile {
  id: string;
  full_name: string;
  role: UserRole;
  monthly_commitment: number;
  opening_balance: number;
  joined_at: string;
  is_active: boolean;
  created_at: string;
}

export interface Payment {
  id: string;
  user_id: string;
  amount: number;
  paid_at: string;
  receipt_url: string | null;
  status: PaymentStatus;
  notes: string | null;
  rejection_reason: string | null;
  verified_by: string | null;
  verified_at: string | null;
  created_at: string;
}

export interface MonthlyDue {
  id: string;
  user_id: string;
  billing_month: string;
  amount_due: number;
  notes: string | null;
  created_at: string;
}

export interface Expense {
  id: string;
  title: string;
  amount: number;
  spent_at: string;
  receipt_url: string | null;
  notes: string | null;
  created_by: string;
  created_at: string;
}

export interface MemberBalance {
  user_id: string;
  full_name: string;
  role: UserRole;
  monthly_commitment: number;
  opening_balance: number;
  total_verified_paid: number;
  total_pending_paid: number;
  total_dues_to_date: number;
  net_balance: number;
  status: BalanceStatus;
  months_delta: number;
}

export interface PoolSummary {
  total_opening_balances: number;
  total_verified_collected: number;
  total_expenses_spent: number;
  remaining_pool_cash: number;
}
