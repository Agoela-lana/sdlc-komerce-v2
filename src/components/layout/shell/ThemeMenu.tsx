import { Check, Droplets, Monitor, Moon, Sparkles, Sun } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useTheme, type ThemePreference } from '@/context/ThemeContext';
import { cn } from '@/lib/utils';

const THEME_OPTIONS: ReadonlyArray<{
  id: ThemePreference;
  label: string;
  icon: typeof Sun;
  group: 'standard' | 'glass';
}> = [
  { id: 'light', label: 'Light Mode', icon: Sun, group: 'standard' },
  { id: 'dark', label: 'Dark Mode', icon: Moon, group: 'standard' },
  { id: 'system', label: 'System', icon: Monitor, group: 'standard' },
  { id: 'glass-light', label: 'Liquid Glass Day', icon: Sparkles, group: 'glass' },
  { id: 'glass-dark', label: 'Liquid Glass Night', icon: Droplets, group: 'glass' },
];

const THEME_LABELS: Record<ThemePreference, string> = {
  light: 'Light Mode',
  dark: 'Dark Mode',
  system: 'System',
  'glass-light': 'Liquid Glass Day',
  'glass-dark': 'Liquid Glass Night',
};

export function ThemeMenu({ collapsed }: { collapsed: boolean }) {
  const { preference, theme, isGlass, setTheme } = useTheme();
  const standardOptions = THEME_OPTIONS.filter((o) => o.group === 'standard');
  const glassOptions = THEME_OPTIONS.filter((o) => o.group === 'glass');

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          title={`Appearance: ${preference === 'system' ? `System (${theme})` : THEME_LABELS[preference]}`}
          aria-label="Toggle appearance"
          className="p-1.5 rounded-lg text-label-secondary hover:bg-hover hover:text-label-primary cursor-pointer"
        >
          {isGlass ? (
            preference === 'glass-dark' ? (
              <Droplets className="w-4 h-4 text-sys-blue" />
            ) : (
              <Sparkles className="w-4 h-4 text-sys-blue" />
            )
          ) : preference === 'system' ? (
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
        className="w-[196px] p-1.5 rounded-[12px]"
      >
        {standardOptions.map((opt) => {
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

        <DropdownMenuSeparator className="my-1" />

        {glassOptions.map((opt) => {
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
