import type { SVGProps } from 'react';
import { MaterialSymbol } from '../primitives/MaterialSymbol';

type IconProps = SVGProps<SVGSVGElement>;

export function SunIcon(props: IconProps) {
  return <MaterialSymbol name="sunny" className={props.className} />;
}

export function MoonIcon(props: IconProps) {
  return <MaterialSymbol name="dark_mode" className={props.className} />;
}

export function LanguageIcon(props: IconProps) {
  return <MaterialSymbol name="translate" className={props.className} />;
}

export function LogOutIcon(props: IconProps) {
  return <MaterialSymbol name="logout" className={props.className} />;
}

export function UserIcon(props: IconProps) {
  return <MaterialSymbol name="person" className={props.className} />;
}
