import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Ticket, Search, CheckCircle2, ArrowLeft, Paperclip, FileText, X } from 'lucide-react';
import { ticketApi, uploadApi } from '@/services/api';
import { usePublicProductsQuery } from '@/hooks/queries/useWorkspaceQueries';
import type { TrackTicketResponse } from '@/types';
import { formatDateTime } from '@/lib/utils';
import {
  Button,
  PriorityBadge,
  RichHtmlContent,
  SegmentedControl,
  StatusPill,
  inputClass,
  labelClass,
  textareaClass,
} from '@/components/shared';
import { hasHtmlMarkup } from '@/lib/richHtml';

interface UploadedAttachment {
  name: string;
  path: string;
  url: string;
}

export function PublicTicketsPage() {
  const [mode, setMode] = useState<'submit' | 'track'>('submit');
  const { data: products = [] } = usePublicProductsQuery();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('Operations');
  const [productId, setProductId] = useState<string>('');
  const [category, setCategory] = useState('bug');
  const [priority, setPriority] = useState('medium');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [attachments, setAttachments] = useState<UploadedAttachment[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [trackCode, setTrackCode] = useState('');
  const [tracked, setTracked] = useState<TrackTicketResponse | null>(null);
  const [trackError, setTrackError] = useState<string | null>(null);
  const [tracking, setTracking] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    setSubmitError(null);
    setUploading(true);
    try {
      const uploaded: UploadedAttachment[] = [];
      for (const file of files) {
        const res = await uploadApi.publicUploadFile(file, 'general');
        uploaded.push({
          name: file.name,
          path: res.path,
          url: uploadApi.getPreviewUrl(res.url || res.path),
        });
      }
      setAttachments((prev) => [...prev, ...uploaded]);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Gagal mengunggah file.');
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveAttachment = async (att: UploadedAttachment) => {
    setAttachments((prev) => prev.filter((item) => item.path !== att.path));
    await uploadApi.publicDeleteFile(att.path).catch(() => {});
  };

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
        attachments: attachments.map((a) => a.path),
      });
      setSubmittedCode(res.ticket_code);
      setTitle('');
      setDescription('');
      setAttachments([]);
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
    <div className="min-h-screen bg-canvas py-10 px-4">
      <div className="max-w-xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-sys-blue hover:underline"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Workspace Login
          </Link>
        </div>

        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-sys-blue/12 text-sys-blue flex items-center justify-center mx-auto">
            <Ticket className="w-6 h-6" />
          </div>
          <h1 className="text-[22px] font-semibold font-display">Public Support Ticket Portal</h1>
          <p className="text-[13.5px] text-label-secondary">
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
                <CheckCircle2 className="w-10 h-10 text-sys-green mx-auto" />
                <h2 className="text-[18px] font-semibold">Ticket Received</h2>
                <p className="text-[13.5px] text-label-secondary">
                  Save your tracking code to check progress anytime:
                </p>
                <div className="font-mono-code text-[18px] font-bold text-sys-blue bg-sys-blue/10 py-2 px-4 rounded-xl inline-block">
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
                  <div className="p-3 rounded-xl bg-sys-red/10 text-sys-red text-[13px]">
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
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className={labelClass}>Department *</label>
                    <input
                      required
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className={inputClass}
                    />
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
                  <textarea
                    required
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className={textareaClass}
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className={labelClass}>Attachments (max 10MB; images max 5MB)</label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.log"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      loading={uploading}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Paperclip className="w-3.5 h-3.5" /> Attach File
                    </Button>
                  </div>
                  {attachments.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {attachments.map((att) => (
                        <div
                          key={att.path}
                          className="inline-flex items-center gap-2 pl-2.5 pr-1.5 py-1 rounded-lg bg-surface-secondary border border-separator text-[12px]"
                        >
                          <FileText className="w-3.5 h-3.5 text-sys-blue shrink-0" />
                          <a
                            href={att.url}
                            target="_blank"
                            rel="noreferrer"
                            className="max-w-[180px] truncate text-label-primary hover:text-sys-blue"
                          >
                            {att.name}
                          </a>
                          <button
                            type="button"
                            onClick={() => void handleRemoveAttachment(att)}
                            aria-label="Hapus lampiran"
                            className="p-0.5 rounded hover:bg-hover text-label-tertiary hover:text-sys-red cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <Button type="submit" size="lg" className="w-full" loading={submitting || uploading}>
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

            {trackError && <p className="text-[13px] text-sys-red">{trackError}</p>}

            {tracked && (
              <div className="p-4 rounded-2xl bg-surface-secondary/60 border border-separator space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-code text-[13px] font-semibold text-sys-blue">
                    {tracked.ticket_code}
                  </span>
                  <div className="flex items-center gap-2">
                    <PriorityBadge priority={tracked.priority} />
                    <StatusPill status={tracked.status} size="xs" />
                  </div>
                </div>
                <h3 className="text-[15.5px] font-semibold">{tracked.title}</h3>
                {tracked.description &&
                  (hasHtmlMarkup(tracked.description) ? (
                    <RichHtmlContent html={tracked.description} compact />
                  ) : (
                    <p className="text-[13px] text-label-primary whitespace-pre-wrap leading-relaxed">
                      {tracked.description}
                    </p>
                  ))}
                <div className="text-[12.5px] text-label-secondary">
                  Submitted by {tracked.reporter_name} ({tracked.reporter_department})
                  {tracked.product?.name ? ` · ${tracked.product.name}` : ''} ·{' '}
                  {formatDateTime(tracked.created_at)}
                </div>
                {tracked.attachments && tracked.attachments.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {tracked.attachments.map((att) => (
                      <a
                        key={att}
                        href={uploadApi.getPreviewUrl(att)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface border border-separator text-[12px] text-sys-blue hover:underline"
                      >
                        <Paperclip className="w-3 h-3" /> {att.split('/').pop() || 'Attachment'}
                      </a>
                    ))}
                  </div>
                )}
                {tracked.resolution_notes && (
                  <div className="p-3 rounded-xl bg-surface border border-separator text-[13px]">
                    <div className="text-[11px] font-semibold uppercase text-label-tertiary mb-1">
                      Latest Update
                    </div>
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
