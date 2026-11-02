import type { BurndownObservation } from '../../shared/ui/charts/BurndownChart';
import type { ChecklistItem } from '../../shared/ui/compositions/Checklist';

export const syntheticObservations: readonly BurndownObservation[] = [
  { id: 'd1', label: 'Day 1', ideal: 32, actual: 32 },
  { id: 'd2', label: 'Day 2', ideal: 28, actual: 30 },
  { id: 'd3', label: 'Day 3', ideal: 24, actual: 24 },
  { id: 'd4', label: 'Day 4', ideal: 20, actual: null },
  { id: 'd5', label: 'Day 5', ideal: 16, actual: 18 },
  { id: 'd6', label: 'Day 6', ideal: 12, actual: 12 },
  { id: 'd7', label: 'Day 7', ideal: 8, actual: null },
  { id: 'd8', label: 'Day 8', ideal: 4, actual: null },
  { id: 'd9', label: 'Day 9', ideal: 0, actual: null },
];
export const exampleChecklist: ChecklistItem[] = [
  { id: 'labels', label: 'Review field labels and descriptions', completed: true },
  { id: 'keyboard', label: 'Check keyboard entry and focus return', completed: false },
  { id: 'rtl', label: 'Verify long Persian content in RTL', completed: false },
];
