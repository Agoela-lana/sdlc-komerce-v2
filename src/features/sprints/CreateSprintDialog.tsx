import React, { useEffect, useState } from 'react';
import { Button, SheetModal, inputClass, labelClass, textareaClass } from '@/components/shared';
import type { ProductResponse } from '@/types';

export interface CreateSprintInput {
  title: string;
  product_id: number;
  start_date: string;
  end_date: string;
  notes: string;
  require_docs_backend: boolean;
  require_docs_qa: boolean;
}

export function CreateSprintDialog({
  open,
  products,
  onClose,
  onSubmit,
}: {
  open: boolean;
  products: ProductResponse[];
  onClose: () => void;
  onSubmit: (payload: CreateSprintInput) => Promise<void>;
}) {
  const [title, setTitle] = useState('');
  const [productId, setProductId] = useState(1);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [notes, setNotes] = useState('');
  const [reqBackend, setReqBackend] = useState(true);
  const [reqQa, setReqQa] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [dateError, setDateError] = useState<string | null>(null);

  useEffect(() => {
    if (products.length > 0 && !products.some((p) => p.id === productId)) {
      setProductId(products[0].id);
    }
  }, [products, productId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !startDate || !endDate || submitting) return;
    if (endDate < startDate) {
      setDateError('Tanggal selesai harus sama dengan atau setelah tanggal mulai.');
      return;
    }
    setDateError(null);
    setSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        product_id: productId,
        start_date: `${startDate}T00:00:00Z`,
        end_date: `${endDate}T23:59:59Z`,
        notes,
        require_docs_backend: reqBackend,
        require_docs_qa: reqQa,
      });
      setTitle('');
      setNotes('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SheetModal
      open={open}
      onClose={onClose}
      title="New Internal Sprint"
      subtitle="Configure sprint timeline and documentation scoring rules."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className={labelClass}>Sprint Title *</label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Sprint 25 — Card Controls v2"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Product Space *</label>
          <select
            value={productId}
            onChange={(e) => setProductId(Number(e.target.value))}
            className={inputClass}
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Start Date *</label>
            <input
              required
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>End Date *</label>
            <input
              required
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-4 pt-1">
          <label className="inline-flex items-center gap-2 text-[13px] cursor-pointer">
            <input
              type="checkbox"
              checked={reqBackend}
              onChange={(e) => setReqBackend(e.target.checked)}
            />
            Require Backend Docs (ERD/Swagger)
          </label>
          <label className="inline-flex items-center gap-2 text-[13px] cursor-pointer">
            <input
              type="checkbox"
              checked={reqQa}
              onChange={(e) => setReqQa(e.target.checked)}
            />
            Require QA Docs (TC/Bugs)
          </label>
        </div>
        <div>
          <label className={labelClass}>Sprint Goal / Notes</label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className={textareaClass}
          />
        </div>
        {dateError && <p className="text-[12px] text-sys-red">{dateError}</p>}
        <div className="pt-2 flex justify-end gap-2 border-t border-separator">
          <Button type="button" variant="secondary" disabled={submitting} onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>Create Sprint</Button>
        </div>
      </form>
    </SheetModal>
  );
}
