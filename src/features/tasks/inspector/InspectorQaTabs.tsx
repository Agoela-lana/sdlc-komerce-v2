import React, { useRef, useState } from 'react';
import { CheckCircle2, Download, Plus, Trash2, Upload, XCircle } from 'lucide-react';
import { testCaseApi } from '@/services/api';
import { validateExcelFile } from '@/services/api/upload.api';
import {
  Button,
  PriorityBadge,
  SelectField,
  StatusPill,
  inputClass,
} from '@/components/shared';
import { useToast } from '@/context/ToastContext';
import { useConfirm } from '@/context/ConfirmContext';
import { getStatusMeta } from '@/lib/status';
import type { BugResponse, TestCaseResponse } from '@/types';

export function InspectorTestCasesTab({
  taskId,
  testCases,
  busy,
  onAddTestCase,
  onRunTest,
  onDeleteTestCase,
  onRefresh,
}: {
  taskId: number;
  testCases: TestCaseResponse[];
  busy: boolean;
  onAddTestCase: (title: string, behavior: 'positive' | 'negative') => Promise<void>;
  onRunTest: (
    tcId: number,
    status: 'passed' | 'failed',
    environment: 'development' | 'staging' | 'production'
  ) => Promise<void>;
  onDeleteTestCase: (tcId: number) => Promise<void>;
  onRefresh?: () => Promise<void>;
}) {
  const { toast } = useToast();
  const confirm = useConfirm();
  const fileRef = useRef<HTMLInputElement>(null);
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [behavior, setBehavior] = useState<'positive' | 'negative'>('positive');
  const [env, setEnv] = useState<'development' | 'staging' | 'production'>('development');

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const validationError = validateExcelFile(file);
    if (validationError) {
      toast('File tidak valid', 'error', validationError);
      return;
    }
    try {
      await testCaseApi.importTaskTestCases(taskId, file);
      toast('Test cases imported', 'success');
      await onRefresh?.();
    } catch (err) {
      toast('Import failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    await onAddTestCase(newTitle.trim(), behavior);
    setNewTitle('');
    setAdding(false);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[12px] font-semibold text-label-secondary">
            Test Cases ({testCases.length})
          </span>
          <SelectField
            size="sm"
            ariaLabel="Test environment"
            value={env}
            onChange={(val) => setEnv(val as 'development' | 'staging' | 'production')}
            options={[
              { value: 'development', label: 'Dev' },
              { value: 'staging', label: 'Staging' },
              { value: 'production', label: 'Prod' },
            ]}
            className="w-[96px]"
          />
        </div>
        <div className="flex items-center gap-1">
          <input
            ref={fileRef}
            type="file"
            accept=".xlsx,.xls"
            className="hidden"
            onChange={(e) => void handleImport(e)}
          />
          <Button
            size="sm"
            variant="ghost"
            title="Download Excel template"
            onClick={() =>
              void testCaseApi.downloadTaskTestCaseTemplate().catch((err) =>
                toast('Download gagal', 'error', err instanceof Error ? err.message : '')
              )
            }
          >
            <Download className="w-3.5 h-3.5" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            title="Import test cases (.xlsx)"
            onClick={() => fileRef.current?.click()}
          >
            <Upload className="w-3.5 h-3.5" />
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setAdding(true)}>
            <Plus className="w-3.5 h-3.5" /> Add Case
          </Button>
        </div>
      </div>
      <div className="space-y-2">
        {testCases.length === 0 && !adding ? (
          <div className="py-5 px-4 rounded-xl bg-surface-secondary/35 border border-dashed border-separator text-center space-y-2">
            <p className="text-[12.5px] text-label-secondary">Belum ada test case</p>
            <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
              <Plus className="w-3.5 h-3.5" /> Add Case
            </Button>
          </div>
        ) : (
          testCases.map((tc) => (
            <div
              key={tc.id}
              className="p-3 rounded-xl bg-surface-secondary/50 border border-separator flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-[13px] font-medium text-label-primary truncate">
                  {tc.title}
                </div>
                <div className="mt-1">
                  <StatusPill
                    status={
                      tc.latest_results?.[env] ||
                      tc.latest_results?.development ||
                      tc.latest_results?.staging ||
                      Object.values(tc.latest_results || {})[0] ||
                      'untested'
                    }
                    size="xs"
                  />
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <Button size="sm" variant="secondary" onClick={() => void onRunTest(tc.id, 'passed', env)}>
                  <CheckCircle2 className="w-3.5 h-3.5 text-sys-green" /> Pass
                </Button>
                <Button size="sm" variant="destructive" onClick={() => void onRunTest(tc.id, 'failed', env)}>
                  <XCircle className="w-3.5 h-3.5" /> Fail
                </Button>
                <button
                  type="button"
                  title="Delete test case"
                  onClick={() =>
                    void confirm({
                      title: 'Hapus Test Case?',
                      description: `Test case "${tc.title}" akan dihapus dari task ini.`,
                      confirmLabel: 'Hapus',
                      destructive: true,
                      onConfirm: () => onDeleteTestCase(tc.id),
                    })
                  }
                  className="p-1.5 rounded text-label-tertiary hover:text-sys-red hover:bg-sys-red/10 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
        {adding && (
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="p-2.5 rounded-xl bg-surface-secondary/45 border border-separator flex flex-wrap sm:flex-nowrap items-center gap-2"
          >
            <input
              type="text"
              autoFocus
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Test case title…"
              className={inputClass}
            />
            <SelectField
              size="sm"
              ariaLabel="Test case behavior"
              value={behavior}
              onChange={(val) => setBehavior(val as 'positive' | 'negative')}
              options={[
                { value: 'positive', label: 'Positive' },
                { value: 'negative', label: 'Negative' },
              ]}
              className="w-[116px] shrink-0"
            />
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                setAdding(false);
                setNewTitle('');
              }}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={busy}>
              Save
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}

export function InspectorBugsTab({
  bugs,
  busy,
  onAddBug,
  onBugStatus,
  onDeleteBug,
}: {
  bugs: BugResponse[];
  busy: boolean;
  onAddBug: (
    title: string,
    severity: 'critical' | 'major' | 'minor' | 'trivial',
    category: 'frontend' | 'backend' | 'all' | 'other'
  ) => Promise<void>;
  onBugStatus: (bugId: number, status: string) => Promise<void>;
  onDeleteBug: (bugId: number) => Promise<void>;
}) {
  const confirm = useConfirm();
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [severity, setSeverity] = useState<'critical' | 'major' | 'minor' | 'trivial'>('major');
  const [category, setCategory] = useState<'frontend' | 'backend' | 'all' | 'other'>('other');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    await onAddBug(newTitle.trim(), severity, category);
    setNewTitle('');
    setAdding(false);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-semibold text-label-secondary">
          Bugs ({bugs.length})
        </span>
        <Button size="sm" variant="ghost" onClick={() => setAdding(true)}>
          <Plus className="w-3.5 h-3.5" /> Add Bug
        </Button>
      </div>
      <div className="space-y-2">
        {bugs.length === 0 && !adding ? (
          <div className="py-5 px-4 rounded-xl bg-surface-secondary/35 border border-dashed border-separator text-center space-y-2">
            <p className="text-[12.5px] text-label-secondary">Belum ada bug</p>
            <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
              <Plus className="w-3.5 h-3.5" /> Add Bug
            </Button>
          </div>
        ) : (
          bugs.map((b) => (
            <div
              key={b.id}
              className="p-3 rounded-xl bg-surface-secondary/50 border border-separator flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-[13px] font-medium text-label-primary truncate">
                  {b.title}
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <StatusPill status={b.status} size="xs" />
                  <PriorityBadge priority={b.severity} />
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <SelectField
                  size="sm"
                  ariaLabel={`Bug status for ${b.title}`}
                  value={b.status}
                  onChange={(val) => void onBugStatus(b.id, val)}
                  options={['open', 'fixing', 'fixed', 'closed'].map((s) => ({
                    value: s,
                    label: getStatusMeta(s).label,
                  }))}
                  className="w-[104px]"
                />
                <button
                  type="button"
                  title="Delete bug"
                  onClick={() =>
                    void confirm({
                      title: 'Hapus Bug?',
                      description: `Bug "${b.title}" akan dihapus dari task ini.`,
                      confirmLabel: 'Hapus',
                      destructive: true,
                      onConfirm: () => onDeleteBug(b.id),
                    })
                  }
                  className="p-1.5 rounded text-label-tertiary hover:text-sys-red hover:bg-sys-red/10 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
        {adding && (
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="p-2.5 rounded-xl bg-surface-secondary/45 border border-separator flex flex-wrap sm:flex-nowrap items-center gap-2"
          >
            <input
              type="text"
              autoFocus
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Bug title…"
              className={inputClass}
            />
            <SelectField
              size="sm"
              ariaLabel="Bug category"
              value={category}
              onChange={(val) =>
                setCategory(val as 'frontend' | 'backend' | 'all' | 'other')
              }
              options={[
                { value: 'frontend', label: 'Frontend' },
                { value: 'backend', label: 'Backend' },
                { value: 'all', label: 'All' },
                { value: 'other', label: 'Other' },
              ]}
              className="w-[106px] shrink-0"
            />
            <SelectField
              size="sm"
              ariaLabel="Bug severity"
              value={severity}
              onChange={(val) => setSeverity(val as 'critical' | 'major' | 'minor' | 'trivial')}
              options={[
                { value: 'critical', label: 'Critical' },
                { value: 'major', label: 'Major' },
                { value: 'minor', label: 'Minor' },
                { value: 'trivial', label: 'Trivial' },
              ]}
              className="w-[106px] shrink-0"
            />
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                setAdding(false);
                setNewTitle('');
              }}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={busy}>
              Save
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
