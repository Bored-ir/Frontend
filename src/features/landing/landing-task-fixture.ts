import { createSprintBoardFixture } from '../boards/lib/sprint-board-fixture';
import type { SprintBoardData } from '../boards/types/board-types';

const previewTaskIds = new Set(['104', '101', '99']);

/** Compact task sample: three production cards with details, checklist, and comments. */
export function createLandingTaskPreviewFixture(): SprintBoardData {
  const fixture = createSprintBoardFixture();
  return {
    ...fixture,
    tasks: fixture.tasks.filter((task) => previewTaskIds.has(task.id)),
  };
}
