import { SprintBoardView } from './SprintBoardPage';
import { useDemoSprintBoard } from '../../features/boards/hooks/useDemoSprintBoard';
import { useBoardFilters } from '../../features/boards/hooks/useBoardFilters';
import type { BoardLocale } from '../../features/boards/types/board-types';

export function DemoSprintBoardPage({
  locale,
  onLocale,
}: {
  locale: BoardLocale;
  onLocale: () => void;
}) {
  const board = useDemoSprintBoard();
  const filters = useBoardFilters();
  return (
    <SprintBoardView
      board={board}
      mode="demo"
      filters={filters}
      locale={locale}
      onLocale={onLocale}
    />
  );
}
