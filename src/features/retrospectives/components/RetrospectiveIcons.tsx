import type { SVGProps } from 'react';
import { MaterialSymbol } from '../../../shared/ui/primitives/MaterialSymbol';

type Props = SVGProps<SVGSVGElement>;
type ThumbProps = Props & { filled?: boolean };
export function ThumbsUpIcon(props: ThumbProps) {
  return (
    <MaterialSymbol name="thumb_up" filled={props.filled ?? false} className={props.className} />
  );
}
export function ThumbsDownIcon(props: ThumbProps) {
  return (
    <MaterialSymbol name="thumb_down" filled={props.filled ?? false} className={props.className} />
  );
}
export function PinIcon(props: Props) {
  return <MaterialSymbol name="push_pin" className={props.className} />;
}
export function EyeHiddenIcon(props: Props) {
  return <MaterialSymbol name="visibility_off" className={props.className} />;
}
export function LockAccessIcon(props: Props) {
  return <MaterialSymbol name="lock" className={props.className} />;
}
export function ViewAccessIcon(props: Props) {
  return <MaterialSymbol name="visibility" className={props.className} />;
}

export function EditAccessIcon(props: Props) {
  return <MaterialSymbol name="edit" className={props.className} />;
}
