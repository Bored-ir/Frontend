import type { SVGProps } from 'react';
import { MaterialSymbol } from './MaterialSymbol';

type IconProps = SVGProps<SVGSVGElement>;

function material(name: string, props: IconProps) {
  return <MaterialSymbol name={name} className={props.className} style={props.style} />;
}

export function PlusIcon(props: IconProps) {
  return material('add', props);
}

export function SpinnerIcon(props: IconProps) {
  return material('progress_activity', props);
}

export function EyeIcon(props: IconProps) {
  return material('visibility', props);
}

export function EyeOffIcon(props: IconProps) {
  return material('visibility_off', props);
}

export function SearchIcon(props: IconProps) {
  return material('search', props);
}

export function CheckIcon(props: IconProps) {
  return material('check', props);
}

export function XIcon(props: IconProps) {
  return material('close', props);
}

export function ChevronDownIcon(props: IconProps) {
  return material('keyboard_arrow_down', props);
}

export function AlertIcon(props: IconProps) {
  return material('error', props);
}

export function InfoIcon(props: IconProps) {
  return material('info', props);
}

export function WarningIcon(props: IconProps) {
  return material('warning', props);
}

export function TrashIcon(props: IconProps) {
  return material('delete', props);
}

export function PencilIcon(props: IconProps) {
  return material('edit', props);
}

export function QuestionIcon(props: IconProps) {
  return material('help', props);
}

export function FolderIcon(props: IconProps) {
  return material('folder', props);
}

export function CommentIcon(props: IconProps) {
  return material('comment', props);
}

export function CalendarIcon(props: IconProps) {
  return material('calendar_month', props);
}

export function UsersIcon(props: IconProps) {
  return material('group', props);
}

export function ChecklistIcon(props: IconProps) {
  return material('checklist', props);
}

export function MoreIcon(props: IconProps) {
  return material('more_horiz', props);
}

export function PaperclipIcon(props: IconProps) {
  return material('attach_file', props);
}

export function FileTextIcon(props: IconProps) {
  return material('description', props);
}

export function CsvFileIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M14 3H7.5A1.5 1.5 0 0 0 6 4.5v15A1.5 1.5 0 0 0 7.5 21h9a1.5 1.5 0 0 0 1.5-1.5V8.5L14 3Z" />
      <path d="M141 3v5.5h5.5M9 12h6M9 15h6M9 18h2" />
    </svg>
  );
}

export function ChevronLeftIcon(props: IconProps) {
  return material('chevron_left', props);
}

export function ChevronRightIcon(props: IconProps) {
  return material('chevron_right', props);
}

export function FlagIcon(props: IconProps) {
  return material('flag', props);
}

export function UploadIcon(props: IconProps) {
  return material('upload', props);
}

export function DownloadIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 5v11M8 12l4 4 4-4M5 19h14" />
    </svg>
  );
}

export function ArrowRightIcon(props: IconProps) {
  return material('arrow_forward', props);
}

export function PhoneIcon(props: IconProps) {
  return material('phone', props);
}

export function LockIcon(props: IconProps) {
  return material('lock', props);
}

export function UnlockIcon(props: IconProps) {
  return material('lock_open', props);
}

export function SunIcon(props: IconProps) {
  return material('sunny', props);
}

export function MoonIcon(props: IconProps) {
  return material('dark_mode', props);
}

export function BoardIcon(props: IconProps) {
  return material('dashboard', props);
}

export function DashboardIcon(props: IconProps) {
  return material('space_dashboard', props);
}

export function SprintIcon(props: IconProps) {
  return material('bolt', props);
}

export function ChartIcon(props: IconProps) {
  return material('insert_chart', props);
}

export function SettingsIcon(props: IconProps) {
  return material('settings', props);
}

export function SidebarIcon(props: IconProps) {
  return material('view_sidebar', props);
}

export function BellIcon(props: IconProps) {
  return material('notifications', props);
}
export function FilterIcon(props: IconProps) {
  return material('filter_alt', props);
}
export function ExpandIcon(props: IconProps) {
  return material('open_in_full', props);
}
export function SendIcon(props: IconProps) {
  return material('send', props);
}

export function GripIcon(props: IconProps) {
  return material('drag_indicator', props);
}
