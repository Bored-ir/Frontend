import { Button } from '../../../shared/ui/primitives/Button';
import { PlusIcon } from '../../../shared/ui/primitives/icons';
import { glassPanelClass } from '../../../shared/ui/glass';

type Props = {
  label: string;
  onClick: () => void;
};

export function RetrospectiveAddListLane({ label, onClick }: Props) {
  return (
    <div className={`${glassPanelClass} retro-add-list-lane`}>
      <Button
        variant="ghost"
        size="sm"
        leadingIcon={<PlusIcon className="size-3.5" />}
        onClick={onClick}
        className="retro-add-list-button"
      >
        {label}
      </Button>
    </div>
  );
}
