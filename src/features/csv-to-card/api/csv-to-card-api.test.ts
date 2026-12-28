import { afterEach, expect, test, vi } from 'vitest';
import { clearSession, establishSession } from '../../../shared/api/session';
import { csvToCardApi } from './csv-to-card-api';

const fetchMock = vi.fn<typeof globalThis.fetch>();
afterEach(() => {
  vi.unstubAllGlobals();
  clearSession();
  fetchMock.mockReset();
});
function login() {
  establishSession('csv-test-token');
  vi.stubGlobal('fetch', fetchMock);
}
function json(body: unknown, status = 200) {
  fetchMock.mockResolvedValueOnce(Response.json(body, { status }));
}

test('template download uses the active language and authenticated request', async () => {
  login();
  fetchMock.mockResolvedValueOnce(
    new Response('Title,Description\n', {
      headers: {
        'content-type': 'text/csv; charset=utf-8',
        'content-disposition': "attachment; filename*=UTF-8''karboard-template.csv",
      },
    }),
  );
  const result = await csvToCardApi.template('en');
  expect(await result.blob.text()).toBe('Title,Description\n');
  expect(result.contentDisposition).toContain('karboard-template.csv');
  expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/boards/import/template/?lang=en');
  expect(new Headers(fetchMock.mock.calls[0]?.[1]?.headers).get('Authorization')).toBe(
    'Bearer csv-test-token',
  );

  fetchMock.mockResolvedValueOnce(new Response('عنوان,توضیحات\n'));
  await csvToCardApi.template('fa');
  expect(fetchMock.mock.calls[1]?.[0]).toBe('/api/boards/import/template/?lang=fa');
});

test('upload forwards the original file in the file field and leaves multipart headers to the browser', async () => {
  login();
  json({
    imported_count: 1,
    error_count: 1,
    skipped_count: 1,
    skipped: [
      {
        line: 5,
        title: 'Duplicate title',
        reason:
          'A staged card with the same title, description, and labels already exists on the board.',
      },
    ],
    errors: [{ line: 4, field: 'priority', message: 'Invalid priority.' }],
    imported_cards: [],
  });
  const file = new File(['original,csv\n'], 'cards.csv', { type: 'text/csv' });
  const result = await csvToCardApi.upload(7, file);
  const [url, init] = fetchMock.mock.calls[0] ?? [];
  expect(url).toBe('/api/boards/7/imported-cards/import/');
  expect(init?.method).toBe('POST');
  expect(new Headers(init?.headers).has('Content-Type')).toBe(false);
  expect(init?.body).toBeInstanceOf(FormData);
  expect((init?.body as FormData).get('file')).toMatchObject({ name: 'cards.csv' });
  expect((init?.body as FormData).get('file')).toBeInstanceOf(File);
  expect(((init?.body as FormData).get('file') as File).size).toBe(file.size);
  expect(result.errors).toEqual([{ line: 4, field: 'priority', message: 'Invalid priority.' }]);
  expect(result.skipped_count).toBe(1);
  expect(result.skipped[0]).toEqual({
    line: 5,
    title: 'Duplicate title',
    reason:
      'A staged card with the same title, description, and labels already exists on the board.',
  });
});

test('transfer sends only the selected staging IDs and preserves backend 403 errors', async () => {
  login();
  json({ transferred_count: 2, cards: [] });
  await csvToCardApi.transfer(7, [12, 13], 3);
  expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toEqual({
    imported_card_ids: [12, 13],
    board_list_id: 3,
  });

  json({ detail: 'Only board admins can import.' }, 403);
  await expect(csvToCardApi.list(7)).rejects.toMatchObject({
    status: 403,
    message: 'Only board admins can import.',
  });
});

test('staging GET preserves server order and PATCH/DELETE use ImportedCard endpoints', async () => {
  login();
  const first = {
    id: 13,
    board_id: 7,
    title: 'First',
    description: '',
    priority: 'medium',
    story_point: null,
    due_date: null,
    label_names: [],
    labels: [],
    checklist_items: [],
    assignees: [],
    position: 0,
    created_at: '2026-12-20T10:00:00Z',
    updated_at: '2026-12-20T10:00:00Z',
  };
  const second = { ...first, id: 12, title: 'Second', position: 1 };
  json([first, second]);
  const cards = await csvToCardApi.list(7);
  expect(cards.map(({ id }) => id)).toEqual([13, 12]);

  json({ ...first, title: 'Renamed' });
  await csvToCardApi.patch(13, { title: 'Renamed' });
  expect(fetchMock.mock.calls[1]?.[0]).toBe('/api/boards/imported-cards/13/');
  expect(JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body))).toEqual({ title: 'Renamed' });
  fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
  await csvToCardApi.remove(13);
  expect(fetchMock.mock.calls[2]?.[1]?.method).toBe('DELETE');
  expect(fetchMock.mock.calls[2]?.[0]).toBe('/api/boards/imported-cards/13/');
});
