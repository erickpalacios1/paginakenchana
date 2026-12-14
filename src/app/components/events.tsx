import type { ShopEvent } from "../lib/shop";
import { formatCalendarDate } from "../lib/calendar";
import Icon from "./icons";

export default function Events({ events, today }: { events: ShopEvent[]; today: string }) {
  const upcoming = events
    .filter((event) => event.published && (!event.date || event.date >= today))
    .sort((a, b) => (a.date ?? "9999-12-31").localeCompare(b.date ?? "9999-12-31"));
  const featured = upcoming[0];

  return (
    <section id="eventos" className="section">
      <div className="container ev-grid">
        <div className="ev-main">
          <p className="eyebrow dk">¿Dónde encontrarnos?</p>
          <h2 className="serif">{featured ? featured.title : "Nos vemos pronto"}</h2>
          {featured && (
            <p className="where">
              <span className="pin"><Icon name="pin" /></span>
              <span>{featured.date ? <time dateTime={featured.date}>{formatCalendarDate(featured.date)}</time> : `${featured.day} ${featured.month}`} · {featured.place}</span>
            </p>
          )}
        </div>
        <div className="card ev-list">
          <p className="eyebrow">Agenda Kenchana</p>
          <h3 className="serif">Próximas fechas</h3>
          {upcoming.length === 0 && <p className="muted">Aún no hay próximas fechas publicadas.</p>}
          {upcoming.map((event) => (
            <div className="ev-item" key={event.id}>
              <span className="date">{event.date ? <time dateTime={event.date}>{event.day} {event.month}</time> : `${event.day} ${event.month}`}</span>
              <span><b>{event.title}</b><small className="muted">{event.place}{event.date && ` · ${event.date.slice(0, 4)}`}</small></span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
