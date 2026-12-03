import { useState, type HTMLAttributes } from 'react';

import { cn } from '../../lib/cn';
import { PlusIcon } from './icons';

export type AvatarProps = HTMLAttributes<HTMLSpanElement> & {
  name: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg';
};

const sizeClass = {
  sm: 'size-7 text-[0.65rem]',
  md: 'size-9 text-xs',
  lg: 'size-11 text-sm',
} as const;

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0]?.[0] ?? '';
  const second = parts.length > 1 ? (parts.at(-1)?.[0] ?? '') : (parts[0]?.[1] ?? '');
  return `${first}${second}`.toUpperCase();
}

export function Avatar({ name, src, size = 'md', className, ...props }: AvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string>();
  return (
    <span
      title={name}
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-surface-2 font-semibold text-text',
        sizeClass[size],
        className,
      )}
      {...props}
    >
      {src && src !== failedSrc ? (
        <img
          src={src}
          alt=""
          className="size-full object-cover"
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <span aria-hidden>{initials(name)}</span>
      )}
      <span className="sr-only">{name}</span>
    </span>
  );
}

export type AvatarGroupProps = {
  people: Array<{ name: string; src?: string }>;
  max?: number;
  onAdd?: () => void;
  className?: string;
};

export function AvatarGroup({ people, max = 3, onAdd, className }: AvatarGroupProps) {
  const visible = people.slice(0, max);
  const overflow = people.length - visible.length;

  return (
    <div className={cn('flex items-center', className)}>
      {visible.map((person, index) => (
        <Avatar
          key={`${person.name}-${index}`}
          name={person.name}
          {...(person.src ? { src: person.src } : {})}
          size="sm"
          className={cn(index > 0 && '-ms-2')}
        />
      ))}
      {overflow > 0 ? (
        <span className="-ms-2 inline-flex size-7 items-center justify-center rounded-full border border-border bg-surface text-[0.65rem] font-semibold text-text-muted">
          +{overflow}
        </span>
      ) : null}
      {onAdd ? (
        <button
          type="button"
          onClick={onAdd}
          aria-label="Add person"
          className="-ms-1 inline-flex size-7 items-center justify-center rounded-full border border-dashed border-border bg-surface text-text-muted hover:text-text"
        >
          <PlusIcon className="size-3.5" />
        </button>
      ) : null}
    </div>
  );
}
