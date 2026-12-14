"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import Icon from "../components/icons";
import { customerKey, money, REWARD_MIN_PAID_ORDERS, rewardLabel, type CustomerReward, type ShopProduct } from "../lib/shop";
import { save } from "./actions";
import { ConfirmButton } from "./panel";

export interface CustomerSummary {
  name: string;
  orderId: string;
  count: number;
  paid: number;
  spending: number;
  rewardsUsed: number;
  reward?: CustomerReward;
}

type GiftProduct = Pick<ShopProduct, "id" | "name" | "stock">;

function SaveReward() {
  const { pending } = useFormStatus();
  return <button type="submit" className="btn btn-p" disabled={pending}>{pending ? "Guardando…" : "Guardar recompensa"}</button>;
}

function RewardEditor({ orderId, products }: { orderId: string; products: GiftProduct[] }) {
  const [kind, setKind] = useState("discount");
  return (
    <details className="reward-details">
      <summary><Icon name="sparkles" /> Asignar recompensa</summary>
      <form className="reward-form" action={save.bind(null, "clientes", "grant-reward")}>
        <input type="hidden" name="id" value={orderId} />
        <label>Tipo<select className="field" name="kind" value={kind} onChange={(event) => setKind(event.target.value)}>
          <option value="discount">Descuento</option>
          <option value="gift" disabled={products.length === 0}>Producto de regalo</option>
        </select></label>
        {kind === "discount" ? (
          <label>Porcentaje<input className="field" type="number" name="percent" min="1" max="100" defaultValue="10" required /></label>
        ) : (
          <label>Producto<select className="field" name="productId" required defaultValue="">
            <option value="" disabled>Selecciona un producto</option>
            {products.map((product) => <option value={product.id} key={product.id}>{product.name} · {product.stock} en stock</option>)}
          </select></label>
        )}
        <SaveReward />
      </form>
    </details>
  );
}

function RewardCard({ reward }: { reward: CustomerReward }) {
  const [copyStatus, setCopyStatus] = useState("");
  async function copyCode() {
    try {
      await navigator.clipboard.writeText(reward.code);
      setCopyStatus("Código copiado.");
    } catch {
      setCopyStatus("Selecciona y copia el código.");
    }
  }

  return (
    <div className="customer-reward">
      <div className="customer-reward-head">
        <strong>{rewardLabel(reward)}</strong>
        <span className={`status ${reward.orderId ? "s-warn" : "s-ok"}`}>{reward.orderId ? "En pedido pendiente" : "Disponible"}</span>
      </div>
      {!reward.orderId && (
        <>
          <div className="inline"><code>{reward.code}</code><button type="button" className="btn btn-o" onClick={copyCode}>Copiar código</button></div>
          <p className="sub" role="status">{copyStatus || "Comparte este código con el cliente para su próximo pedido."}</p>
          <form action={save.bind(null, "clientes", "revoke-reward")}>
            <input type="hidden" name="code" value={reward.code} />
            <ConfirmButton className="link danger" question="¿Retirar esta recompensa? El código dejará de funcionar.">Retirar recompensa</ConfirmButton>
          </form>
        </>
      )}
    </div>
  );
}

const filters = [
  ["all", "Todos"],
  ["eligible", "Recurrentes"],
  ["reward", "Con recompensa"],
] as const;

export default function CustomerPanel({ customers, products }: { customers: CustomerSummary[]; products: GiftProduct[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof filters)[number][0]>("all");
  const matches = customers.filter((customer) =>
    customerKey(customer.name).includes(customerKey(query)) &&
    (filter !== "eligible" || customer.paid >= REWARD_MIN_PAID_ORDERS) &&
    (filter !== "reward" || customer.reward)
  );

  return (
    <section aria-label="Clientes con pedidos">
      <div className="card customer-toolbar">
        <label className="customer-search">
          <Icon name="search" />
          <input type="search" className="search" aria-label="Buscar cliente por nombre" placeholder="Buscar por nombre o apellido" value={query} onChange={(event) => setQuery(event.target.value)} />
        </label>
        <div className="inline" aria-label="Filtrar clientes">
          {filters.map(([value, label]) => (
            <button type="button" className="customer-filter" key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>
          ))}
        </div>
        <p className="sub" role="status">{matches.length} {matches.length === 1 ? "cliente" : "clientes"}</p>
      </div>
      {matches.length === 0 && <p className="card customer-empty">{customers.length ? "No hay clientes con estos filtros." : "Los clientes aparecerán aquí cuando hagan su primer pedido."}</p>}
      <div className="customer-grid">
        {matches.map(({ name, orderId, count, paid, spending, reward, rewardsUsed }) => (
          <article key={orderId} className="card customer-card">
            <div className="customer-head">
              <div className="avatar" aria-hidden="true">{name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]?.toUpperCase()).join("")}</div>
              <div><h3>{name}</h3><p className="sub">{count} {count === 1 ? "pedido" : "pedidos"} · {paid} {paid === 1 ? "pagado" : "pagados"}</p></div>
              {paid >= REWARD_MIN_PAID_ORDERS && <span className="status s-info">Recurrente</span>}
            </div>
            <p className="customer-spending"><span className="muted">Total pagado</span><b>{money(spending)}</b></p>
            {rewardsUsed > 0 && <p className="sub">{rewardsUsed} {rewardsUsed === 1 ? "recompensa canjeada" : "recompensas canjeadas"}</p>}
            {reward ? <RewardCard key={reward.code} reward={reward} /> : paid >= REWARD_MIN_PAID_ORDERS ? (
              <RewardEditor orderId={orderId} products={products} />
            ) : <p className="sub">Recompensas desde {REWARD_MIN_PAID_ORDERS} compras pagadas.</p>}
            <form className="customer-delete" action={save.bind(null, "clientes", "delete-customer")}>
              <input type="hidden" name="id" value={orderId} />
              <ConfirmButton className="link danger" question={`¿Eliminar a ${name}? Sus pedidos se conservarán sin su nombre y sus códigos dejarán de funcionar.`}>
                Eliminar cliente
              </ConfirmButton>
            </form>
          </article>
        ))}
      </div>
    </section>
  );
}
