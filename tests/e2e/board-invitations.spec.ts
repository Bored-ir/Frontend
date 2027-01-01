import { expect, test, type Locator, type Page, type Route } from '@playwright/test';
import { testMembers } from '../../src/features/boards/api/board-test-fixtures';
import type { Notification } from '../../src/features/notification/types/notification-types';
import { instant, secondBoard } from '../fixtures/catalog';
import { catalogNavigate, installCatalogMocks, loginToCatalog } from './catalog-mocks';

const phone = '09123456789';
const boardId = secondBoard.id;
const boardName = secondBoard.name;
const invitee = {
  member_id: 12,
  display_name: 'Casey Observer',
  avatar: null,
  avatar_color: '#7DD3FC',
  avatar_text_color: '#000000',
  bio: '',
  skills: '',
  role: 'observer',
  role_display: 'Observer',
  joined_at: instant,
};
const notification: Notification = {
  id: 54,
  notification_type: 'board_invitation',
  title: 'Board Invitation',
  message: 'A board invitation is waiting.',
  board_id: boardId,
  board_name: boardName,
  invitation_id: 89,
  actor_id: 1,
  actor_name: 'Alex Farrow',
  card_id: null,
  card_title: null,
  created_at: instant,
  read_at: null,
};
const detail = { detail: 'Updated' };

function expectAccount(route: Route, token: string) {
  expect(route.request().headers().authorization).toBe(`Bearer ${token}`);
}

async function expectFitsViewport(locator: Locator) {
  await expect(locator).toBeVisible();
  expect(
    await locator.evaluate((element) => {
      const { left, right } = element.getBoundingClientRect();
      return (
        left >= 0 &&
        right <= document.documentElement.clientWidth + 1 &&
        document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1
      );
    }),
  ).toBe(true);
}

async function setupInvitation(
  sender: Page,
  recipient: Page,
  outcome: 'accept' | 'reject' | 'expired',
) {
  const senderState = await installCatalogMocks(sender);
  const recipientState = await installCatalogMocks(recipient, invitee.member_id);
  recipientState.boards = recipientState.boards.filter(({ id }) => id !== boardId);
  const target = senderState.boards.find(({ id }) => id === boardId);
  if (!target) throw new Error('Missing invitation board fixture');

  let created = false;
  let joined = false;
  let read = false;
  const requests: string[] = [];
  const extraMembers = [
    { ...invitee, member_id: 31, display_name: 'Drew Member' },
    { ...invitee, member_id: 32, display_name: 'Emery Member' },
  ];
  const owner = {
    ...invitee,
    member_id: 1,
    display_name: 'Alex Farrow',
    role: 'admin',
    role_display: 'Admin',
  };
  const roster = [owner, ...testMembers, ...extraMembers];
  for (const [page, accountId, session] of [
    [sender, 1, senderState],
    [recipient, invitee.member_id, recipientState],
  ] as const) {
    await page.route(`**/api/boards/${boardId}/members/`, (route) => {
      expectAccount(route, session.access);
      expect(route.request().method()).toBe('GET');
      requests.push(`members:${accountId}`);
      // A duplicate owner entry must not inflate the visible count.
      return route.fulfill({
        json: joined ? [invitee, ...roster] : [...roster, owner],
      });
    });
  }
  await sender.route(`**/api/boards/${boardId}/invitations/`, (route) => {
    expectAccount(route, senderState.access);
    expect(route.request().method()).toBe('POST');
    expect(route.request().postDataJSON()).toEqual({ phone_number: phone });
    requests.push('invite');
    created = true;
    return route.fulfill({ status: 201, json: { invitation_id: 89, status: 'pending' } });
  });
  await recipient.route('**/api/boards/notifications/', (route) => {
    expectAccount(route, recipientState.access);
    requests.push('notifications');
    return route.fulfill({
      json: created ? [{ ...notification, read_at: read ? instant : null }] : [],
    });
  });
  const action = outcome === 'reject' ? 'reject' : 'accept';
  await recipient.route(`**/api/boards/invitations/89/${action}/`, (route) => {
    expectAccount(route, recipientState.access);
    expect(route.request().method()).toBe('POST');
    expect(route.request().postData()).toBeNull();
    expect(created).toBe(true);
    requests.push(action);
    if (outcome === 'expired') return route.fulfill({ status: 410, json: detail });
    if (outcome === 'accept') {
      joined = true;
      recipientState.boards.push(target);
    }
    return route.fulfill({ json: detail });
  });
  await recipient.route('**/api/boards/notifications/54/read/', (route) => {
    expectAccount(route, recipientState.access);
    expect(route.request().method()).toBe('POST');
    requests.push('read');
    read = true;
    return route.fulfill({ json: detail });
  });
  return { requests };
}

for (const outcome of ['accept', 'reject', 'expired'] as const) {
  test(`mocked board phone invitation can be sent and handled as ${outcome}`, async ({
    page,
    context,
    isMobile,
  }, testInfo) => {
    const recipient = await context.newPage();
    const { requests } = await setupInvitation(page, recipient, outcome);
    const theme = outcome === 'accept' ? '?theme=dark' : '';
    await loginToCatalog(page, `/boards/${boardId}${theme}`);
    const members = page.getByRole('group', { name: 'Board members' });
    await expect(members.getByText('UM', { exact: true })).toBeVisible();
    await expect(members.getByText('+2', { exact: true })).toBeVisible();
    expect(requests.filter((request) => request === 'members:1')).toHaveLength(1);

    const invite = page.getByRole('button', { name: 'Invite', exact: true });
    if (isMobile) {
      await expectFitsViewport(members);
      await expectFitsViewport(invite);
    }
    if (outcome === 'accept') {
      await testInfo.attach('board-members', {
        body: await page.locator('.sprint-board-heading').screenshot(),
        contentType: 'image/png',
      });
    }
    await invite.click();
    const dialog = page.getByRole('dialog', { name: 'Invite to board' });
    const input = dialog.getByRole('textbox', { name: 'Phone number' });
    const send = dialog.getByRole('button', { name: 'Send invitation' });
    if (isMobile) {
      await expectFitsViewport(input);
      await expectFitsViewport(send);
    }
    await input.fill(phone);
    if (outcome === 'accept') {
      await testInfo.attach('invite-dialog', {
        body: await page.screenshot(),
        contentType: 'image/png',
      });
    }
    await send.click();
    await expect(page.getByText('Invitation sent', { exact: true })).toBeVisible();
    await expect(dialog).toBeHidden();
    await expect(invite).toBeFocused();
    await expect(members.getByText('+2', { exact: true })).toBeVisible();
    expect(requests.filter((request) => request === 'invite')).toHaveLength(1);

    await loginToCatalog(recipient, '/notifications', phone);
    await recipient.getByRole('button', { name: 'Invitations', exact: true }).click();
    const row = recipient.getByRole('article').filter({ hasText: notification.title });
    await expect(row).toContainText(`Alex Farrow invited you to join ${boardName}.`);
    const accept = row.getByRole('button', { name: 'Accept invitation', exact: true });
    const reject = row.getByRole('button', { name: 'Reject invitation', exact: true });
    if (isMobile) {
      await expectFitsViewport(accept);
      await expectFitsViewport(reject);
    }
    if (outcome === 'accept') {
      await testInfo.attach('notification-actions', {
        body: await row.screenshot(),
        contentType: 'image/png',
      });
    }
    const initialNotificationReads = requests.filter((item) => item === 'notifications').length;
    await (outcome === 'reject' ? reject : accept).click();
    await expect(accept).toHaveCount(0);
    await expect(reject).toHaveCount(0);
    const result = {
      accept: { title: 'Invitation accepted', status: 'Accepted' },
      reject: { title: 'Invitation rejected', status: 'Rejected' },
      expired: { title: 'This invitation has expired.', status: 'Expired' },
    }[outcome];
    await expect(recipient.getByText(result.title, { exact: true })).toBeVisible();
    await expect(row.getByText(result.status, { exact: true })).toBeVisible();
    await expect
      .poll(() => requests.filter((item) => item === 'notifications').length)
      .toBeGreaterThan(initialNotificationReads);
    expect(requests.filter((item) => item === 'read')).toHaveLength(outcome === 'expired' ? 0 : 1);
    expect(requests.filter((item) => item === 'accept' || item === 'reject')).toHaveLength(1);

    if (outcome === 'accept') {
      await row.getByRole('button', { name: /Alex Farrow invited you/ }).click();
      await expect(recipient).toHaveURL(new RegExp(`/boards/${boardId}\\?sprint=3$`));
      const updated = recipient.getByRole('group', { name: 'Board members' });
      await expect(updated.getByText('CO', { exact: true })).toBeVisible();
      expect(requests.filter((item) => item === `members:${invitee.member_id}`)).toHaveLength(1);
      await expect(recipient.getByRole('button', { name: 'Invite', exact: true })).toHaveCount(0);
    } else {
      await catalogNavigate(recipient, 'My Boards');
      await expect(recipient).toHaveURL('/boards');
      await expect(recipient.getByRole('link', { name: new RegExp(boardName) })).toHaveCount(0);
    }
  });
}
