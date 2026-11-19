import { useMemo, useState } from 'react';

import { glassPanelClass } from '../../../shared/ui/glass';
import { SelectField } from '../../../shared/ui/primitives/Input';
import { sprintDayDate } from '../lib/burndown-model';
import type { BurndownCopy } from '../lib/translations';
import type { BurndownMember, BurndownSprint, DailyEffortRecord } from '../types/burndown';

type Props = {
  copy: BurndownCopy;
  records: readonly DailyEffortRecord[];
  sprintRecords: readonly DailyEffortRecord[];
  sprint: BurndownSprint;
  members: readonly BurndownMember[];
  language: 'en' | 'fa';
};

export function BurndownContributionLog({
  copy,
  records,
  sprintRecords,
  sprint,
  members,
  language,
}: Props) {
  const [filters, setFilters] = useState({ sprintId: sprint.id, member: '', date: '' });
  const locale = language === 'fa' ? 'fa-IR' : 'en-US';
  const dateLocale = language === 'fa' ? 'fa-IR-u-ca-persian' : locale;
  const number = useMemo(
    () => new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }),
    [locale],
  );
  const dateFormat = useMemo(
    () => new Intl.DateTimeFormat(dateLocale, { month: 'short', day: '2-digit' }),
    [dateLocale],
  );
  const memberById = new Map(members.map((member) => [member.id, member]));
  const memberOptions = useMemo(
    () => [
      { value: '', label: copy.allMembers },
      ...Array.from(new Set(sprintRecords.map((record) => record.memberId)))
        .filter(Boolean)
        .map((memberId) => ({
          value: memberId,
          label: members.find((member) => member.id === memberId)?.name ?? memberId,
        })),
    ],
    [copy.allMembers, members, sprintRecords],
  );
  const dateOptions = useMemo(
    () => [
      { value: '', label: copy.allDates },
      ...Array.from({ length: sprint.durationDays }, (_, index) => {
        const day = index + 1;
        const date = sprintDayDate(sprint, day);
        return {
          value: date,
          label: `${copy.day} ${number.format(day)} · ${dateFormat.format(new Date(`${date}T12:00:00`))}`,
        };
      }),
    ],
    [copy.allDates, copy.day, dateFormat, number, sprint],
  );
  if (filters.sprintId !== sprint.id) {
    setFilters({
      sprintId: sprint.id,
      member: memberOptions.some((option) => option.value === filters.member) ? filters.member : '',
      date: dateOptions.some((option) => option.value === filters.date) ? filters.date : '',
    });
  }
  const selectedMember = memberOptions.some((option) => option.value === filters.member)
    ? filters.member
    : '';
  const selectedDate = dateOptions.some((option) => option.value === filters.date)
    ? filters.date
    : '';
  const filteredRecords = records.filter(
    (record) =>
      (!selectedMember || record.memberId === selectedMember) &&
      (!selectedDate || record.date === selectedDate),
  );

  function formatDate(date: string) {
    return dateFormat.format(new Date(`${date}T12:00:00`));
  }

  return (
    <section
      className={`${glassPanelClass} burndown-contribution-log min-w-0 rounded-card p-4 sm:p-5`}
    >
      <header className="burndown-contribution-log__header mb-3 flex min-w-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-text">{copy.contributionLog}</h2>
        <div className="burndown-contribution-log__filters grid w-full min-w-0 grid-cols-1 gap-2 sm:ms-auto sm:w-2/3 sm:grid-cols-2">
          <div className="min-w-0">
            <label className="sr-only" htmlFor="burndown-log-member-filter">
              {copy.filterMember}
            </label>
            <SelectField
              id="burndown-log-member-filter"
              options={memberOptions}
              value={selectedMember}
              onValueChange={(member) => setFilters((current) => ({ ...current, member }))}
              surface="glass"
              containerClassName="max-w-none"
              className="w-full text-xs"
            />
          </div>
          <div className="min-w-0">
            <label className="sr-only" htmlFor="burndown-log-date-filter">
              {copy.date}
            </label>
            <SelectField
              id="burndown-log-date-filter"
              options={dateOptions}
              value={selectedDate}
              onValueChange={(date) => setFilters((current) => ({ ...current, date }))}
              surface="glass"
              containerClassName="max-w-none"
              className="w-full text-xs"
            />
          </div>
        </div>
      </header>
      <div className="burndown-log-scroll-area">
        {filteredRecords.length === 0 ? (
          <p className="grid min-h-24 place-items-center text-sm text-text-muted">{copy.noLog}</p>
        ) : (
          <>
            <table className="burndown-log-table hidden w-full text-start text-xs sm:table">
              <thead>
                <tr>
                  <th scope="col">{copy.date}</th>
                  <th scope="col">{copy.member}</th>
                  <th scope="col">{copy.estimatedColumn}</th>
                  <th scope="col">{copy.actualColumn}</th>
                  <th scope="col">{copy.descriptionColumn}</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.map((record) => {
                  const member = memberById.get(record.memberId);
                  return (
                    <tr key={record.id}>
                      <td className="whitespace-nowrap">{formatDate(record.date)}</td>
                      <td>
                        {member ? (
                          <>
                            <span>{member.name}</span>
                            <span className="block text-[0.65rem] text-text-muted">
                              {member.title}
                            </span>
                          </>
                        ) : (
                          record.memberId
                        )}
                      </td>
                      <td>{number.format(record.estimatedPoints)}</td>
                      <td>{number.format(record.actualPoints)}</td>
                      <td className="max-w-64 wrap-anywhere">{record.description}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <ul className="space-y-2 sm:hidden">
              {filteredRecords.map((record) => {
                const member = memberById.get(record.memberId);
                return (
                  <li
                    key={record.id}
                    className="rounded-control border border-glass-border bg-surface/60 p-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-text">
                          {member?.name ?? record.memberId}
                        </p>
                        {member ? (
                          <p className="text-[0.65rem] text-text-muted">{member.title}</p>
                        ) : null}
                      </div>
                      <time
                        className="shrink-0 text-[0.65rem] text-text-muted"
                        dateTime={record.date}
                      >
                        {formatDate(record.date)}
                      </time>
                    </div>
                    <p className="mt-1 text-[0.65rem] text-text-muted">
                      {copy.estimatedColumn}: {number.format(record.estimatedPoints)} ·{' '}
                      {copy.actualColumn}: {number.format(record.actualPoints)}
                    </p>
                    <p className="mt-1 text-xs text-text wrap-anywhere">{record.description}</p>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
