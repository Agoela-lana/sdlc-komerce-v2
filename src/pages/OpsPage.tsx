import { useState } from 'react';
import { CreditCard, Database, ShieldAlert, Terminal } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { canAccessOps } from '@/lib/rbac';
import { EmptyState, SegmentedControl } from '@/components/shared';
import { MongoLogTab } from '@/features/ops/mongolog/MongoLogTab';
import { XenditOpsTab } from '@/features/ops/xendit/XenditOpsTab';
import { MonitOpsTab } from '@/features/ops/monit/MonitOpsTab';

type OpsTab = 'mongolog' | 'xendit' | 'monit';

export function OpsPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<OpsTab>('mongolog');

  if (!canAccessOps(user?.role_name)) {
    return (
      <div className="max-w-xl mx-auto py-12">
        <EmptyState
          icon={<ShieldAlert className="w-6 h-6 text-sys-orange" />}
          title="Ops & Finance Access Restricted"
          description="This workspace tool is limited to Backend, Lead, Product Manager, and Admin roles."
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-[20px] font-semibold font-display">Ops &amp; Finance Services</h2>
        <p className="text-[13px] text-label-secondary">
          Inspect MongoDB application logs, Xendit proxy invoices/disbursements/QR codes, and Monit cards &amp; callbacks.
        </p>
      </div>

      <SegmentedControl<OpsTab>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'mongolog', label: 'MongoLog Explorer', icon: <Database className="w-3.5 h-3.5" /> },
          { value: 'xendit', label: 'Xendit Finance', icon: <CreditCard className="w-3.5 h-3.5" /> },
          { value: 'monit', label: 'Monit Cards & Tx', icon: <Terminal className="w-3.5 h-3.5" /> },
        ]}
      />

      {tab === 'mongolog' ? (
        <MongoLogTab />
      ) : tab === 'xendit' ? (
        <XenditOpsTab />
      ) : (
        <MonitOpsTab />
      )}
    </div>
  );
}
