import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';

import { burndownCopy } from '../lib/translations';
import type { DailyEffortForm } from '../types/burndown';
import { BurndownDailyEffort } from './BurndownDailyEffort';

vi.mock('../../../shared/ui/primitives/icons', () => {
  const Icon = ({ className }: { className?: string }) => (
    <svg className={className} aria-hidden="true" />
  );
  return {
    AlertIcon: Icon,
    CheckIcon: Icon,
    ChevronDownIcon: Icon,
    EyeIcon: Icon,
    EyeOffIcon: Icon,
    SearchIcon: Icon,
    SpinnerIcon: Icon,
    UploadIcon: Icon,
  };
});

const copy = burndownCopy.en;

function makeProps(overrides: Partial<React.ComponentProps<typeof BurndownDailyEffort>> = {}) {
  const form: DailyEffortForm = {
    date: '2026-11-03',
    actualPoints: '',
    estimatedPoints: '',
    description: '',
  };
  return {
    copy,
    language: 'en' as const,
    form,
    minDate: '2026-11-03',
    maxDate: '2026-11-16',
    canEdit: true,
    canSubmit: false,
    hasExistingRecord: false,
    onDateChange: vi.fn(),
    onFormChange: vi.fn(),
    onSave: vi.fn((): 'saved' | 'values' | 'description' => 'saved'),
    ...overrides,
  };
}

test('renders the provided initial form values and disables submission without point values', () => {
  render(<BurndownDailyEffort {...makeProps()} />);

  expect(screen.getByLabelText(copy.cycleDay)).toHaveValue('2026-11-03');
  expect(screen.getByLabelText(copy.actualPoints)).toHaveValue(null);
  expect(screen.getByLabelText(copy.estimatedPoints)).toHaveValue(null);
  expect(screen.getByLabelText(copy.description)).toHaveValue('');
  expect(screen.getByRole('button', { name: copy.recordDailyLog })).toBeDisabled();
});

test('reports a missing description and invokes the save callback on submission', () => {
  const onSave = vi.fn((): 'saved' | 'values' | 'description' => 'description');
  render(
    <BurndownDailyEffort
      {...makeProps({
        form: {
          date: '2026-11-04',
          actualPoints: '1.25',
          estimatedPoints: '2',
          description: '',
        },
        canSubmit: true,
        onSave,
      })}
    />,
  );

  fireEvent.click(screen.getByRole('button', { name: copy.recordDailyLog }));

  expect(onSave).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('alert')).toHaveTextContent(copy.requiredDescription);
});

test('does not submit a value that violates the point input step', () => {
  const onSave = vi.fn((): 'saved' | 'values' | 'description' => 'saved');
  render(
    <BurndownDailyEffort
      {...makeProps({
        form: {
          date: '2026-11-04',
          actualPoints: '1.001',
          estimatedPoints: '',
          description: 'Synthetic report',
        },
        canSubmit: true,
        onSave,
      })}
    />,
  );

  const points = screen.getByLabelText(copy.actualPoints);
  expect(points).toHaveValue(1.001);
  expect((points as HTMLInputElement).validity.stepMismatch).toBe(true);

  fireEvent.click(screen.getByRole('button', { name: copy.recordDailyLog }));

  expect(onSave).not.toHaveBeenCalled();
});

test('shows point-value validation returned by the save handler', () => {
  const onSave = vi.fn((): 'saved' | 'values' | 'description' => 'values');
  render(
    <BurndownDailyEffort
      {...makeProps({
        form: {
          date: '2026-11-04',
          actualPoints: '1.25',
          estimatedPoints: '2',
          description: 'Synthetic report',
        },
        canSubmit: true,
        onSave,
      })}
    />,
  );

  fireEvent.click(screen.getByRole('button', { name: copy.recordDailyLog }));

  expect(onSave).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('alert')).toHaveTextContent(copy.validation);
});

test('uses the update action for an existing date and forwards successful submission once', () => {
  const onSave = vi.fn((): 'saved' | 'values' | 'description' => 'saved');
  const props = makeProps({
    form: {
      date: '2026-11-05',
      actualPoints: '0',
      estimatedPoints: '0.5',
      description: 'Fixture report',
    },
    canSubmit: true,
    hasExistingRecord: true,
    onSave,
  });
  render(<BurndownDailyEffort {...props} />);

  fireEvent.click(screen.getByRole('button', { name: copy.updateDailyLog }));

  expect(onSave).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test('forwards date and field changes to the controlled form callbacks', () => {
  const onDateChange = vi.fn();
  const onFormChange = vi.fn();
  render(<BurndownDailyEffort {...makeProps({ onDateChange, onFormChange })} />);

  fireEvent.change(screen.getByLabelText(copy.cycleDay), { target: { value: '2026-11-07' } });
  fireEvent.change(screen.getByLabelText(copy.actualPoints), { target: { value: '3.5' } });
  fireEvent.change(screen.getByLabelText(copy.description), {
    target: { value: 'Synthetic test note' },
  });

  expect(onDateChange).toHaveBeenCalledWith('2026-11-07');
  expect(onFormChange).toHaveBeenNthCalledWith(1, 'actualPoints', '3.5');
  expect(onFormChange).toHaveBeenNthCalledWith(2, 'description', 'Synthetic test note');
});

test('makes effort fields and submission unavailable in read-only mode', () => {
  render(<BurndownDailyEffort {...makeProps({ canEdit: false, canSubmit: false })} />);

  expect(screen.getByLabelText(copy.actualPoints)).toBeDisabled();
  expect(screen.getByLabelText(copy.estimatedPoints)).toBeDisabled();
  expect(screen.getByLabelText(copy.description)).toBeDisabled();
  expect(screen.getByRole('button', { name: copy.recordDailyLog })).toBeDisabled();
  expect(screen.getByRole('note')).toHaveTextContent(copy.view);
});
