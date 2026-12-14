import { Link } from 'react-router-dom';
import { Inbox, MessageSquareOff, ServerOff } from 'lucide-react';
import { Button } from '@/components/shared';

export function ChatPage() {
  return (
    <div className="flex-1 min-h-0 h-full w-full flex items-center justify-center p-6">
      <div className="apple-card max-w-md w-full p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-sys-orange/12 text-sys-orange flex items-center justify-center mx-auto">
          <MessageSquareOff className="w-6 h-6" />
        </div>
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sys-orange/10 text-sys-orange text-[11.5px] font-semibold">
            <ServerOff className="w-3.5 h-3.5" /> Data belum tersedia di server
          </div>
          <h2 className="text-[18px] font-semibold font-display text-label-primary">
            Workspace Chat Belum Tersedia
          </h2>
          <p className="text-[13px] text-label-secondary leading-relaxed">
            Data belum tersedia di server. Endpoint Chat belum tersedia di{' '}
            <span className="font-mono-code text-[12px]">kpi-management-backend</span>. Gunakan
            komentar task atau menu Inbox untuk komunikasi tim yang tersimpan di server.
          </p>
        </div>
        <div className="pt-2 flex items-center justify-center gap-2">
          <Link to="/inbox">
            <Button size="sm">
              <Inbox className="w-4 h-4" /> Buka Inbox
            </Button>
          </Link>
          <Link to="/tasks">
            <Button size="sm" variant="secondary">
              Lihat Tasks
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
