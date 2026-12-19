import type { HTMLAttributes } from 'react';

export type MaterialSymbolProps = HTMLAttributes<HTMLSpanElement> & {
  name: string;
  filled?: boolean;
};

export function MaterialSymbol({
  name,
  filled = false,
  className = '',
  ...props
}: MaterialSymbolProps) {
  return (
    <span
      aria-hidden="true"
      className={`material-symbol ${className}`}
      data-symbol={name}
      data-filled={filled ? 'true' : undefined}
      {...props}
    />
  );
}
