'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { submitPayment } from '@/lib/actions/payments';
import { Plus, Upload, X, Loader2 } from 'lucide-react';

export function SubmitPaymentModal({
  userId,
  defaultAmount,
}: {
  userId: string;
  defaultAmount: number;
}) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(String(defaultAmount));
  const [paidAt, setPaidAt] = useState(() => new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      let receiptPath: string | null = null;

      if (file) {
        const supabase = createClient();
        const ext = file.name.split('.').pop();
        const path = `${userId}/${Date.now()}.${ext}`;

        const { error: uploadErr } = await supabase.storage
          .from('receipts')
          .upload(path, file, { upsert: false });

        if (uploadErr) throw new Error(uploadErr.message);
        receiptPath = path;
      }

      await submitPayment({
        amount: parseFloat(amount),
        paid_at: paidAt,
        receipt_url: receiptPath,
        notes,
      });

      setOpen(false);
      setFile(null);
      setNotes('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to submit payment');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F97316] hover:bg-orange-600 text-white font-semibold text-sm shadow-sm transition cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        Log Payment
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#1E3A8A]">Submit Transfer Receipt</h2>
              <button onClick={() => setOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Amount (RM)</label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base font-semibold focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Transfer Date</label>
                <input
                  type="date"
                  required
                  value={paidAt}
                  onChange={(e) => setPaidAt(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Receipt (JPG, PNG, WebP, or PDF — max 5MB)
                </label>
                <label className="flex items-center justify-center gap-2 border-2 border-dashed border-slate-300 rounded-xl p-4 text-sm text-slate-600 hover:border-[#2563EB] cursor-pointer">
                  <Upload className="w-4 h-4 text-[#2563EB]" />
                  <span className="truncate">{file ? file.name : 'Choose receipt file'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    className="hidden"
                    onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  />
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Note (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Paying off arrears"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>

              {error && <p className="text-xs text-red-600 font-medium">{error}</p>}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                {loading ? 'Uploading...' : 'Submit for Verification'}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
