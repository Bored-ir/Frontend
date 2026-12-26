import { createSprintBoardFixture } from '../boards/lib/sprint-board-fixture';
import type { SprintBoardData } from '../boards/types/board-types';

const previewListTypes = new Set(['todo', 'in_progress', 'done']);
const previewTaskIds = new Set(['104', '101', '99']);

/** Compact hero sample: three production lists and one card each. */
export function createLandingSprintPreviewFixture(): SprintBoardData {
  const fixture = createSprintBoardFixture();
  const columns = fixture.columns.filter((column) => previewListTypes.has(column.listType));
  const columnIds = new Set(columns.map((column) => column.id));
  return {
    ...fixture,
    columns,
    tasks: fixture.tasks.filter(
      (task) => columnIds.has(task.columnId) && previewTaskIds.has(task.id),
    ),
  };
}
