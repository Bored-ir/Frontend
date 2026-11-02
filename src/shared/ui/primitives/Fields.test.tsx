import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { expect, test, vi } from 'vitest';
import { FileUpload, PasswordInput, SelectField } from './Input';
import { OtpInput } from './OtpInput';
import { Tabs } from './Tabs';

test('select enters options by keyboard, moves focus, emits a value and restores focus', () => {
  const change = vi.fn();
  render(
    <SelectField
      label="State"
      name="state"
      options={[
        { value: 'todo', label: 'To Do' },
        { value: 'done', label: 'Done' },
      ]}
      onValueChange={change}
      error="Choose a state"
    />,
  );
  const trigger = screen.getByRole('button', { name: 'State' });
  expect(trigger).toHaveAccessibleDescription('Choose a state');
  fireEvent.keyDown(trigger, { key: 'ArrowDown' });
  expect(screen.getByRole('option', { name: 'To Do' })).toHaveFocus();
  fireEvent.keyDown(document.activeElement ?? trigger, { key: 'End' });
  const done = screen.getByRole('option', { name: 'Done' });
  expect(done).toHaveFocus();
  fireEvent.click(done);
  expect(change).toHaveBeenCalledWith('done');
  expect(trigger).toHaveFocus();
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
});

test('disabled select is excluded from form data; readonly fields preserve their value', () => {
  const { container } = render(
    <form>
      <SelectField
        label="Disabled"
        name="disabled"
        disabled
        options={[{ value: 'todo', label: 'To Do' }]}
      />
      <SelectField
        label="Readonly"
        name="readonly"
        readOnly
        options={[{ value: 'todo', label: 'To Do' }]}
      />
    </form>,
  );
  const form = container.querySelector('form');
  if (!form) throw new Error('Expected form');
  const data = new FormData(form);
  expect(data.has('disabled')).toBe(false);
  expect(data.get('readonly')).toBe('todo');
  fireEvent.click(screen.getByRole('button', { name: 'Readonly' }));
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
});

test('disabled password cannot reveal its content', () => {
  render(<PasswordInput disabled label="Password" defaultValue="secret" />);
  const reveal = screen.getByRole('button', { name: 'Show password' });
  expect(reveal).toBeDisabled();
  fireEvent.click(reveal);
  expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password');
});

test('controlled file reset clears the filename and keeps the native input accessible', () => {
  function Upload() {
    const [files, setFiles] = useState<FileList | null>(null);
    return (
      <>
        <FileUpload
          label="Attachment"
          value={files}
          onChange={setFiles}
          error="File requires review"
        />
        <button onClick={() => setFiles(null)}>Reset</button>
      </>
    );
  }
  render(<Upload />);
  const input = screen.getByLabelText('Attachment');
  fireEvent.change(input, {
    target: { files: [new File(['audit'], 'audit.txt', { type: 'text/plain' })] },
  });
  expect(screen.getByText('audit.txt')).toBeVisible();
  expect(input).toHaveAccessibleDescription('File requires review');
  fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
  expect(screen.queryByText('audit.txt')).not.toBeInTheDocument();
});

test('OTP preserves interior slots and normalizes Persian and Arabic digits on paste', () => {
  function Code() {
    const [value, setValue] = useState('123456');
    return (
      <>
        <OtpInput value={value} onChange={setValue} />
        <output aria-label="Code value">{value}</output>
      </>
    );
  }
  render(<Code />);
  const third = screen.getByLabelText('Digit 3 of 6');
  fireEvent.keyDown(third, { key: 'Delete' });
  expect(screen.getByLabelText('Code value')).toHaveTextContent('12 456');
  expect(screen.getByLabelText('Digit 4 of 6')).toHaveValue('4');
  fireEvent.paste(screen.getByLabelText('Digit 1 of 6'), {
    clipboardData: { getData: () => '۰١۲٣۴٥' },
  });
  expect(screen.getByLabelText('Code value')).toHaveTextContent('012345');
  fireEvent.change(third, { target: { value: '۹' } });
  expect(third).toHaveValue('9');
});

test('tabs move focus and selection together and expose their panels without consuming vertical arrows', () => {
  function Example() {
    const [value, setValue] = useState('a');
    return (
      <Tabs
        aria-label="Views"
        value={value}
        onChange={setValue}
        items={[
          { id: 'a', label: 'A', panel: 'Alpha content' },
          { id: 'b', label: 'B', panel: 'Beta content' },
        ]}
      />
    );
  }
  render(<Example />);
  screen.getByRole('tab', { name: 'A' }).focus();
  fireEvent.keyDown(document.activeElement ?? document.body, { key: 'ArrowRight' });
  const selected = screen.getByRole('tab', { name: 'B' });
  expect(selected).toHaveFocus();
  expect(selected).toHaveAttribute('aria-selected', 'true');
  const panel = screen.getByRole('tabpanel');
  expect(panel).toHaveTextContent('Beta content');
  expect(panel.id).toBe(selected.getAttribute('aria-controls'));
  expect(fireEvent.keyDown(selected, { key: 'ArrowDown' })).toBe(true);
});
