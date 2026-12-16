import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { expect, test, vi } from 'vitest';
import { Button } from '../primitives/Button';
import { SelectField } from '../primitives/Input';
import { HeaderActions } from '../navigation/HeaderActions';
import { DatePicker } from './DatePicker';
import { DropdownMenu } from './DropdownMenu';
import { Modal } from './Modal';
import { Tooltip } from './Tooltip';

test('nested select remains inside the dialog and Escape dismisses one layer at a time', () => {
  const close = vi.fn();
  render(
    <Modal open title="Settings" onClose={close}>
      <SelectField
        label="Visibility"
        options={[
          { value: 'private', label: 'Private' },
          { value: 'public', label: 'Public' },
        ]}
      />
    </Modal>,
  );
  const dialog = screen.getByRole('dialog', { name: 'Settings' });
  const trigger = within(dialog).getByRole('button', { name: 'Visibility' });
  fireEvent.click(trigger);
  const options = within(dialog).getByRole('listbox');
  fireEvent.keyDown(within(options).getByRole('option', { name: 'Private' }), { key: 'Escape' });
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  expect(close).not.toHaveBeenCalled();
  expect(trigger).toHaveFocus();
  fireEvent.keyDown(trigger, { key: 'Escape' });
  expect(close).toHaveBeenCalledOnce();
});

test('menu enters enabled items, supports End and returns focus after selection', () => {
  const select = vi.fn();
  render(
    <DropdownMenu
      label="Actions"
      trigger={<Button>Actions</Button>}
      items={[
        { id: 'disabled', label: 'Unavailable', disabled: true },
        { id: 'a', label: 'First' },
        { id: 'b', label: 'Last', onSelect: select },
      ]}
    />,
  );
  const trigger = screen.getByRole('button', { name: 'Actions' });
  fireEvent.keyDown(trigger, { key: 'ArrowDown' });
  expect(screen.getByRole('menuitem', { name: 'First' })).toHaveFocus();
  fireEvent.keyDown(document.activeElement ?? document.body, { key: 'End' });
  expect(screen.getByRole('menuitem', { name: 'Last' })).toHaveFocus();
  fireEvent.click(document.activeElement ?? document.body);
  expect(select).toHaveBeenCalledOnce();
  expect(trigger).toHaveFocus();
});

test('account theme submenu marks the selected theme and sends the chosen family', () => {
  const onProfileThemeChange = vi.fn();
  const onThemeToggle = vi.fn();
  render(
    <HeaderActions
      language="en"
      theme="dark"
      surface="solid"
      user={{ name: 'Jordan Lee' }}
      onThemeToggle={onThemeToggle}
      profileTheme="theme_1"
      onProfileThemeChange={onProfileThemeChange}
      onLanguageToggle={() => undefined}
      showNotifications={false}
      showLogout={false}
    />,
  );

  fireEvent.click(screen.getAllByRole('button', { name: 'Account menu' })[0]!);
  fireEvent.click(screen.getByRole('menuitem', { name: 'Change theme' }));

  const submenu = screen.getByRole('menu', { name: 'Change theme' });
  expect(within(submenu).getByRole('menuitemradio', { name: 'Warm Stone' })).toBeChecked();
  fireEvent.click(within(submenu).getByRole('menuitemradio', { name: 'Cosmic Blue' }));

  expect(onProfileThemeChange).toHaveBeenCalledWith('theme_2');
  fireEvent.click(screen.getByRole('button', { name: 'Toggle theme' }));
  expect(onThemeToggle).toHaveBeenCalledOnce();
});

test('external date commits replace drafts and navigate to the committed month', () => {
  const change = vi.fn();
  const { rerender } = render(<DatePicker value={new Date(2026, 10, 1)} onChange={change} />);
  fireEvent.click(screen.getByRole('button', { name: 'Thursday, November 5, 2026' }));
  rerender(<DatePicker value={new Date(2026, 11, 12)} onChange={change} />);
  expect(screen.getByRole('grid')).toHaveAccessibleName('December 2026');
  fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
  expect(change).toHaveBeenLastCalledWith(new Date(2026, 11, 12));
});

test('calendar roves across month boundaries with full-date labels', () => {
  render(<DatePicker value={new Date(2026, 10, 30)} onChange={() => undefined} weekStartsOn={1} />);
  const last = screen.getByRole('button', { name: 'Monday, November 30, 2026' });
  last.focus();
  fireEvent.keyDown(last, { key: 'ArrowRight' });
  expect(screen.getByRole('button', { name: 'Tuesday, December 1, 2026' })).toHaveFocus();
  expect(
    screen.getAllByRole('gridcell').filter((cell) => cell.querySelector('[tabindex="0"]')),
  ).toHaveLength(1);
});

test('tooltip describes its focusable child and Escape dismisses it', () => {
  render(
    <Tooltip content="Review this change">
      <Button>Review</Button>
    </Tooltip>,
  );
  const trigger = screen.getByRole('button', { name: 'Review' });
  fireEvent.focus(trigger);
  expect(trigger).toHaveAccessibleDescription('Review this change');
  fireEvent.keyDown(trigger, { key: 'Escape' });
  expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  expect(trigger).not.toHaveAttribute('aria-describedby');
});

test('date clear commits null and reopening discards a cancelled draft', () => {
  function Example() {
    const [open, setOpen] = useState(true);
    return (
      <>
        <button onClick={() => setOpen((value) => !value)}>Toggle</button>
        {open ? <DatePicker value={new Date(2026, 10, 1)} onChange={change} /> : null}
      </>
    );
  }
  const change = vi.fn();
  render(<Example />);
  fireEvent.click(screen.getByRole('button', { name: 'Thursday, November 5, 2026' }));
  fireEvent.click(screen.getByRole('button', { name: 'Toggle' }));
  fireEvent.click(screen.getByRole('button', { name: 'Toggle' }));
  fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
  expect(change).toHaveBeenLastCalledWith(new Date(2026, 10, 1));
  fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
  expect(change).toHaveBeenLastCalledWith(null);
});
