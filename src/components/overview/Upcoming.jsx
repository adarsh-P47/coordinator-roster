import { CalendarClock } from 'lucide-react';
import Card from '../ui/Card';

export default function Upcoming({ events = [] }) {
  return (
    <Card title="Upcoming" className="flex h-full flex-col justify-between">
      <div className="flex-1 space-y-1 p-3">
        {events.map((event) => (
          <div key={event.id} className="flex items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-hover">
            <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${event.type === 'Holiday' ? 'bg-public_holiday-bg text-public_holiday-text' : event.type === 'Leave' ? 'bg-leave-bg text-leave-text' : 'bg-comp_off-bg text-comp_off-text'}`}>
              <CalendarClock size={17} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{event.label}</p>
              <p className="truncate text-xs text-text-muted">{event.person || 'Shared holiday'} · {event.type}</p>
            </div>
            <time className="shrink-0 text-xs font-semibold text-text-muted">{event.date}</time>
          </div>
        ))}
        {events.length === 0 && <p className="p-4 text-center text-sm text-text-muted">No upcoming events.</p>}
      </div>
    </Card>
  );
}
