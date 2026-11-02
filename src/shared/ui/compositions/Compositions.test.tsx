import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { expect, test, vi } from 'vitest';
import { Checklist, type ChecklistItem } from './Checklist';
import { FeedbackCard } from './FeedbackCard';
import { ProgressBar, ProgressRing } from '../primitives/Progress';

test('checklist callbacks keep items controlled and additions trim labels', () => {
  const add = vi.fn();
  function Example() {
    const [items, setItems] = useState<ChecklistItem[]>([
      { id: 'a', label: 'Review', completed: false },
    ]);
    return (
      <Checklist
        title="Checklist"
        items={items}
        onToggle={(id, completed) =>
          setItems((current) =>
            current.map((item) => (item.id === id ? { ...item, completed } : item)),
          )
        }
        onAdd={add}
      />
    );
  }
  render(<Example />);
  fireEvent.click(screen.getByRole('checkbox', { name: 'Review' }));
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1');
  fireEvent.change(screen.getByLabelText('New checklist item'), {
    target: { value: '   Next step   ' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Add item' }));
  expect(add).toHaveBeenCalledWith('Next step');
  expect(screen.getByLabelText('New checklist item')).toHaveValue('');
});

test('vote communicates its toggled state and respects the caller disable state', () => {
  const change = vi.fn();
  const props = { author: 'Ava', category: 'Feedback', children: 'Review feedback' };
  const { rerender } = render(
    <FeedbackCard
      {...props}
      vote={{ count: 4, pressed: false, onPressedChange: change, label: 'Vote' }}
    />,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Vote' }));
  expect(change).toHaveBeenLastCalledWith(true);
  rerender(
    <FeedbackCard
      {...props}
      vote={{ count: 5, pressed: true, onPressedChange: change, label: 'Vote', disabled: true }}
    />,
  );
  const button = screen.getByRole('button', { name: 'Vote' });
  expect(button).toHaveAttribute('aria-pressed', 'true');
  expect(button).toBeDisabled();
});

test('progress clamps out-of-range values and represents indeterminate progress honestly', () => {
  render(
    <>
      <ProgressBar label="Completed" value={200} max={32} />
      <ProgressRing label="Pending" />
      <ProgressBar label="Negative" value={-2} max={0} />
    </>,
  );
  expect(screen.getByRole('progressbar', { name: 'Completed' })).toHaveAttribute(
    'aria-valuenow',
    '32',
  );
  expect(screen.getByRole('progressbar', { name: 'Negative' })).toHaveAttribute(
    'aria-valuenow',
    '0',
  );
  const pending = screen.getByRole('progressbar', { name: 'Pending' });
  expect(pending).not.toHaveAttribute('aria-valuenow');
  expect(within(pending).getByText('…')).toBeInTheDocument();
});
