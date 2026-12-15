import React, { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Layers, Users, Key, Plus, Sun, Moon, Monitor, Sparkles, Droplets, Trash2 } from 'lucide-react';
import { productApi, userApi } from '@/services/api';
import {
  useProductsQuery,
  useProductStatusesQuery,
  useRolesQuery,
  useUsersQuery,
} from '@/hooks/queries/useWorkspaceQueries';
import { queryKeys } from '@/lib/queryKeys';
import type { UserResponse } from '@/types';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  Avatar,
  Button,
  SegmentedControl,
  SelectField,
  SkeletonTransition,
  inputClass,
  labelClass,
} from '@/components/shared';
import { SettingsSkeleton } from '../components/ui/PageSkeletons';
import { SettingsIntegrationsTab } from '@/features/settings/SettingsIntegrationsTab';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '@/context/ConfirmContext';
import { isWorkspaceAdmin } from '@/lib/rbac';

type SettingsTab = 'team' | 'products' | 'integrations';

export function SettingsPage() {
  const { user } = useAuth();
  const { preference, setTheme } = useTheme();
  const { toast } = useToast();
  const confirm = useConfirm();
  const queryClient = useQueryClient();
  const canAdmin = isWorkspaceAdmin(user?.role_name);

  const [tab, setTab] = useState<SettingsTab>(() => (canAdmin ? 'team' : 'integrations'));
  const [selectedProdId, setSelectedProdId] = useState<number>(1);
  const [submitting, setSubmitting] = useState<string | null>(null);

  const [newProduct, setNewProduct] = useState('');
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberRole, setNewMemberRole] = useState<number>(3);
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [gitlabToken, setGitlabToken] = useState('');

  const usersQuery = useUsersQuery(undefined, canAdmin);
  const rolesQuery = useRolesQuery(canAdmin);
  const productsQuery = useProductsQuery(canAdmin);
  const users = usersQuery.data ?? [];
  const roles = rolesQuery.data ?? [];
  const products = productsQuery.data ?? [];

  useEffect(() => {
    if (!canAdmin && tab !== 'integrations') setTab('integrations');
  }, [canAdmin, tab]);

  useEffect(() => {
    if (roles.length > 0 && !roles.some((r) => r.id === newMemberRole)) {
      setNewMemberRole(roles[0].id);
    }
  }, [roles, newMemberRole]);

  useEffect(() => {
    if (products.length > 0 && !products.some((p) => p.id === selectedProdId)) {
      setSelectedProdId(products[0].id);
    }
  }, [products, selectedProdId]);

  const statusesQuery = useProductStatusesQuery(canAdmin && products.length > 0 ? selectedProdId : null);
  const statuses = statusesQuery.data ?? [];
  const loading = canAdmin && (usersQuery.isLoading || rolesQuery.isLoading);

  const handleSelectProduct = (pid: number) => setSelectedProdId(pid);

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProduct.trim() || submitting) return;
    setSubmitting('product');
    try {
      await productApi.create({ name: newProduct.trim() });
      setNewProduct('');
      toast('Product space created', 'success');
      await queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
    } catch (err) {
      toast('Failed creating product', 'error', err instanceof Error ? err.message : '');
    } finally { setSubmitting(null); }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberName.trim() || !newMemberEmail.trim() || submitting) return;
    setSubmitting('member');
    try {
      await userApi.create({ name: newMemberName.trim(), email: newMemberEmail.trim(), role_id: newMemberRole });
      setNewMemberName('');
      setNewMemberEmail('');
      toast('Team member invited', 'success');
      await queryClient.invalidateQueries({ queryKey: queryKeys.users.all() });
    } catch (err) {
      toast('Could not create user', 'error', err instanceof Error ? err.message : '');
    } finally { setSubmitting(null); }
  };

  const handleUpdateTarget = async (u: UserResponse, val: number) => {
    try {
      await userApi.updateTargetPoint(u.id, val);
      toast('Target KPI points saved', 'success', `${u.name} → ${val} pts`);
      await queryClient.invalidateQueries({ queryKey: queryKeys.users.all() });
    } catch (err) {
      toast('Update failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleGenerateApiKey = async () => {
    if (!user || submitting) return;
    setSubmitting('apikey');
    try {
      const res = await userApi.generateApiKey(user.id);
      setGeneratedKey(res.api_key);
      toast('MCP API Key generated', 'success', 'Copy it now — it is shown once.');
    } catch (err) {
      toast('Could not generate API key', 'error', err instanceof Error ? err.message : '');
    } finally { setSubmitting(null); }
  };

  const handleSaveGitlab = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !gitlabToken.trim() || submitting) return;
    setSubmitting('gitlab');
    try {
      await userApi.updateGitlabToken(user.id, gitlabToken.trim());
      setGitlabToken('');
      toast('GitLab personal access token saved', 'success');
    } catch (err) {
      toast('Could not save token', 'error', err instanceof Error ? err.message : '');
    } finally { setSubmitting(null); }
  };

  return (
    <div className="space-y-5 w-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-[20px] font-semibold font-display">Workspace Settings</h2>
          <p className="text-[13px] text-label-secondary">
            Manage team target KPI points, product workflow statuses, appearance, and developer keys.
          </p>
        </div>

        <SegmentedControl
          value={preference}
          onChange={setTheme}
          options={[
            { value: 'system', label: 'System', icon: <Monitor className="w-3.5 h-3.5" /> },
            { value: 'light', label: 'Light', icon: <Sun className="w-3.5 h-3.5" /> },
            { value: 'dark', label: 'Dark', icon: <Moon className="w-3.5 h-3.5" /> },
            { value: 'glass-light', label: 'Glass Day', icon: <Sparkles className="w-3.5 h-3.5" /> },
            { value: 'glass-dark', label: 'Glass Night', icon: <Droplets className="w-3.5 h-3.5" /> },
          ]}
        />
      </div>

      <div className="overflow-x-auto max-w-full">
        <SegmentedControl<SettingsTab>
          value={tab}
          onChange={setTab}
          options={
            canAdmin
              ? [
                  { value: 'team', label: 'Team & KPI Targets', icon: <Users className="w-3.5 h-3.5" /> },
                  { value: 'products', label: 'Products & Workflow', icon: <Layers className="w-3.5 h-3.5" /> },
                  { value: 'integrations', label: 'MCP & GitLab Keys', icon: <Key className="w-3.5 h-3.5" /> },
                ]
              : [{ value: 'integrations', label: 'MCP & GitLab Keys', icon: <Key className="w-3.5 h-3.5" /> }]
          }
        />
      </div>

      <SkeletonTransition loading={loading} skeleton={<SettingsSkeleton />}>
      {canAdmin && tab === 'team' ? (
        <div className="space-y-5">
          <form onSubmit={handleAddMember} className="apple-card p-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-3 items-end">
            <div className="xl:col-span-4">
              <label className={labelClass}>Full Name</label>
              <input required value={newMemberName} onChange={(e) => setNewMemberName(e.target.value)} className={inputClass} placeholder="e.g., Nadia Rahman" />
            </div>
            <div className="xl:col-span-4">
              <label className={labelClass}>Work Email</label>
              <input required type="email" value={newMemberEmail} onChange={(e) => setNewMemberEmail(e.target.value)} className={inputClass} placeholder="nadia@komerce.id" />
            </div>
            <div className="xl:col-span-2">
              <label className={labelClass}>Role</label>
              <SelectField
                ariaLabel="New member role"
                value={String(newMemberRole)}
                onChange={(v) => setNewMemberRole(Number(v))}
                className="w-full"
                options={roles.map((r) => ({ value: String(r.id), label: r.name }))}
              />
            </div>
            <Button type="submit" loading={submitting === 'member'} className="h-9.5 w-full xl:col-span-2">
              <Plus className="w-4 h-4" /> Add Member
            </Button>
          </form>

          <div className="apple-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-separator bg-surface-secondary/55 text-[11.5px] font-semibold uppercase tracking-wider text-label-tertiary">
                    <th className="py-3 pl-5 pr-3">Member</th>
                    <th className="py-3 px-3">Role</th>
                    <th className="py-3 px-3">Email</th>
                    <th className="py-3 px-3 text-right w-40">Quarter Target Pts</th>
                    <th className="py-3 pl-2 pr-5 text-right w-14">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-separator text-[13.5px]">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-hover">
                      <td className="py-3 pl-5 pr-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={u.name} src={u.profile_picture} size="sm" />
                          <span className="font-medium">{u.name}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <SelectField
                          ariaLabel={`Role for ${u.name}`}
                          size="sm"
                          value={u.role_id ? String(u.role_id) : ''}
                          onChange={(val) =>
                            void userApi
                              .updateRole(u.id, val ? Number(val) : null)
                              .then(() => {
                                toast('Role updated', 'success');
                                void queryClient.invalidateQueries({ queryKey: queryKeys.users.all() });
                              })
                              .catch((err) =>
                                toast('Role update failed', 'error', err instanceof Error ? err.message : '')
                              )
                          }
                          options={roles.map((r) => ({ value: String(r.id), label: r.name }))}
                        />
                      </td>
                      <td className="py-3 px-3 text-label-secondary">{u.email}</td>
                      <td className="py-3 px-3 text-right">
                        <input
                          type="number"
                          defaultValue={u.target_point}
                          onBlur={(e) => {
                            const next = Number(e.target.value);
                            if (!Number.isNaN(next) && next !== u.target_point) handleUpdateTarget(u, next);
                          }}
                          className="w-24 h-8 px-2.5 text-right font-mono-code rounded-lg bg-surface-secondary border border-separator text-[13px]"
                        />
                      </td>
                      <td className="py-3 pl-2 pr-5 text-right">
                        {u.id !== user?.id && (
                          <button type="button" title="Delete user" onClick={() => void confirm({
                            title: `Hapus ${u.name}?`,
                            description: 'Anggota tim ini akan dihapus dari workspace.',
                            confirmLabel: 'Hapus',
                            destructive: true,
                            onConfirm: async () => {
                              try {
                                await userApi.delete(u.id);
                                toast('User removed', 'info');
                                await queryClient.invalidateQueries({ queryKey: queryKeys.users.all() });
                              } catch (err) { toast('Delete failed', 'error', err instanceof Error ? err.message : ''); }
                            },
                          })} className="p-1.5 rounded-lg text-label-tertiary hover:text-sys-red hover:bg-sys-red/10 cursor-pointer">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : canAdmin && tab === 'products' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 space-y-4">
            <form onSubmit={handleAddProduct} className="apple-card p-4 flex flex-col sm:flex-row gap-2">
              <input value={newProduct} onChange={(e) => setNewProduct(e.target.value)} placeholder="New product space name…" className={inputClass} />
              <Button type="submit" loading={submitting === 'product'}><Plus className="w-4 h-4" /> Add</Button>
            </form>

            <div className="apple-card divide-y divide-separator overflow-hidden">
              {products.map((p) => (
                <div
                  key={p.id}
                  className={`px-4 py-3 flex items-center justify-between transition-colors ${
                    p.id === selectedProdId ? 'bg-active text-sys-blue font-semibold' : 'hover:bg-hover'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectProduct(p.id)}
                    className="flex-1 text-left cursor-pointer"
                  >
                    <span>{p.name}</span>
                  </button>
                  <div className="flex items-center gap-2">
                    <span className="text-[11.5px] text-label-tertiary">#{p.id}</span>
                    <button type="button" title="Delete product" onClick={() => void confirm({
                      title: `Hapus product "${p.name}"?`,
                      description: 'Ruang produk ini beserta konfigurasi workflow-nya akan dihapus.',
                      confirmLabel: 'Hapus',
                      destructive: true,
                      onConfirm: async () => {
                        try {
                          await productApi.delete(p.id);
                          toast('Product deleted', 'info');
                          await queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
                        } catch (err) { toast('Delete failed', 'error', err instanceof Error ? err.message : ''); }
                      },
                    })} className="p-1 rounded text-label-tertiary hover:text-sys-red hover:bg-sys-red/10 cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-8 apple-card p-5 space-y-3">
            <div>
              <h3 className="text-[15px] font-semibold">Workflow Status Columns</h3>
              <p className="text-[12.5px] text-label-secondary">
                Ordered Kanban columns for the selected product space.
              </p>
            </div>
            <div className="space-y-2">
              {statuses.map((st, i) => (
                <div
                  key={st.id}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-surface-secondary/60 border border-separator"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono-code text-[11px] text-label-tertiary w-5">{i + 1}.</span>
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: st.color || '#007AFF' }} />
                    <span className="text-[13.5px] font-medium">{st.name}</span>
                  </div>
                  {st.is_default && (
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-sys-blue/12 text-sys-blue font-medium">
                      Default
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <SettingsIntegrationsTab
          generatedKey={generatedKey}
          gitlabToken={gitlabToken}
          submitting={submitting}
          onChangeGitlabToken={setGitlabToken}
          onGenerateApiKey={() => void handleGenerateApiKey()}
          onSaveGitlab={handleSaveGitlab}
          onCopyKey={(key) => {
            void navigator.clipboard?.writeText(key).then(
              () => toast('Copied to clipboard', 'success'),
              () => toast('Clipboard unavailable', 'error')
            );
          }}
        />
      )}
      </SkeletonTransition>
    </div>
  );
}
