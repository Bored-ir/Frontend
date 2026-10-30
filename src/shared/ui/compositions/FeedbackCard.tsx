import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';
import { glassPanelClass, type UiSurface } from '../glass';
import { Avatar } from '../primitives/Avatar';
import { Button } from '../primitives/Button';

export type VoteControlProps = {
  count: number;
  pressed: boolean;
  onPressedChange: (pressed: boolean) => void;
  label: string;
  disabled?: boolean;
};
export function VoteControl({
  count,
  pressed,
  onPressedChange,
  label,
  disabled,
}: VoteControlProps) {
  return (
    <Button
      variant={pressed ? 'secondary' : 'outline'}
      size="sm"
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={() => onPressedChange(!pressed)}
    >
      <span aria-hidden="true">↑</span>
      <span>{count}</span>
    </Button>
  );
}
export type FeedbackCardProps = {
  author: string;
  category: string;
  children: ReactNode;
  vote: VoteControlProps;
  surface?: UiSurface;
};
export function FeedbackCard({
  author,
  category,
  children,
  vote,
  surface = 'solid',
}: FeedbackCardProps) {
  return (
    <article
      className={cn(
        'min-w-0 space-y-4 rounded-card p-4',
        surface === 'glass' ? glassPanelClass : 'border border-border bg-surface shadow-sm',
      )}
    >
      <p className="text-xs font-medium text-primary-foreground">{category}</p>
      <div className="text-sm text-text [overflow-wrap:anywhere]">{children}</div>
      <footer className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Avatar name={author} size="sm" />
          <span className="text-xs text-text-muted">{author}</span>
        </div>
        <VoteControl {...vote} />
      </footer>
    </article>
  );
}
