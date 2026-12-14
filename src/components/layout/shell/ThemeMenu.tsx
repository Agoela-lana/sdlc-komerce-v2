import { Check, Monitor, Moon, Sun } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useTheme } from '@/context/ThemeContext';
import { cn } from '@/lib/utils';

const THEME_OPTIONS = [
  { id: 'light', label: 'Light Mode', icon: Sun },
  { id: 'dark', label: 'Dark Mode', icon: Moon },
  { id: 'system', label: 'System', icon: Monitor },
] as const;

export function ThemeMenu({ collapsed }: { collapsed: boolean }) {
  const { preference, theme, setTheme } = useTheme();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          title={`Appearance: ${preference === 'system' ? `System (${theme})` : preference}`}
          aria-label="Toggle appearance"
          className="p-1.5 rounded-lg text-label-secondary hover:bg-hover hover:text-label-primary cursor-pointer"
        >
          {preference === 'system' ? (
            <Monitor className="w-4 h-4" />
          ) : theme === 'dark' ? (
            <Moon className="w-4 h-4" />
          ) : (
            <Sun className="w-4 h-4" />
          )}
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        side={collapsed ? 'right' : 'top'}
        align={collapsed ? 'end' : 'end'}
        sideOffset={8}
        className="w-[168px] p-1.5 rounded-[12px]"
      >
        {THEME_OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const active = preference === opt.id;
          return (
            <DropdownMenuItem
              key={opt.id}
              onSelect={() => setTheme(opt.id)}
              className={cn(
                'px-2.5 py-1.5 rounded-[8px] text-[12.5px] flex items-center justify-between gap-2 cursor-pointer',
                active
                  ? 'bg-active text-sys-blue font-medium focus:bg-active focus:text-sys-blue'
                  : 'text-label-primary'
              )}
            >
              <span className="flex items-center gap-2">
                <Icon className="w-3.5 h-3.5" />
                <span>{opt.label}</span>
              </span>
              {active && <Check className="w-3.5 h-3.5 shrink-0" />}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
