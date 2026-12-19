import { describe, expect, it } from 'vitest';
import { presentActivity, type TimelineEntry } from './activity-presentation';

const event: TimelineEntry = {
  id: 1,
  actor: 'Alireza Pooyan',
  action: 'card.updated',
  createdAt: '2026-11-25T10:30:00Z',
};

describe('activity actions', () => {
  it('resolves legacy numeric assignees without exposing identifiers and keeps stored names', () => {
    const entry = {
      ...event,
      action: 'card.updated.assignee',
      source: 'api' as const,
      oldValue: '[700, 888]',
      newValue: ['Ali', null],
      names: new Map([[700, 'Sara']]),
      description: "Updated assignees of card 'Release': removed 700.",
    };
    expect(presentActivity(entry, 'fa')).toMatchObject({
      detail: { before: ['Sara', 'عضو ناشناس'], after: ['Ali'] },
    });
    expect(JSON.stringify(presentActivity(entry, 'en'))).not.toContain('700');
  });
  it('localizes board settings, booleans and singular story point fields', () => {
    expect(
      presentActivity(
        { ...event, action: 'board.updated.is_public', oldValue: true, newValue: false },
        'fa',
      ),
    ).toMatchObject({ detail: { label: 'دسترسی', before: ['عمومی'], after: ['خصوصی'] } });
    expect(
      presentActivity({ ...event, action: 'card.updated.story_point', newValue: 3 }, 'en').detail,
    ).toMatchObject({ label: 'Story points · New value' });
  });
  it.each([
    ['card.created', 'created a task'],
    ['card_created', 'created a task'],
    ['card.deleted', 'deleted a task'],
    ['card.moved', 'moved a task'],
    ['card.updated', 'updated a task'],
    ['card.updated.description', 'edited a task description'],
    ['card.updated.assignee', 'changed task assignees'],
    ['card.updated.priority', 'updated a task'],
    ['card.updated.future_field', 'updated a task'],
    ['created', 'created an item'],
    ['deleted', 'deleted an item'],
    ['moved', 'moved an item'],
    ['updated', 'updated an item'],
  ])('renders %s as %s', (action, label) => {
    expect(presentActivity({ ...event, action }, 'en').action).toBe(label);
  });

  it.each([
    ['False', 'True', 'completed a task', 'Incomplete', 'Completed', 'success'],
    [true, false, 'reopened a task', 'Completed', 'Incomplete', 'neutral'],
  ])('distinguishes a change from %s to %s', (oldValue, newValue, action, before, after, tone) => {
    expect(
      presentActivity({ ...event, action: 'card.updated.is_completed', oldValue, newValue }, 'en'),
    ).toMatchObject({
      action,
      detail: { kind: 'transition', before: [before], after: [after], tone },
    });
  });

  it.each([
    [true, true],
    [undefined, false],
    ['unexpected', 'False'],
    ['True', 'maybe'],
  ])(
    'uses a general update when %s and %s do not establish a completion change',
    (oldValue, newValue) => {
      expect(
        presentActivity({ ...event, action: 'card.updated.is_completed', oldValue, newValue }, 'en')
          .action,
      ).toBe('updated a task');
    },
  );

  it('uses the supplied field on an unsuffixed update', () => {
    expect(presentActivity({ ...event, field: 'assignee' }, 'en').action).toBe(
      'changed task assignees',
    );
  });

  it('retains the useful description of an unrecognized activity', () => {
    const entry = {
      ...event,
      action: 'automation.completed',
      description: 'Ran the release check.',
    };
    expect(presentActivity(entry, 'en')).toEqual({
      actor: 'Alireza Pooyan',
      action: 'performed an activity',
      subject: { kind: 'description', text: 'Ran the release check.' },
      detail: undefined,
    });
    expect(presentActivity({ ...entry, actor: null }, 'fa')).toMatchObject({
      actor: 'کاربر ناشناس',
      action: 'فعالیتی انجام داد',
    });
  });
});

describe('activity fields and values', () => {
  it.each([
    ['is_completed', 'Completion', 'وضعیت تکمیل'],
    ['description', 'Description updated', 'توضیحات به‌روزرسانی شد'],
    ['board_list', 'Status', 'وضعیت'],
    ['assignee', 'Assignees', 'مسئولان'],
    ['priority', 'Priority', 'اولویت'],
    ['due_date', 'Due date', 'موعد انجام'],
    ['story_points', 'Story points', 'امتیاز وظیفه'],
    ['labels', 'Labels', 'برچسب‌ها'],
    ['title', 'Title', 'عنوان'],
    ['custom_review_flag', 'Custom review flag', 'Custom review flag'],
  ])('reads the %s field in both locales', (field, en, fa) => {
    const entry = { ...event, action: 'updated', field };
    expect(presentActivity(entry, 'en').detail).toEqual({ kind: 'note', text: en });
    expect(presentActivity(entry, 'fa').detail).toEqual({ kind: 'note', text: fa });
  });

  it.each([[null], [''], ['  '], [[]], ['[null, ""]']])('shows %j as Not set', (oldValue) => {
    expect(presentActivity({ ...event, oldValue, newValue: 'A value' }, 'en').detail).toMatchObject(
      {
        kind: 'transition',
        before: ['Not set'],
        after: ['A value'],
      },
    );
  });

  it('preserves a partial change without assuming a previous value', () => {
    expect(presentActivity({ ...event, field: 'priority', newValue: 'High' }, 'en').detail).toEqual(
      {
        kind: 'value',
        label: 'Priority · New value',
        value: ['High'],
      },
    );
  });

  it('preserves list order and names in native and serialized arrays', () => {
    const entry = {
      ...event,
      action: 'card.updated.assignee',
      oldValue: ['Sara', 'علی'],
      newValue: '["Jordan Lee", "آریا چن"]',
    };
    expect(presentActivity(entry, 'fa').detail).toMatchObject({
      before: ['Sara', 'علی'],
      after: ['Jordan Lee', 'آریا چن'],
    });
    expect(
      presentActivity({ ...entry, newValue: "['Jordan Lee', 'آریا چن']" }, 'en').detail,
    ).toMatchObject({
      after: ['Jordan Lee', 'آریا چن'],
    });
  });

  it('formats date-only values in the selected calendar and preserves invalid date text', () => {
    const entry = { ...event, field: 'due_date', oldValue: '2026-02-31', newValue: '2026-11-25' };
    expect(presentActivity(entry, 'en').detail).toMatchObject({
      before: ['2026-02-31'],
      after: ['Nov 25, 2026'],
    });
    const persianDate = new Intl.DateTimeFormat('fa-IR', {
      dateStyle: 'medium',
      timeZone: 'UTC',
    }).format(new Date('2026-11-25T00:00:00Z'));
    expect(presentActivity(entry, 'fa').detail).toMatchObject({ after: [persianDate] });
  });

  it('preserves meaningful title text and localizes actual booleans', () => {
    expect(
      presentActivity({ ...event, field: 'title', oldValue: '[Draft]', newValue: 'False' }, 'en')
        .detail,
    ).toMatchObject({
      before: ['[Draft]'],
      after: ['False'],
    });
    expect(
      presentActivity({ ...event, oldValue: false, newValue: true }, 'fa').detail,
    ).toMatchObject({
      before: ['تکمیل‌نشده'],
      after: ['تکمیل‌شده'],
    });
  });

  it.each([
    [{ name: 'Sara' }],
    ['{"name":"Sara"}'],
    ['["unfinished'],
    [[null, { nested: [] }]],
    [NaN],
    [new Date(NaN)],
  ])('renders unsupported data %j safely', (oldValue) => {
    expect(presentActivity({ ...event, oldValue, newValue: null }, 'en').detail).toMatchObject({
      before: ['Details unavailable'],
      after: ['Not set'],
    });
  });
});

describe('activity descriptions', () => {
  it('uses the English API message once and keeps Persian changes structured', () => {
    const description = "Updated assignees of card 'Login': added Ali; removed Sara.";
    const entry: TimelineEntry = {
      ...event,
      source: 'api',
      targetType: 'card',
      action: 'card.updated.assignee',
      oldValue: ['Sara'],
      newValue: ['Ali'],
      description,
    };
    expect(presentActivity(entry, 'en')).toEqual({
      actor: event.actor,
      action: description,
      subject: undefined,
      detail: undefined,
    });
    expect(presentActivity(entry, 'fa')).toMatchObject({
      action: 'مسئولان وظیفه‌ای را تغییر داد',
      detail: { before: ['Sara'], after: ['Ali'] },
      subject: undefined,
    });
    expect(presentActivity({ ...entry, description: '  ' }, 'en')).toMatchObject({
      action: 'changed task assignees',
      detail: { before: ['Sara'], after: ['Ali'] },
    });
  });
  it('extracts a task title with an apostrophe and shows the normalized transition once', () => {
    const entry = {
      ...event,
      action: 'card.updated.is_completed',
      field: 'is_completed',
      oldValue: 'False',
      newValue: 'True',
      description: "Changed is_completed of card 'Fix Sara's search' from 'False' to 'True'.",
    };
    expect(presentActivity(entry, 'en')).toMatchObject({
      action: 'completed a task',
      subject: { kind: 'title', text: "Fix Sara's search" },
      detail: { before: ['Incomplete'], after: ['Completed'] },
    });
  });

  it('uses structured values when both the move message and the change fields exist', () => {
    const entry = {
      ...event,
      action: 'card.moved',
      description: "Moved card 'انتشار API' from list 'In progress' to list 'In review'.",
      oldValue: 'در حال انجام',
      newValue: 'In review',
    };
    expect(presentActivity(entry, 'fa')).toMatchObject({
      action: 'وظیفه‌ای جابه‌جا کرد',
      subject: { kind: 'title', text: 'انتشار API' },
      detail: { before: ['در حال انجام'], after: ['In review'], tone: 'accent' },
    });
  });

  it('keeps values available only in an unambiguous move message', () => {
    const entry = {
      ...event,
      action: 'card.moved',
      description: "Moved card 'Release' from 'Open' to 'Review'.",
    };
    expect(presentActivity(entry, 'en')).toMatchObject({
      subject: { kind: 'title', text: 'Release' },
      detail: { before: ['Open'], after: ['Review'] },
    });
  });

  it('summarizes a description edit without duplicating its old and new body text', () => {
    const entry = {
      ...event,
      action: 'card.updated.description',
      oldValue: "Sara's draft\nnotes",
      newValue: 'Release coverage',
      description:
        "Changed description of card 'Release' from 'Sara's draft\nnotes' to 'Release coverage'.",
    };
    expect(presentActivity(entry, 'en')).toMatchObject({
      action: 'edited a task description',
      subject: { kind: 'title', text: 'Release' },
      detail: { kind: 'note', text: 'Description updated' },
    });
  });

  it.each(['Created', 'Deleted'])('extracts the title from %s card messages', (verb) => {
    const entry = {
      ...event,
      action: `card.${verb.toLowerCase()}`,
      description: `${verb} card "Audit API".`,
    };
    expect(presentActivity(entry, 'en').subject).toEqual({ kind: 'title', text: 'Audit API' });
  });

  it('keeps unfamiliar wording without guessing a title or repeating values', () => {
    const description = "The release check changed from 'Medium' to 'High' after review.";
    const entry = {
      ...event,
      action: 'card.updated.priority',
      description,
      oldValue: 'Medium',
      newValue: 'High',
    };
    expect(presentActivity(entry, 'en')).toMatchObject({
      subject: { kind: 'description', text: description },
      detail: undefined,
    });
  });

  it('shows a renamed task title only once when it is already in the transition', () => {
    const entry = {
      ...event,
      action: 'card.updated.title',
      description:
        "Changed title of card 'Launch checklist' from 'Checklist' to 'Launch checklist'.",
    };
    expect(presentActivity(entry, 'en')).toMatchObject({
      subject: undefined,
      detail: { label: 'Title', before: ['Checklist'], after: ['Launch checklist'] },
    });
  });

  it.each([undefined, '', '   ', 'Created a card.', 'card.created'])(
    'omits a missing or redundant description (%s)',
    (description) => {
      expect(presentActivity({ ...event, action: 'card.created', description }, 'en')).toEqual({
        actor: 'Alireza Pooyan',
        action: 'created a task',
        subject: undefined,
        detail: undefined,
      });
    },
  );
});
