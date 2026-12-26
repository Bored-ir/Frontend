import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { createSidebarAccount } from './sidebar-account';
import { SidebarProfile } from './SidebarControls';

describe('createSidebarAccount', () => {
  test('renders the same glyphs the header account menu uses', () => {
    const profile = createSidebarAccount('fa', { name: 'آوا', onLogout: vi.fn() }, vi.fn());
    render(<SidebarProfile profile={profile} collapsed={false} />);

    fireEvent.click(screen.getByRole('button', { name: 'منوی پروفایل' }));
    const rows = [...screen.getByRole('menu', { name: 'منوی پروفایل' }).querySelectorAll('button')];
    expect(
      rows.map((row) => row.querySelector('.material-symbol')?.getAttribute('data-symbol')),
    ).toEqual(['person', 'logout']);
    expect(rows.map((row) => row.querySelector('span:not(.material-symbol)')?.textContent)).toEqual(
      ['مشاهدهٔ پروفایل', 'خروج'],
    );
  });
});
