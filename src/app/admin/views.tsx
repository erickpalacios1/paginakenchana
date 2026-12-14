import Link from "next/link";
import Image from "next/image";
import type { ReactNode } from "react";
import { CATEGORY_FILTERS, FANDOM_FILTERS } from "../data/kenchana";
import { customerKey, money, orderCustomerName, ORDER_STATUSES, PRODUCT_IMAGE_PATH, type CustomerReward, type Order, type ShopEvent, type ShopPresale, type ShopProduct } from "../lib/shop";
import { formatCalendarDate, parseCalendarDate } from "../lib/calendar";
import type { readSiteRatings } from "../lib/shop-db";
import Icon from "../components/icons";
import { save } from "./actions";
import CustomerPanel, { type CustomerSummary } from "./customer-panel";
import DateField from "./date-field";
import { ConfirmButton, DeleteButton } from "./panel";

function TableCell({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <td role="cell" className={className}>
      <span className="cell-label" aria-hidden="true">{label}</span>
      <div className="cell-value">{children}</div>
    </td>
  );
}

export function Dashboard({ products, orders, today, whatsapp }: { products: ShopProduct[]; orders: Order[]; today: number; whatsapp: string }) {
  const paid = orders.filter((order) => order.paidAt);
  const sales = paid.reduce((sum, order) => sum + order.total, 0);
  const low = products.filter((product) => product.stock < 10).sort((a, b) => a.stock - b.stock);
  const zone = "America/La_Paz";
  const dayKey = new Intl.DateTimeFormat("sv-SE", { timeZone: zone, dateStyle: "short" });
  const weekday = new Intl.DateTimeFormat("es-BO", { timeZone: zone, weekday: "short" });
  const daily = new Map<string, number>();
  for (const order of paid) {
    const day = dayKey.format(new Date(order.paidAt!));
    daily.set(day, (daily.get(day) ?? 0) + order.total);
  }
  const week = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(today - (6 - index) * 86_400_000);
    return { day: dayKey.format(day), label: weekday.format(day), total: daily.get(dayKey.format(day)) ?? 0 };
  });
  const max = Math.max(1, ...week.map(({ total }) => total));

  const pending = orders.filter((order) => order.status === "Pendiente de pago").length;

  return (
    <>
      {!whatsapp && (
        <p className="feedback warn" role="alert">
          Aún no configuraste el número de WhatsApp: los clientes no podrán enviarte pedidos ni reservas.{" "}
          <Link href="/admin?section=whatsapp">Configurarlo ahora →</Link>
        </p>
      )}
      {pending > 0 && (
        <p className="feedback" role="status">
          Tienes {pending} {pending === 1 ? "pedido pendiente" : "pedidos pendientes"} de pago.{" "}
          <Link href="/admin?section=pedidos">Revisar pedidos →</Link>
        </p>
      )}
      <div className="kpis">
        {([
          ["Ventas confirmadas", money(sales), `${paid.length} pedidos pagados`, "chart", "pedidos"],
          ["Pedidos", orders.length, `${pending} por cobrar`, "orders", "pedidos"],
          ["Ticket promedio", money(paid.length ? Math.round(sales / paid.length) : 0), "Por pedido pagado", "users", "clientes"],
          ["Stock bajo", low.length, "Menos de 10 unidades", "package", "productos"],
        ] as const).map(([label, value, hint, icon, section]) => (
          <Link className="card kpi kpi-link" key={label} href={`/admin?section=${section}`}>
            <div className="kpi-head"><span className="kpi-icon"><Icon name={icon} /></span><Icon name="arrow" /></div>
            <p className="lbl">{label}</p><p className="val">{value}</p><p className="hint">{hint}</p>
          </Link>
        ))}
      </div>
      <div className="grid2">
        <article className="card">
          <h3>Ventas semanales</h3><p className="sub">Pagos confirmados en los últimos siete días</p>
          <div className="chart" aria-hidden="true">{week.map(({ day, total }) => (
            <div key={day} style={{ height: `${(total / max) * 100}%` }} />
          ))}</div>
          <div className="days">{week.map(({ day, label, total }) => (
            <span key={day}><time dateTime={day}>{label}</time><br />{money(total)}</span>
          ))}</div>
        </article>
        <article className="card">
          <h3>Stock más bajo</h3><p className="sub">Productos a reponer</p>
          <div className="rank">
            {low.length === 0 && <p className="sub">Todos los productos tienen stock suficiente.</p>}
            {low.slice(0, 4).map((product) => (
              <div className="rank-i" key={product.id}><div><b>{product.name}</b><small>{product.stock} unidades</small></div><b>{product.price}</b></div>
            ))}
          </div>
        </article>
      </div>
      <article className="card recent">
        <h3>Pedidos recientes</h3>
        {orders.length === 0 ? <p className="sub">Aún no hay pedidos.</p> : (
          <div className="scroll"><table className="stack-table" role="table"><thead><tr><th scope="col">Pedido</th><th scope="col">Cliente</th><th scope="col">Total</th><th scope="col">Estado</th></tr></thead>
            <tbody role="rowgroup">{orders.slice(0, 4).map((order) => (
              <tr key={order.id} role="row">
                <TableCell label="Pedido">{order.id}</TableCell>
                <TableCell label="Cliente">{orderCustomerName(order)}</TableCell>
                <TableCell label="Total">{money(order.total)}</TableCell>
                <TableCell label="Estado">{order.status}</TableCell>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </article>
    </>
  );
}

function ImageUploadField({ label, hintId }: { label: string; hintId: string }) {
  return (
    <label className="catalog-image-field">
      {label}
      <input type="file" name="image" accept="image/jpeg,image/png,image/webp" aria-describedby={hintId} />
      <span id={hintId} className="sub">JPG, PNG o WebP, hasta 4 MB.</span>
    </label>
  );
}

export function Inventory({ products, query, edit }: { products: ShopProduct[]; query: string; edit: number }) {
  const editing = products.find((product) => product.id === edit);
  const shown = products.filter((product) => product.name.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <article className="card">
      <form className="form" key={editing?.id ?? "new"} action={save.bind(null, "productos", "product")}>
        {editing && <input type="hidden" name="id" value={editing.id} />}
        <label>Nombre<input className="field" name="name" defaultValue={editing?.name} maxLength={100} required /></label>
        <label>Categoría<select className="field" name="category" defaultValue={editing?.category}>{CATEGORY_FILTERS.slice(1).map((value) => <option key={value}>{value}</option>)}</select></label>
        <label>Fandom<select className="field" name="fandom" defaultValue={editing?.fandom}>{FANDOM_FILTERS.slice(1).map((value) => <option key={value}>{value}</option>)}</select></label>
        <label>Precio<input className="field" type="number" name="amount" min="0" max="999999999" defaultValue={editing?.amount} required /></label>
        <label>Stock<input className="field" type="number" name="stock" min="0" max="999999" defaultValue={editing?.stock} required /></label>
        <ImageUploadField label={editing ? "Reemplazar imagen" : "Imagen del producto"} hintId="product-image-hint" />
        <div className="form-actions">
          <button className="btn btn-p" type="submit">{editing ? "Guardar cambios" : "Agregar producto"}</button>
          {editing && <Link className="link" href="/admin?section=productos">Cancelar</Link>}
        </div>
      </form>
      <div className="tools">
        <div><h3>Inventario</h3><p className="sub">{shown.length} productos</p></div>
        <form className="inline">
          <input type="hidden" name="section" value="productos" />
          <input className="search" name="q" aria-label="Buscar producto" placeholder="Buscar producto…" defaultValue={query} />
          <button className="btn btn-o" type="submit">Buscar</button>
        </form>
      </div>
      <div className="scroll">
        <table className="stack-table" role="table">
          <thead><tr><th scope="col">Producto</th><th scope="col">Categoría</th><th scope="col">Precio</th><th scope="col">Stock</th><th scope="col">Estado</th><th scope="col">Acciones</th></tr></thead>
          <tbody role="rowgroup">{shown.map((product) => (
            <tr key={product.id} role="row">
              <TableCell label="Producto"><b>{product.name}</b></TableCell>
              <TableCell label="Categoría" className="muted">{product.category}</TableCell>
              <TableCell label="Precio"><b>{product.price}</b></TableCell>
              <TableCell label="Stock"><form className="stepper" action={save.bind(null, "productos", "stock")}>
                <input type="hidden" name="id" value={product.id} />
                <button name="delta" value="-1" aria-label={`Reducir stock de ${product.name}`} disabled={product.stock === 0}>−</button>
                {product.stock}
                <button name="delta" value="1" aria-label={`Aumentar stock de ${product.name}`}>+</button>
              </form></TableCell>
              <TableCell label="Estado"><span className={`status ${product.stock === 0 ? "s-draft" : product.stock < 10 ? "s-warn" : "s-ok"}`}>
                {product.stock === 0 ? "Agotado" : product.stock < 10 ? "Stock bajo" : "Activo"}
              </span></TableCell>
              <TableCell label="Acciones"><div className="inline">
                <Link className="link" href={`/admin?section=productos&edit=${product.id}`}>Editar</Link>
                <form action={save.bind(null, "productos", "delete-product")}>
                  <input type="hidden" name="id" value={product.id} /><DeleteButton item={product.name} />
                </form>
              </div></TableCell>
            </tr>
          ))}</tbody>
        </table>
        {shown.length === 0 && <p className="sub">Sin resultados.</p>}
      </div>
    </article>
  );
}

const dateTime = new Intl.DateTimeFormat("es-BO", {
  timeZone: "America/La_Paz",
  dateStyle: "medium",
  timeStyle: "short",
});

export function Orders({ orders }: { orders: Order[] }) {
  return (
    <div className="kanban">{ORDER_STATUSES.map((status, index) => {
      const matching = orders.filter((order) => order.status === status);
      const next = ORDER_STATUSES[index + 1];
      return (
        <section className="col" key={status}>
          <h2>{status}<span>{matching.length}</span></h2>
          {matching.length === 0 && <p className="order-empty">Sin pedidos.</p>}
          {matching.map((order) => (
            <article className="ord" key={order.id}>
              <span className="id" title={order.id}>#{order.id.slice(0, 11)}</span>
              <p><b>{orderCustomerName(order)}</b></p>
              <p className="muted ord-date">
                <time dateTime={order.createdAt}>{dateTime.format(new Date(order.createdAt))}</time>
              </p>
              <ul>{order.lines.map((line) => <li key={`${line.productId}-${line.gift ? "gift" : "paid"}`}>{line.quantity} × {line.name}{line.gift && " · Regalo"}</li>)}</ul>
              {order.reward && <p className="ord-reward">{order.reward.label}{order.reward.discount > 0 && ` · −${money(order.reward.discount)}`}</p>}
              <div className="row"><span className="muted">Total</span><b>{money(order.total)}</b></div>
              {next && (
                <form action={save.bind(null, "pedidos", "advance")}>
                  <input type="hidden" name="id" value={order.id} />
                  <input type="hidden" name="status" value={order.status} />
                  {next === "Pagado" ? (
                    <ConfirmButton question={`¿Confirmas que recibiste ${money(order.total)} por el pedido de ${orderCustomerName(order)}? Se descontará el stock.`}>
                      Mover a «{next}» →
                    </ConfirmButton>
                  ) : <button type="submit">Mover a «{next}» →</button>}
                </form>
              )}
              <form className="ord-delete" action={save.bind(null, "pedidos", "delete-order")}>
                <input type="hidden" name="id" value={order.id} />
                <input type="hidden" name="status" value={order.status} />
                <ConfirmButton className="link danger" question={`¿Eliminar el pedido de ${orderCustomerName(order)}?${order.paidAt ? " Se retirará del historial de ventas. El stock ya descontado seguirá igual." : ""}`}>
                  Eliminar
                </ConfirmButton>
              </form>
            </article>
          ))}
        </section>
      );
    })}</div>
  );
}

export function Presales({ presales, edit, today }: { presales: ShopPresale[]; edit: number; today: string }) {
  const editing = presales.find((presale) => presale.id === edit);
  const editingDate = editing && parseCalendarDate(editing.deadline);
  return (
    <>
      <section id="formulario-preventa" className="card presale-editor" aria-labelledby="presale-form-title">
        <h3 id="presale-form-title">{editing ? `Editar ${editing.name}` : "Nueva preventa"}</h3>
        <form className="form date-form" key={editing?.id ?? "new"} action={save.bind(null, "preventas", "presale")}>
          {editing && <input type="hidden" name="id" value={editing.id} />}
          <label>Nombre<input className="field" name="name" defaultValue={editing?.name} maxLength={100} required /></label>
          <label>Cupos totales<input className="field" type="number" name="slots" min={Math.max(1, editing?.taken ?? 0)} max={999999} defaultValue={editing?.slots} required /></label>
          <DateField
            label="Fecha de cierre"
            name="deadline"
            today={today}
            currentDate={editingDate}
            currentLabel={editingDate ? formatCalendarDate(editingDate) : editing?.deadline}
            required={!editing}
          />
          <ImageUploadField label={editing ? "Reemplazar imagen" : "Imagen de la preventa"} hintId="presale-image-hint" />
          <div className="form-actions">
            <button className="btn btn-p" type="submit">{editing ? "Guardar cambios" : "Agregar preventa"}</button>
            {editing && <Link className="link" href="/admin?section=preventas">Cancelar</Link>}
          </div>
        </form>
      </section>
      {presales.length === 0 && <p className="muted">Aún no hay preventas.</p>}
      <div className="cards">{presales.map((presale) => {
        const percent = Math.round(100 * presale.taken / presale.slots);
        const closesOn = parseCalendarDate(presale.deadline);
        return (
          <article className="card" key={presale.id}>
            <div className="presale-card-heading">
              <Image src={presale.image} alt="" width={56} height={56} unoptimized={presale.image.startsWith(PRODUCT_IMAGE_PATH)} />
              <div>
                <h3>{presale.name}</h3>
                <p className="sub">{closesOn ? <time dateTime={closesOn}>{formatCalendarDate(closesOn)}</time> : presale.deadline}</p>
                {closesOn && closesOn < today && <span className="status s-warn">Cerrada</span>}
              </div>
            </div>
            <div className="between"><b>{presale.taken} / {presale.slots} cupos</b><span className="muted">{percent}% reservado</span></div>
            <div className="bar" aria-hidden="true"><i style={{ width: `${percent}%` }} /></div>
            <form className="inline reserve" action={save.bind(null, "preventas", "slot")}>
              <input type="hidden" name="id" value={presale.id} />
              <button className="btn btn-o" name="delta" value="1" disabled={presale.taken >= presale.slots}>+ Reserva</button>
              <button className="btn btn-o" name="delta" value="-1" disabled={presale.taken === 0}>− Reserva</button>
            </form>
            <div className="inline reserve">
              <Link className="link" href={`/admin?section=preventas&edit=${presale.id}#formulario-preventa`}>Editar</Link>
              <form action={save.bind(null, "preventas", "delete-presale")}>
                <input type="hidden" name="id" value={presale.id} />
                <DeleteButton item={`la preventa «${presale.name}»${presale.taken ? " y su registro de reservas" : ""}`} />
              </form>
            </div>
          </article>
        );
      })}</div>
    </>
  );
}

export function Events({ events, edit, today }: { events: ShopEvent[]; edit: number; today: string }) {
  const editing = events.find((event) => event.id === edit);
  return (
    <article className="card" id="formulario-evento">
      <h3>{editing ? `Editar ${editing.title}` : "Nuevo evento"}</h3>
      <form className="form date-form" key={editing?.id ?? "new"} action={save.bind(null, "eventos", "event")}>
        {editing && <input type="hidden" name="id" value={editing.id} />}
        <label>Evento<input className="field" name="title" maxLength={100} defaultValue={editing?.title} required /></label>
        <label>Lugar<input className="field" name="place" maxLength={100} defaultValue={editing?.place} required /></label>
        <DateField
          label="Fecha del evento"
          name="date"
          today={today}
          currentDate={editing?.date}
          currentLabel={editing?.date ? formatCalendarDate(editing.date) : editing ? `${editing.day} ${editing.month}` : undefined}
          required={!editing}
        />
        <div className="form-actions">
          <button className="btn btn-p" type="submit">{editing ? "Guardar cambios" : "Crear borrador"}</button>
          {editing && <Link className="link" href="/admin?section=eventos">Cancelar</Link>}
        </div>
      </form>
      <h3>Próximos eventos</h3>
      {events.length === 0 && <p className="sub">Aún no hay eventos.</p>}
      {events.map((event) => (
        <div className="item" key={event.id}>
          <div className="datebox"><span><strong>{event.day}</strong>{event.month}</span></div>
          <div className="grow">
            <b>{event.title}</b>
            <small>{event.place}{event.date && <> · <time dateTime={event.date}>{formatCalendarDate(event.date)}</time></>}</small>
          </div>
          <Link className="link" href={`/admin?section=eventos&edit=${event.id}#formulario-evento`}>Editar</Link>
          <form action={save.bind(null, "eventos", "publish")}>
            <input type="hidden" name="id" value={event.id} />
            <input type="hidden" name="published" value={String(!event.published)} />
            <button className={`status ${event.published ? "s-ok" : "s-warn"}`} type="submit">
              {event.published ? "Quitar de la agenda" : "Publicar"}
            </button>
          </form>
          <form action={save.bind(null, "eventos", "delete-event")}>
            <input type="hidden" name="id" value={event.id} /><DeleteButton item={event.title} />
          </form>
        </div>
      ))}
    </article>
  );
}

export function Customers({ orders, rewards, products }: { orders: Order[]; rewards: CustomerReward[]; products: ShopProduct[] }) {
  const activeRewards = new Map(rewards.filter((reward) => !reward.redeemedAt).map((reward) => [reward.customerKey, reward]));
  const usedRewards = new Map<string, number>();
  for (const reward of rewards) {
    if (reward.redeemedAt) usedRewards.set(reward.customerKey, (usedRewards.get(reward.customerKey) ?? 0) + 1);
  }
  const customers = new Map<string, CustomerSummary>();
  for (const order of orders) {
    if (!order.customer) continue;
    const key = customerKey(order.customer);
    const customer = customers.get(key) ?? {
      name: order.customer, orderId: order.id, count: 0, paid: 0, spending: 0,
      reward: activeRewards.get(key), rewardsUsed: usedRewards.get(key) ?? 0,
    };
    customer.count += 1;
    if (order.paidAt) {
      customer.paid += 1;
      customer.spending += order.total;
    }
    customers.set(key, customer);
  }
  const ranked = [...customers.values()].sort((a, b) => b.paid - a.paid || b.spending - a.spending || b.count - a.count);
  const gifts = products.filter((product) => product.stock > 0).map(({ id, name, stock }) => ({ id, name, stock }));
  return <CustomerPanel customers={ranked} products={gifts} />;
}

export function WhatsApp({ number }: { number: string }) {
  return (
    <article className="card">
      <form className="form" action={save.bind(null, "whatsapp", "whatsapp")}>
        <label>Número con código de país<input className="field" type="tel" name="number" defaultValue={number ? `+${number}` : ""} placeholder="+591…" maxLength={28} required /></label>
        <button className="btn btn-p form-actions" type="submit">Guardar número</button>
      </form>
      <p className="sub">WhatsApp abre el mensaje listo para enviar. El cliente confirma el envío en el chat.</p>
    </article>
  );
}

export function Ratings({ stats }: { stats: Awaited<ReturnType<typeof readSiteRatings>> }) {
  const format = new Intl.NumberFormat("es-BO", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return (
    <>
    <article className="card ratings-report">
      <h3>Calificación de la página</h3>
      {stats.total === 0 ? (
        <p className="sub">Aún no hay calificaciones.</p>
      ) : (
        <>
          <p><b>{format.format(stats.average)} de 5</b> · {stats.total} {stats.total === 1 ? "calificación" : "calificaciones"}</p>
          <ul>
            {stats.distribution.map(({ stars, count }) => {
              const label = `${stars} ${stars === 1 ? "estrella" : "estrellas"}`;
              return (
                <li key={stars}>
                  <span>{label}</span>
                  <meter min={0} max={stats.total} value={count} aria-label={label} />
                  <b>{count}</b>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </article>
    {stats.recent.length > 0 && (
      <article className="card recent">
        <h3>Últimas valoraciones con nombre</h3>
        <div className="scroll">
          <table className="stack-table" role="table"><thead><tr><th scope="col">Nombre y apellido</th><th scope="col">Estrellas</th><th scope="col">Fecha</th></tr></thead>
            <tbody role="rowgroup">{stats.recent.map(({ id, name, stars, createdAt }) => (
              <tr key={id} role="row">
                <TableCell label="Nombre"><b>{name}</b></TableCell>
                <TableCell label="Estrellas"><span className="rating-score"><Icon name="star" /> {stars} de 5</span></TableCell>
                <TableCell label="Fecha"><time dateTime={createdAt}>{dateTime.format(new Date(createdAt))}</time></TableCell>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </article>
    )}
    </>
  );
}
