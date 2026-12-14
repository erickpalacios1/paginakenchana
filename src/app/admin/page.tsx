import type { Metadata } from "next";
import Link from "next/link";
import Icon, { type IconName } from "../components/icons";
import { isAdmin } from "../lib/admin-auth";
import { todayInLaPaz } from "../lib/calendar";
import { readShop, readSiteRatings } from "../lib/shop-db";
import { login, logout } from "./actions";
import Panel from "./panel";
import { Dashboard, Inventory, Orders, Presales, Events, Customers, WhatsApp, Ratings } from "./views";
import "./admin.css";

export const metadata: Metadata = { title: "Kenchana · Administración", robots: { index: false, follow: false } };

const sections = {
  resumen: ["Resumen", "chart", "Así se mueve tu tienda hoy."],
  productos: ["Productos", "package", "Agrega productos y controla el inventario de la tienda."],
  pedidos: ["Pedidos", "orders", "Confirma el pago después de recibirlo. El stock se descuenta al marcar el pedido como pagado."],
  preventas: ["Preventas", "sparkles", "Publica preventas y actualiza sus cupos a medida que confirmas reservas por WhatsApp."],
  eventos: ["Eventos", "calendar", "Los eventos publicados aparecen en la agenda de la tienda."],
  clientes: ["Clientes", "users", "Consulta las compras confirmadas y asigna recompensas a tus clientes recurrentes."],
  valoraciones: ["Valoraciones", "star", "Consulta cómo califican los visitantes la página."],
  whatsapp: ["WhatsApp", "whatsapp", "Configura el número que recibirá los pedidos y las consultas de preventa."],
} satisfies Record<string, [string, IconName, string]>;

async function readPanelData() {
  return { shop: await readShop(), today: Date.now() };
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  if (!(await isAdmin())) {
    return (
      <main className="kenchana-admin admin-login">
        <section className="card">
          <p className="eyebrow">Kenchana</p>
          <h1 className="serif">Panel administrativo</h1>
          {process.env.KENCHANA_ADMIN_PASSWORD ? (
            <form action={login}>
              <label htmlFor="admin-username">Usuario</label>
              <input id="admin-username" className="field" name="username" autoComplete="username" required />
              <label htmlFor="admin-password">Contraseña</label>
              <input id="admin-password" className="field" type="password" name="password" autoComplete="current-password" required />
              {params.error === "credenciales" && <p role="alert">Usuario o contraseña incorrectos.</p>}
              <button className="btn btn-p">Ingresar</button>
            </form>
          ) : <p>Configura <code>KENCHANA_ADMIN_PASSWORD</code> en el servidor para habilitar el acceso.</p>}
          <Link href="/">← Volver a la tienda</Link>
        </section>
      </main>
    );
  }

  const section = typeof params.section === "string" && Object.hasOwn(sections, params.section)
    ? params.section as keyof typeof sections
    : "resumen";
  const [label, , subtitle] = sections[section];
  const { shop, today } = await readPanelData();
  const calendarDay = todayInLaPaz(today);
  const views = {
    resumen: <Dashboard products={shop.products} orders={shop.orders} today={today} whatsapp={shop.whatsapp} />,
    productos: <Inventory products={shop.products} query={typeof params.q === "string" ? params.q : ""} edit={Number(params.edit)} />,
    pedidos: <Orders orders={shop.orders} />,
    preventas: <Presales presales={shop.presales} edit={Number(params.edit)} today={calendarDay} />,
    eventos: <Events events={shop.events} edit={Number(params.edit)} today={calendarDay} />,
    clientes: <Customers orders={shop.orders} rewards={shop.rewards} products={shop.products} />,
    valoraciones: section === "valoraciones" ? <Ratings stats={await readSiteRatings()} /> : null,
    whatsapp: <WhatsApp number={shop.whatsapp} />,
  };

  return (
    <div className="kenchana-admin">
      <Panel section={label} menu={
        <>
          {Object.entries(sections).map(([key, [name, icon]]) => (
            <Link key={key} href={`/admin?section=${key}`} className={`nav-btn ${section === key ? "active" : ""}`} aria-current={section === key ? "page" : undefined}>
              <Icon name={icon} />{name}
            </Link>
          ))}
          <form action={logout}><button className="nav-btn" type="submit">Cerrar sesión</button></form>
        </>
      }>
        <div className="page-head">
          <p className="eyebrow">Kenchana studio</p>
          <h1 className="serif">{section === "resumen" ? "Hola, Kenchana." : label}</h1>
          <p className="muted">{subtitle}</p>
        </div>
        {typeof params.message === "string" && <p className="feedback" role="status">{params.message}</p>}
        {views[section]}
      </Panel>
    </div>
  );
}
