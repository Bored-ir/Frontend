import { useId, useRef, type ReactNode } from 'react';
import { cn } from '../../lib/cn';

export type TabItem = { id: string; label: string; panel: ReactNode };
export type TabsProps = {
  items: TabItem[];
  value: string;
  onChange: (id: string) => void;
  className?: string;
  'aria-label': string;
};

export function Tabs({ items, value, onChange, className, 'aria-label': label }: TabsProps) {
  const baseId = useId();
  const root = useRef<HTMLDivElement>(null);
  return (
    <div className={className}>
      <div
        ref={root}
        role="tablist"
        aria-label={label}
        className="flex flex-wrap gap-1 border-b border-border"
        onKeyDown={(event) => {
          const index = items.findIndex((item) => item.id === value);
          const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
          let next: number | undefined;
          if (event.key === 'ArrowRight')
            next = (index + (rtl ? -1 : 1) + items.length) % items.length;
          if (event.key === 'ArrowLeft')
            next = (index + (rtl ? 1 : -1) + items.length) % items.length;
          if (event.key === 'Home') next = 0;
          if (event.key === 'End') next = items.length - 1;
          if (next === undefined) return;
          event.preventDefault();
          const target = items[next];
          if (target) {
            onChange(target.id);
            root.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
          }
        }}
      >
        {items.map((item) => (
          <button
            key={item.id}
            id={baseId + '-tab-' + item.id}
            type="button"
            role="tab"
            aria-selected={value === item.id}
            aria-controls={baseId + '-panel-' + item.id}
            tabIndex={value === item.id ? 0 : -1}
            onClick={() => onChange(item.id)}
            className={cn(
              '-mb-px border-b-2 px-3 py-2 text-sm font-medium',
              value === item.id
                ? 'border-primary text-primary-foreground'
                : 'border-transparent text-text-muted hover:text-text',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
      {items.map((item) => (
        <div
          key={item.id}
          id={baseId + '-panel-' + item.id}
          role="tabpanel"
          aria-labelledby={baseId + '-tab-' + item.id}
          hidden={value !== item.id}
          tabIndex={0}
          className="py-3 text-sm text-text-muted"
        >
          {item.panel}
        </div>
      ))}
    </div>
  );
}
