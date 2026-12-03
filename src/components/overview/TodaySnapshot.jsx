import Card from '../ui/Card';

const items = [
  { key: 'working', label: 'Working', className: 'bg-working-bg text-working-text' },
  { key: 'weekly_off', label: 'Weekly off', className: 'bg-weekly_off-bg text-weekly_off-text' },
  { key: 'leave', label: 'Leave', className: 'bg-leave-bg text-leave-text' },
  { key: 'public_holiday', label: 'Holiday', className: 'bg-public_holiday-bg text-public_holiday-text' },
];

export default function TodaySnapshot({ date, entries = [] }) {
  const counts = entries.filter((entry) => entry.date === date).reduce((result, entry) => {
    result[entry.status] = (result[entry.status] || 0) + 1;
    return result;
  }, {});

  return (
    <Card title="Today's snapshot" action={<span className="text-xs font-semibold text-text-muted">{date}</span>}>
      <div className="grid grid-cols-2 gap-3 p-4">
        {items.map((item) => (
          <div key={item.key} className={`rounded-xl px-3 py-3 ${item.className}`}>
            <p className="text-xs font-semibold opacity-90">{item.label}</p>
            <p className="mt-1 text-2xl font-bold tabular-nums">{counts[item.key] || 0}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}
