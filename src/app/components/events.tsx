import type { ShopEvent } from "../lib/shop";
import Icon from "./icons";

export default function Events({ events }: { events: ShopEvent[] }) {
  const featured = events[0];

  return (
    <section id="eventos" className="section">
      <div className="container ev-grid">
        <div className="ev-main">
          <p className="eyebrow dk">¿Dónde encontrarnos?</p>
          <h2 className="serif">{featured ? featured.title : "Nos vemos pronto"}</h2>
          {featured && (
            <p className="where">
              <span className="pin"><Icon name="pin" /></span>
              {featured.day} {featured.month} · {featured.place}
            </p>
          )}
        </div>
        <div className="card ev-list">
          <p className="eyebrow">Agenda Kenchana</p>
          <h3 className="serif">Próximas fechas</h3>
          {events.length === 0 && <p className="muted">Aún no hay eventos publicados.</p>}
          {events.map((event) => (
            <div className="ev-item" key={event.id}>
              <span className="date">{event.day} {event.month}</span>
              <span><b>{event.title}</b><small className="muted">{event.place}</small></span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
