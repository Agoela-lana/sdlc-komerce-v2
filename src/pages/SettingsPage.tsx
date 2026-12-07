import React, { useCallback, useEffect, useState } from 'react';
import { Layers, Users, Key, Plus, Sun, Moon, Monitor, Copy } from 'lucide-react';
import { productApi, roleApi, userApi } from '../lib/api';
import type { ProductResponse, ProductStatusResponse, RoleResponse, UserResponse } from '../types/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  Avatar,
  Button,
  SegmentedControl,
  SkeletonTransition,
  inputClass,
  labelClass,
} from '../components/ui/Primitives';
import { SettingsSkeleton } from '../components/ui/PageSkeletons';
import { useToast } from '../context/ToastContext';

type SettingsTab = 'team' | 'products' | 'integrations';

export function SettingsPage() {
  const { user } = useAuth();
  const { preference, setTheme } = useTheme();
  const { toast } = useToast();

  const [tab, setTab] = useState<SettingsTab>('team');
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [roles, setRoles] = useState<RoleResponse[]>([]);
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [selectedProdId, setSelectedProdId] = useState<number>(1);
  const [statuses, setStatuses] = useState<ProductStatusResponse[]>([]);
  const [loading, setLoading] = useState(true);

  const [newProduct, setNewProduct] = useState('');
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberRole, setNewMemberRole] = useState<number>(3);
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [gitlabToken, setGitlabToken] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [u, r, p] = await Promise.all([userApi.list(), roleApi.list(), productApi.list()]);
      setUsers(u);
      setRoles(r);
      setProducts(p);
      if (p.length > 0) {
        const pid = p.some((x) => x.id === selectedProdId) ? selectedProdId : p[0].id;
        setSelectedProdId(pid);
        const st = await productApi.getStatuses(pid).catch(() => []);
        setStatuses(st);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedProdId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSelectProduct = async (pid: number) => {
    setSelectedProdId(pid);
    const st = await productApi.getStatuses(pid).catch(() => []);
    setStatuses(st);
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProduct.trim()) return;
    try {
      await productApi.create({ name: newProduct.trim() });
      setNewProduct('');
      toast('Product space created', 'success');
      load();
    } catch (err) {
      toast('Failed creating product', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberName.trim() || !newMemberEmail.trim()) return;
    try {
      await userApi.create({ name: newMemberName.trim(), email: newMemberEmail.trim(), role_id: newMemberRole });
      setNewMemberName('');
      setNewMemberEmail('');
      toast('Team member invited', 'success');
      load();
    } catch (err) {
      toast('Could not create user', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleUpdateTarget = async (u: UserResponse, val: number) => {
    try {
      await userApi.updateTargetPoint(u.id, val);
      toast('Target KPI points saved', 'success', `${u.name} → ${val} pts`);
      load();
    } catch (err) {
      toast('Update failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleGenerateApiKey = async () => {
    if (!user) return;
    try {
      const res = await userApi.generateApiKey(user.id);
      setGeneratedKey(res.api_key);
      toast('MCP API Key generated', 'success', 'Copy it now — it is shown once.');
    } catch (err) {
      toast('Could not generate API key', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleSaveGitlab = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !gitlabToken.trim()) return;
    try {
      await userApi.updateGitlabToken(user.id, gitlabToken.trim());
      setGitlabToken('');
      toast('GitLab personal access token saved', 'success');
    } catch (err) {
      toast('Could not save token', 'error', err instanceof Error ? err.message : '');
    }
  };

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-[20px] font-semibold font-display">Workspace Settings</h2>
          <p className="text-[13px] text-[var(--label-secondary)]">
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
          ]}
        />
      </div>

      <SegmentedControl<SettingsTab>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'team', label: 'Team & KPI Targets', icon: <Users className="w-3.5 h-3.5" /> },
          { value: 'products', label: 'Products & Workflow', icon: <Layers className="w-3.5 h-3.5" /> },
          { value: 'integrations', label: 'MCP & GitLab Keys', icon: <Key className="w-3.5 h-3.5" /> },
        ]}
      />

      <SkeletonTransition loading={loading} skeleton={<SettingsSkeleton />}>
      {tab === 'team' ? (
        <div className="space-y-5">
          <form onSubmit={handleAddMember} className="apple-card p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div>
              <label className={labelClass}>Full Name</label>
              <input required value={newMemberName} onChange={(e) => setNewMemberName(e.target.value)} className={inputClass} placeholder="e.g., Nadia Rahman" />
            </div>
            <div>
              <label className={labelClass}>Work Email</label>
              <input required type="email" value={newMemberEmail} onChange={(e) => setNewMemberEmail(e.target.value)} className={inputClass} placeholder="nadia@komerce.id" />
            </div>
            <div>
              <label className={labelClass}>Role</label>
              <select value={newMemberRole} onChange={(e) => setNewMemberRole(Number(e.target.value))} className={inputClass}>
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
            <Button type="submit" className="h-9.5">
              <Plus className="w-4 h-4" /> Add Member
            </Button>
          </form>

          <div className="apple-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--separator)] bg-[var(--bg-surface-secondary)]/55 text-[11.5px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
                    <th className="py-3 pl-5 pr-3">Member</th>
                    <th className="py-3 px-3">Role</th>
                    <th className="py-3 px-3">Email</th>
                    <th className="py-3 pl-3 pr-5 text-right w-44">Quarter Target Pts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--separator)] text-[13.5px]">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-[var(--bg-hover)]">
                      <td className="py-3 pl-5 pr-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={u.name} src={u.profile_picture} size="sm" />
                          <span className="font-medium">{u.name}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <select
                          aria-label={`Role for ${u.name}`}
                          value={u.role_id || ''}
                          onChange={(e) =>
                            userApi.updateRole(u.id, e.target.value ? Number(e.target.value) : null).then(() => {
                              toast('Role updated', 'success');
                              load();
                            })
                          }
                          className="h-8 px-2 rounded-lg bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[12.5px] cursor-pointer"
                        >
                          {roles.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-3 text-[var(--label-secondary)]">{u.email}</td>
                      <td className="py-3 pl-3 pr-5 text-right">
                        <input
                          type="number"
                          defaultValue={u.target_point}
                          onBlur={(e) => {
                            const next = Number(e.target.value);
                            if (!Number.isNaN(next) && next !== u.target_point) handleUpdateTarget(u, next);
                          }}
                          className="w-24 h-8 px-2.5 text-right font-mono-code rounded-lg bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[13px]"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : tab === 'products' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 space-y-4">
            <form onSubmit={handleAddProduct} className="apple-card p-4 flex gap-2">
              <input
                value={newProduct}
                onChange={(e) => setNewProduct(e.target.value)}
                placeholder="New product space name…"
                className={inputClass}
              />
              <Button type="submit">
                <Plus className="w-4 h-4" /> Add
              </Button>
            </form>

            <div className="apple-card divide-y divide-[var(--separator)] overflow-hidden">
              {products.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectProduct(p.id)}
                  className={`w-full px-4 py-3 text-left flex items-center justify-between cursor-pointer transition-colors ${
                    p.id === selectedProdId ? 'bg-[var(--bg-active)] text-[var(--sys-blue)] font-semibold' : 'hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  <span>{p.name}</span>
                  <span className="text-[11.5px] text-[var(--label-tertiary)]">#{p.id}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 apple-card p-5 space-y-3">
            <div>
              <h3 className="text-[15px] font-semibold">Workflow Status Columns</h3>
              <p className="text-[12.5px] text-[var(--label-secondary)]">
                Ordered Kanban columns for the selected product space.
              </p>
            </div>
            <div className="space-y-2">
              {statuses.map((st, i) => (
                <div
                  key={st.id}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[var(--bg-surface-secondary)]/60 border border-[var(--separator)]"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono-code text-[11px] text-[var(--label-tertiary)] w-5">{i + 1}.</span>
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: st.color || '#007AFF' }} />
                    <span className="text-[13.5px] font-medium">{st.name}</span>
                  </div>
                  {st.is_default && (
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-[var(--sys-blue)]/12 text-[var(--sys-blue)] font-medium">
                      Default
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="apple-card p-5 space-y-4">
            <div>
              <h3 className="text-[15px] font-semibold">MCP Server API Key</h3>
              <p className="text-[12.5px] text-[var(--label-secondary)] mt-0.5">
                Authenticate AI IDE agents with <span className="font-mono-code">/api/v1/mcp/sse</span> using <span className="font-mono-code">X-API-Key</span>.
              </p>
            </div>
            {generatedKey && (
              <div className="p-3 rounded-xl bg-[var(--sys-green)]/10 border border-[var(--sys-green)]/30 flex items-center justify-between gap-2">
                <code className="font-mono-code text-[12px] text-[var(--label-primary)] truncate">{generatedKey}</code>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(generatedKey);
                    toast('Copied to clipboard', 'success');
                  }}
                  className="p-1.5 rounded-lg hover:bg-[var(--bg-surface)] cursor-pointer"
                  aria-label="Copy API key"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
            )}
            <Button onClick={handleGenerateApiKey}>
              <Key className="w-4 h-4" /> Generate New API Key
            </Button>
          </div>

          <form onSubmit={handleSaveGitlab} className="apple-card p-5 space-y-4">
            <div>
              <h3 className="text-[15px] font-semibold">GitLab Personal Access Token</h3>
              <p className="text-[12.5px] text-[var(--label-secondary)] mt-0.5">
                Used to create branches and Merge Requests directly from the Task Inspector.
              </p>
            </div>
            <div>
              <label className={labelClass}>Token (glpat-...)</label>
              <input
                type="password"
                value={gitlabToken}
                onChange={(e) => setGitlabToken(e.target.value)}
                placeholder="Enter personal GitLab token"
                className={inputClass}
              />
            </div>
            <Button type="submit" variant="secondary">Save GitLab Token</Button>
          </form>
        </div>
      )}
      </SkeletonTransition>
    </div>
  );
}
