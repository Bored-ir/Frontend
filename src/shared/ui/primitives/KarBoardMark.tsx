import karBoardMark from '../../../assets/images/karboard-mark.png';
import { cn } from '../../lib/cn';

export function KarBoardMark({ className = 'size-8' }: { className?: string }) {
  return (
    <img
      src={karBoardMark}
      alt=""
      width={128}
      height={128}
      className={cn('shrink-0 object-contain', className)}
    />
  );
}
