'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

export async function submitPayment(formData: {
  amount: number;
  paid_at: string;
  receipt_url: string | null;
  notes?: string;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Unauthorized');

  const { error } = await supabase.from('payments').insert({
    user_id: user.id,
    amount: formData.amount,
    paid_at: formData.paid_at,
    receipt_url: formData.receipt_url,
    notes: formData.notes || null,
    status: 'pending',
  });

  if (error) throw new Error(error.message);
  revalidatePath('/dashboard');
  revalidatePath('/admin');
}

export async function deletePendingPayment(paymentId: string, receiptPath: string | null) {
  const supabase = await createClient();
  const { error } = await supabase.from('payments').delete().eq('id', paymentId);
  if (error) throw new Error(error.message);

  if (receiptPath) {
    await supabase.storage.from('receipts').remove([receiptPath]);
  }

  revalidatePath('/dashboard');
  revalidatePath('/admin');
}

export async function verifyPayment(paymentId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Unauthorized');

  const { error } = await supabase
    .from('payments')
    .update({
      status: 'verified',
      verified_by: user.id,
      verified_at: new Date().toISOString(),
      rejection_reason: null,
    })
    .eq('id', paymentId);

  if (error) throw new Error(error.message);
  revalidatePath('/admin');
  revalidatePath('/dashboard');
}

export async function rejectPayment(paymentId: string, reason: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Unauthorized');

  const { error } = await supabase
    .from('payments')
    .update({
      status: 'rejected',
      rejection_reason: reason,
      verified_by: user.id,
      verified_at: new Date().toISOString(),
    })
    .eq('id', paymentId);

  if (error) throw new Error(error.message);
  revalidatePath('/admin');
  revalidatePath('/dashboard');
}

export async function logProxyPayment(formData: {
  target_user_id: string;
  amount: number;
  paid_at: string;
  receipt_url: string | null;
  notes?: string;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Unauthorized');

  const { error } = await supabase.from('payments').insert({
    user_id: formData.target_user_id,
    amount: formData.amount,
    paid_at: formData.paid_at,
    receipt_url: formData.receipt_url,
    notes: formData.notes || 'Logged by treasurer',
    status: 'verified',
    verified_by: user.id,
    verified_at: new Date().toISOString(),
  });

  if (error) throw new Error(error.message);
  revalidatePath('/admin');
  revalidatePath('/dashboard');
}
