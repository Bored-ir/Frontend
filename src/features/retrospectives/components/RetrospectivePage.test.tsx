import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { RetrospectivePage } from './RetrospectivePage';

afterEach(cleanup);

describe('Retrospective page workflows', () => {
  it('lets an Owner create a list with its initial thought from the empty state', () => {
    render(<RetrospectivePage theme="dark" role="owner" pageState="empty" language="en" />);

    fireEvent.click(screen.getByRole('button', { name: 'Add New List' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Column name' }), {
      target: { value: 'Team experiments' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'First comment' }), {
      target: { value: 'Try smaller review batches.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Publish' }));

    expect(screen.getByRole('region', { name: 'Team experiments' })).toBeInTheDocument();
    expect(screen.getByText('Try smaller review batches.')).toBeInTheDocument();
  });

  it('applies View access to a Developer after the Owner changes the access mode', () => {
    const view = render(
      <RetrospectivePage theme="dark" role="owner" pageState="normal" language="en" />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Developer access: Edit' }));
    fireEvent.click(screen.getByRole('button', { name: 'Developer access: Disable' }));
    expect(screen.getByRole('button', { name: 'Developer access: View' })).toBeInTheDocument();

    view.rerender(
      <RetrospectivePage theme="dark" role="developer" pageState="normal" language="en" />,
    );

    expect(
      screen.queryByRole('button', { name: 'Developer access: View' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add your comment' })).not.toBeInTheDocument();
  });

  it('does not offer list creation to a Developer in the empty state', () => {
    render(<RetrospectivePage theme="light" role="developer" pageState="empty" language="en" />);

    expect(screen.getByText('Nothing to see here')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add New List' })).not.toBeInTheDocument();
  });
});
