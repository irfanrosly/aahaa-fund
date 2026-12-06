'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

export async function addExpense(formData: {
  title: string;
  amount: number;
  spent_at: string;
  notes?: string;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Unauthorized');

  const { error } = await supabase.from('expenses').insert({
    title: formData.title,
    amount: formData.amount,
    spent_at: formData.spent_at,
    notes: formData.notes || null,
    created_by: user.id,
  });

  if (error) throw new Error(error.message);
  revalidatePath('/admin');
  revalidatePath('/dashboard');
}

export async function deleteExpense(expenseId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from('expenses').delete().eq('id', expenseId);
  if (error) throw new Error(error.message);

  revalidatePath('/admin');
  revalidatePath('/dashboard');
}
