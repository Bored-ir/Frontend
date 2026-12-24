export type ContributionRow = {
  id: string;
  member: string;
  activity: string;
  amount: string;
  dateLabel: string;
};
export type ContributionTableProps = {
  caption: string;
  rows: readonly ContributionRow[];
  labels?: { member: string; activity: string; amount: string; date: string; empty: string };
};
const defaultLabels = {
  member: 'Member',
  activity: 'Contribution',
  amount: 'Amount',
  date: 'Date',
  empty: 'No contributions yet.',
};
export function ContributionTable({
  caption,
  rows,
  labels = defaultLabels,
}: ContributionTableProps) {
  return (
    <div
      role="region"
      aria-label={caption}
      tabIndex={0}
      className="w-full min-w-0 max-w-full overflow-x-auto rounded-control border border-border [contain:inline-size]"
    >
      <table className="w-full min-w-[32rem] text-sm text-text">
        <caption className="p-3 text-start font-semibold">{caption}</caption>
        <thead className="bg-surface-2 text-xs text-text-muted">
          <tr>
            {[labels.member, labels.activity, labels.amount, labels.date].map((label) => (
              <th key={label} scope="col" className="px-4 py-3 text-start font-medium">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length ? (
            rows.map((row) => (
              <tr key={row.id} className="border-t border-border">
                <th scope="row" className="px-4 py-3 text-start font-medium">
                  {row.member}
                </th>
                <td className="px-4 py-3">{row.activity}</td>
                <td className="px-4 py-3">{row.amount}</td>
                <td className="px-4 py-3">{row.dateLabel}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={4} className="px-4 py-6 text-text-muted">
                {labels.empty}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
