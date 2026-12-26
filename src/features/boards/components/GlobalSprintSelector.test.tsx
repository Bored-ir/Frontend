import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { test, expect, vi } from 'vitest';
import { GlobalSprintSelector } from './GlobalSprintSelector';

test('bounds navigation, marks the selection and offers a bounded jump list', async () => {
  const onChange = vi.fn();
  const validate = vi.fn(async () => true);
  const sprint = { boardName: 'Research', number: 1, currentNumber: 10000, onChange, validate };
  const { rerender } = render(<GlobalSprintSelector locale="en" sprint={sprint} />);
  expect(screen.getByLabelText('Previous sprint')).toBeDisabled();
  fireEvent.click(screen.getByLabelText('Next sprint'));
  expect(onChange).toHaveBeenCalledWith(2);
  const button = screen.getByRole('button', { name: /Select sprint/ });
  expect(button.querySelector('svg')).toBeNull();
  fireEvent.click(button);
  expect(screen.getAllByRole('button', { pressed: true })).toHaveLength(1);
  expect(screen.getAllByRole('button', { pressed: false })).toHaveLength(6);
  const input = screen.getByRole('textbox');
  expect(input).toHaveFocus();
  fireEvent.input(input, { target: { value: '10001' } });
  fireEvent.click(screen.getByText('View sprint'));
  expect(input).toBeInvalid();
  expect(validate).not.toHaveBeenCalled();
  fireEvent.input(input, { target: { value: '۴۲' } });
  fireEvent.click(screen.getByText('View sprint'));
  await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(42));
  expect(validate).toHaveBeenCalledWith(42);
  expect(button).toHaveFocus();
  fireEvent.click(button);
  fireEvent.click(screen.getByText('Return to current sprint'));
  expect(onChange).toHaveBeenLastCalledWith(10000);
  rerender(<GlobalSprintSelector locale="en" sprint={{ ...sprint, number: 10000 }} />);
  expect(screen.getByLabelText('Next sprint')).toBeDisabled();
  fireEvent.click(button);
  fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Escape' });
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(button).toHaveFocus();
});

test('a late jump cannot override a subsequent dropdown choice', async () => {
  let resolveJump: (result: boolean) => void = () => {};
  const pending = new Promise<boolean>((resolve) => {
    resolveJump = resolve;
  });
  const onChange = vi.fn();
  render(
    <GlobalSprintSelector
      locale="en"
      sprint={{
        number: 15,
        currentNumber: 15,
        boardName: 'Board',
        validate: () => pending,
        onChange,
      }}
    />,
  );
  fireEvent.click(screen.getByRole('button', { name: /Select sprint/ }));
  fireEvent.input(screen.getByRole('textbox'), { target: { value: '2' } });
  fireEvent.click(screen.getByText('View sprint'));
  fireEvent.click(screen.getByRole('button', { name: 'Sprint 14 Historical sprint' }));
  resolveJump(true);
  await pending;
  expect(onChange).toHaveBeenCalledOnce();
  expect(onChange).toHaveBeenCalledWith(14);
});

test('compact trigger exposes the same sprint controls in its popup', () => {
  const onChange = vi.fn();
  render(
    <GlobalSprintSelector
      compact
      locale="en"
      sprint={{ boardName: 'Project', number: 8, currentNumber: 9, onChange }}
    />,
  );
  const trigger = screen.getByRole('button', {
    name: /Select sprint.*Project.*Sprint 8.*Historical/,
  });
  fireEvent.click(trigger);
  fireEvent.click(screen.getByRole('button', { name: 'Previous sprint' }));
  expect(onChange).toHaveBeenCalledWith(7);
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(trigger).toHaveFocus();
});
