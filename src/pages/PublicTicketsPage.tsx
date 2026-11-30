import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Ticket, Search, CheckCircle2, ArrowLeft } from 'lucide-react';
import { productApi, ticketApi } from '../lib/api';
import type { ProductResponse, TrackTicketResponse } from '../types/api';
import { formatDateTime } from '../lib/utils';
import {
  Button,
  PriorityBadge,
  SegmentedControl,
  StatusPill,
  inputClass,
  labelClass,
  textareaClass,
} from '../components/ui/Primitives';

export function PublicTicketsPage() {
  const [mode, setMode] = useState<'submit' | 'track'>('submit');
  const [products, setProducts] = useState<ProductResponse[]>([]);

  // Submit form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('Operations');
  const [productId, setProductId] = useState<string>('');
  const [category, setCategory] = useState('bug');
  const [priority, setPriority] = useState('medium');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Track state
  const [trackCode, setTrackCode] = useState('');
  const [tracked, setTracked] = useState<TrackTicketResponse | null>(null);
  const [trackError, setTrackError] = useState<string | null>(null);
  const [tracking, setTracking] = useState(false);

  useEffect(() => {
    productApi.listPublic().then(setProducts).catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitting(true);
    try {
      const res = await ticketApi.submitPublic({
        reporter_name: name.trim(),
        reporter_email: email.trim(),
        reporter_department: department.trim(),
        product_id: productId ? Number(productId) : null,
        category,
        priority,
        title: title.trim(),
        description: description.trim(),
      });
      setSubmittedCode(res.ticket_code);
      setTitle('');
      setDescription('');
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to submit ticket.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackCode.trim()) return;
    setTrackError(null);
    setTracking(true);
    try {
      const res = await ticketApi.trackPublic(trackCode.trim());
      setTracked(res);
    } catch (err) {
      setTracked(null);
      setTrackError(err instanceof Error ? err.message : 'Ticket not found.');
    } finally {
      setTracking(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] py-10 px-4">
      <div className="max-w-xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link to="/login" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--sys-blue)] hover:underline">
            <ArrowLeft className="w-4 h-4" /> Back to Workspace Login
          </Link>
        </div>

        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-[var(--sys-blue)]/12 text-[var(--sys-blue)] flex items-center justify-center mx-auto">
            <Ticket className="w-6 h-6" />
          </div>
          <h1 className="text-[22px] font-semibold font-display">Public Support Ticket Portal</h1>
          <p className="text-[13.5px] text-[var(--label-secondary)]">
            Report an issue or track your request status without signing in.
          </p>
          <div className="pt-2">
            <SegmentedControl
              value={mode}
              onChange={setMode}
              options={[
                { value: 'submit', label: 'Submit a Ticket' },
                { value: 'track', label: 'Track Ticket Code' },
              ]}
            />
          </div>
        </div>

        {mode === 'submit' ? (
          <div className="apple-card p-6">
            {submittedCode ? (
              <div className="py-6 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-[var(--sys-green)] mx-auto" />
                <h2 className="text-[18px] font-semibold">Ticket Received</h2>
                <p className="text-[13.5px] text-[var(--label-secondary)]">
                  Save your tracking code to check progress anytime:
                </p>
                <div className="font-mono-code text-[18px] font-bold text-[var(--sys-blue)] bg-[var(--sys-blue)]/10 py-2 px-4 rounded-xl inline-block">
                  {submittedCode}
                </div>
                <div className="pt-3 flex justify-center gap-2">
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setTrackCode(submittedCode);
                      setSubmittedCode(null);
                      setMode('track');
                    }}
                  >
                    Track Status
                  </Button>
                  <Button onClick={() => setSubmittedCode(null)}>Submit Another</Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {submitError && (
                  <div className="p-3 rounded-xl bg-[var(--sys-red)]/10 text-[var(--sys-red)] text-[13px]">
                    {submitError}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className={labelClass}>Your Name *</label>
                    <input required value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Work Email *</label>
                    <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className={labelClass}>Department *</label>
                    <input required value={department} onChange={(e) => setDepartment(e.target.value)} className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Product</label>
                    <select value={productId} onChange={(e) => setProductId(e.target.value)} className={inputClass}>
                      <option value="">General / Unspecified</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3.5">
                  <div>
                    <label className={labelClass}>Category</label>
                    <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>
                      <option value="bug">Bug Report</option>
                      <option value="feature">Feature Request</option>
                      <option value="support">Operational Support</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>Priority</label>
                    <select value={priority} onChange={(e) => setPriority(e.target.value)} className={inputClass}>
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Subject / Summary *</label>
                  <input required value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Detailed Description *</label>
                  <textarea required rows={4} value={description} onChange={(e) => setDescription(e.target.value)} className={textareaClass} />
                </div>
                <Button type="submit" size="lg" className="w-full" loading={submitting}>
                  Submit Ticket
                </Button>
              </form>
            )}
          </div>
        ) : (
          <div className="apple-card p-6 space-y-4">
            <form onSubmit={handleTrack} className="flex gap-2">
              <input
                value={trackCode}
                onChange={(e) => setTrackCode(e.target.value)}
                placeholder="Enter ticket code (e.g. TKT-20261130-001)"
                className={`${inputClass} font-mono-code`}
              />
              <Button type="submit" loading={tracking}>
                <Search className="w-4 h-4" /> Track
              </Button>
            </form>

            {trackError && (
              <p className="text-[13px] text-[var(--sys-red)]">{trackError}</p>
            )}

            {tracked && (
              <div className="p-4 rounded-2xl bg-[var(--bg-surface-secondary)]/60 border border-[var(--separator)] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-code text-[13px] font-semibold text-[var(--sys-blue)]">
                    {tracked.ticket_code}
                  </span>
                  <div className="flex items-center gap-2">
                    <PriorityBadge priority={tracked.priority} />
                    <StatusPill status={tracked.status} size="xs" />
                  </div>
                </div>
                <h3 className="text-[15.5px] font-semibold">{tracked.title}</h3>
                <div className="text-[12.5px] text-[var(--label-secondary)]">
                  Submitted by {tracked.reporter_name} ({tracked.reporter_department}) · {formatDateTime(tracked.created_at)}
                </div>
                {tracked.resolution_notes && (
                  <div className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--separator)] text-[13px]">
                    <div className="text-[11px] font-semibold uppercase text-[var(--label-tertiary)] mb-1">Latest Update</div>
                    {tracked.resolution_notes}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
