const items = [
  ['working', 'Working', 'bg-working-bg text-working-text'],
  ['weekly_off', 'Weekly off', 'bg-weekly_off-bg text-weekly_off-text'],
  ['public_holiday', 'Public holiday', 'bg-public_holiday-bg text-public_holiday-text'],
  ['leave', 'Leave', 'bg-leave-bg text-leave-text'],
  ['comp_off', 'Comp-off', 'bg-comp_off-bg text-comp_off-text'],
];

export default function Legend() {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map(([key, label, classes]) => (
        <span key={key} className={`rounded-md px-2.5 py-1 text-xs font-semibold ${classes}`}>{label}</span>
      ))}
    </div>
  );
}
