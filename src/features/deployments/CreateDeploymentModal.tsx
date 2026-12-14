import React, { useEffect, useState } from 'react';
import { deploymentApi } from '@/services/api';
import { Button, inputClass, labelClass, textareaClass } from '@/components/shared';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/context/ToastContext';
import type { DeploymentDetailResponse, ProductResponse } from '@/types';

export function CreateDeploymentModal({
  open,
  onClose,
  products,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  products: ProductResponse[];
  onCreated: () => Promise<void>;
}) {
  const { toast } = useToast();
  const [title, setTitle] = useState('');
  const [productId, setProductId] = useState<number>(products[0]?.id || 1);
  const [stagingDate, setStagingDate] = useState('');
  const [deploymentDate, setDeploymentDate] = useState('');
  const [downtime, setDowntime] = useState(0);
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (products.length > 0 && !products.some((p) => p.id === productId)) {
      setProductId(products[0].id);
    }
  }, [products, productId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      await deploymentApi.create({
        title: title.trim(),
        product_id: productId,
        description: description.trim(),
        staging_date: stagingDate ? new Date(stagingDate).toISOString() : new Date().toISOString(),
        deployment_date: deploymentDate
          ? new Date(deploymentDate).toISOString()
          : new Date().toISOString(),
        estimated_downtime: Number(downtime) || 0,
      });
      toast('Deployment request created', 'success');
      setTitle('');
      setDescription('');
      await onCreated();
      onClose();
    } catch (err) {
      toast('Could not create deployment', 'error', err instanceof Error ? err.message : '');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-[500px] p-0 gap-0 overflow-hidden">
        <DialogHeader className="px-5 py-4 border-b border-separator text-left">
          <DialogTitle className="text-[15.5px] font-semibold font-display">
            New Deployment Request
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          <div>
            <label className={labelClass}>Release Title *</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Komcards v2.8 — Virtual Card Limits"
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Product *</label>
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
            <div>
              <label className={labelClass}>Est. Downtime (min)</label>
              <input
                type="number"
                min={0}
                value={downtime}
                onChange={(e) => setDowntime(Number(e.target.value))}
                className={inputClass}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Staging Date *</label>
              <input
                required
                type="datetime-local"
                value={stagingDate}
                onChange={(e) => setStagingDate(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Production Deploy *</label>
              <input
                required
                type="datetime-local"
                value={deploymentDate}
                onChange={(e) => setDeploymentDate(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
          <div>
            <label className={labelClass}>Release Notes / Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={textareaClass}
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="secondary" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={saving}>
              Create Deployment
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function EditTechnicalDetailsModal({
  detail,
  onClose,
  onSaved,
}: {
  detail: DeploymentDetailResponse | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const { toast } = useToast();
  const [services, setServices] = useState(detail?.affectedServices || '');
  const [databases, setDatabases] = useState(detail?.affectedDatabases || '');
  const [envChanges, setEnvChanges] = useState(detail?.envChanges || '');
  const [mergeRequestsText, setMergeRequestsText] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (detail) {
      setServices(detail.affectedServices || '');
      setDatabases(detail.affectedDatabases || '');
      setEnvChanges(detail.envChanges || '');
      setMergeRequestsText(
        (detail.mergeRequests || []).map((m) => `${m.title} | ${m.url}`).join('\n')
      );
    }
  }, [detail]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail) return;
    setSaving(true);
    try {
      const mergeRequests = mergeRequestsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [rawTitle, rawUrl] = line.split('|').map((s) => s.trim());
          return {
            title: rawUrl ? rawTitle : rawTitle,
            url: rawUrl || rawTitle,
          };
        })
        .filter((m) => m.title && m.url);
      await deploymentApi.updateTechnicalDetails(detail.id, {
        affected_services: services,
        affected_databases: databases,
        env_changes: envChanges,
        merge_requests: mergeRequests,
      });
      toast('Technical details updated', 'success');
      await onSaved();
      onClose();
    } catch (err) {
      toast('Update failed', 'error', err instanceof Error ? err.message : '');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={Boolean(detail)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-[480px] p-0 gap-0 overflow-hidden">
        <DialogHeader className="px-5 py-4 border-b border-separator text-left">
          <DialogTitle className="text-[15.5px] font-semibold font-display">
            Edit Technical Details
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          <div>
            <label className={labelClass}>Affected Services</label>
            <input value={services} onChange={(e) => setServices(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Affected Databases</label>
            <input value={databases} onChange={(e) => setDatabases(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Environment / Config Changes</label>
            <textarea
              rows={3}
              value={envChanges}
              onChange={(e) => setEnvChanges(e.target.value)}
              className={`${textareaClass} font-mono-code`}
            />
          </div>
          <div>
            <label className={labelClass}>Merge Requests (one per line: Title | URL)</label>
            <textarea
              rows={3}
              value={mergeRequestsText}
              onChange={(e) => setMergeRequestsText(e.target.value)}
              placeholder="BE Payment Fix | https://gitlab.komerce.id/.../merge_requests/12"
              className={`${textareaClass} font-mono-code`}
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="secondary" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={saving}>
              Save Details
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
