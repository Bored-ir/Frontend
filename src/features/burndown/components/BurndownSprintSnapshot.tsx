import type { Language } from '../../../shared/config/locale';
import { glassPanelClass } from '../../../shared/ui/glass';
import { StatCard } from '../../../shared/ui/primitives/StatCard';
import type { Burndown } from '../api/burndown-schemas';
import { burndownApiCopy, burndownCopy } from '../lib/translations';
import { SummaryIcon } from './BurndownIcons';

export function BurndownSprintSummary({
  summary,
  language,
}: {
  summary: Burndown['summary'];
  language: Language;
}) {
  const copy = burndownCopy[language];
  const number = new Intl.NumberFormat(language, { maximumFractionDigits: 2 });
  const percent = new Intl.NumberFormat(language, { style: 'percent', maximumFractionDigits: 1 });
  const formatPercent = (value: number) => percent.format(value / 100);
  const cards = [
    {
      type: 'total',
      label: copy.totalCommitted,
      points: summary.total_story_points,
      unit: copy.storyPoints,
      details: `${number.format(summary.total_cards)} ${copy.tasks}`,
    },
    {
      type: 'completed',
      label: copy.completedPoints,
      points: summary.completed_story_points,
      unit: `${copy.storyPoints} (${formatPercent(summary.completed_story_points_percentage)})`,
      details: `${number.format(summary.completed_cards)} / ${number.format(summary.total_cards)} ${copy.tasks} (${formatPercent(summary.completed_cards_percentage)})`,
    },
    {
      type: 'remaining',
      label: copy.remainingPoints,
      points: summary.remaining_story_points,
      unit: copy.storyPoints,
      details: `${number.format(summary.remaining_cards)} ${copy.tasks} ${copy.left}`,
    },
  ] as const;
  return (
    <section
      aria-label={copy.totalCommitted}
      className="burndown-summary-grid mb-3 grid min-w-0 grid-cols-1 gap-3 lg:mb-4"
    >
      {cards.map(({ type, label, points, unit, details }) => (
        <StatCard
          key={type}
          label={label}
          value={<span className="text-warning-foreground">{number.format(points)}</span>}
          unit={unit}
          supportingText={details}
          icon={<SummaryIcon kind={type} />}
          density="compact"
        />
      ))}
    </section>
  );
}

export function BurndownSprintCards({
  cards,
  language,
}: {
  cards: Burndown['cards'];
  language: Language;
}) {
  const copy = burndownCopy[language];
  const apiCopy = burndownApiCopy[language];
  const format = new Intl.NumberFormat(language, { maximumFractionDigits: 2 });
  return (
    <details className={`${glassPanelClass} mt-3 min-w-0 rounded-card p-4 text-sm`}>
      <summary className="min-h-10 cursor-pointer py-2 font-semibold">{apiCopy.cards}</summary>
      {cards.length === 0 ? (
        <p>{apiCopy.noCards}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-start text-xs">
            <thead>
              <tr>
                {[apiCopy.cardNumber, apiCopy.cardTitle, copy.storyPoints, apiCopy.cardStatus].map(
                  (label) => (
                    <th scope="col" key={label} className="border-b border-border p-2 text-start">
                      {label}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {cards.map((card) => (
                <tr key={card.id}>
                  <th scope="row" className="border-b border-border p-2 text-start">
                    {format.format(card.card_number)}
                  </th>
                  <td className="max-w-64 border-b border-border p-2 wrap-anywhere" dir="auto">
                    {card.title}
                  </td>
                  <td className="border-b border-border p-2">
                    {card.story_point === null ? '—' : format.format(card.story_point)}
                  </td>
                  <td className="border-b border-border p-2">
                    {card.is_completed ? copy.completed : apiCopy.incomplete}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </details>
  );
}
