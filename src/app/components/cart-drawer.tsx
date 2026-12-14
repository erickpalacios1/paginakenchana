"use client";

import Image from "next/image";
import { useActionState, useRef, useState } from "react";
import { prepareOrder } from "../lib/checkout";
import { money, PRODUCT_IMAGE_PATH, type ShopProduct } from "../lib/shop";
import Icon from "./icons";
import { useStore } from "./store-provider";

function Checkout({ cart, onSent }: { cart: ShopProduct[]; onSent: () => void }) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [rewardCode, setRewardCode] = useState("");
  const request = useRef("");
  const [state, submit, pending] = useActionState(
    async (_previous: Awaited<ReturnType<typeof prepareOrder>> | null, form: FormData) => {
      request.current ||= Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");
      try {
        return await prepareOrder(
          String(form.get("firstName") ?? ""),
          String(form.get("lastName") ?? ""),
          cart.map((product) => product.id),
          request.current,
          String(form.get("rewardCode") ?? ""),
        );
      } catch {
        return { error: "No pudimos guardar el pedido. Intenta nuevamente." };
      }
    },
    null,
  );

  if (state && "url" in state && state.url) {
    return (
      <div className="checkout">
        <p className="small"><b>Pedido guardado · {money(state.total)}</b></p>
        {state.reward && <p className="small reward-applied">{state.reward}</p>}
        <a
          className="btn btn-wa"
          href={state.url}
          target="_blank"
          rel="noreferrer"
          onClick={() => setTimeout(onSent, 0)}
        >
          <Icon name="whatsapp" /> Abrir WhatsApp
        </a>
        <p className="muted small" role="status">
          {state.hasNumber ? "Confirma el envío del mensaje en WhatsApp." : "Elige el contacto de Kenchana y confirma el envío en WhatsApp."}
        </p>
      </div>
    );
  }

  return (
    <form className="checkout" action={submit}>
      <div className="checkout-names">
        <label className="small">
          Nombre
          <input name="firstName" autoComplete="given-name" maxLength={80} value={firstName} onChange={(event) => setFirstName(event.target.value)} required />
        </label>
        <label className="small">
          Apellido
          <input name="lastName" autoComplete="family-name" maxLength={80} value={lastName} onChange={(event) => setLastName(event.target.value)} required />
        </label>
      </div>
      <details className="checkout-reward">
        <summary>¿Tienes un código de recompensa?</summary>
        <label className="small">
          Código de recompensa
          <input name="rewardCode" autoComplete="off" maxLength={32} value={rewardCode} onChange={(event) => setRewardCode(event.target.value)} />
        </label>
      </details>
      <button type="submit" className="btn btn-wa" disabled={pending}>
        <Icon name="whatsapp" /> {pending ? "Guardando pedido…" : "Preparar pedido por WhatsApp"}
      </button>
      {state?.error && <p className="small" role="alert">{state.error}</p>}
    </form>
  );
}

export default function CartDrawer() {
  const {
    cart,
    cartOpen,
    closeCart,
    addToCart,
    decreaseFromCart,
    removeFromCart,
    clearCart,
  } = useStore();

  // Agrupa unidades repetidas del mismo producto en una sola línea.
  const lines: { product: ShopProduct; quantity: number }[] = [];
  for (const product of cart) {
    const line = lines.find((entry) => entry.product.id === product.id);
    if (line) line.quantity += 1;
    else lines.push({ product, quantity: 1 });
  }
  const total = cart.reduce((sum, product) => sum + product.amount, 0);

  return (
    <>
      {cartOpen && <div className="overlay" onClick={closeCart} />}
      <aside className="cart" aria-label="Carrito" hidden={!cartOpen}>
        <div className="cart-head">
          <div>
            <p className="eyebrow">Tu selección</p>
            <h2 className="serif">Carrito</h2>
          </div>
          <button
            className="icon-btn"
            type="button"
            onClick={closeCart}
            aria-label="Cerrar carrito"
          >
            <Icon name="close" />
          </button>
        </div>

        <div className="cart-items">
          {cart.length === 0 ? (
            <div className="cart-empty">
              <Icon name="bag" />
              <b>Tu carrito está vacío</b>
              Agrega algo especial para comenzar.
            </div>
          ) : (
            lines.map(({ product, quantity }) => (
              <div className="cart-item" key={product.id}>
                <Image
                  src={product.image}
                  unoptimized={product.image.startsWith(PRODUCT_IMAGE_PATH)}
                  alt=""
                  width={64}
                  height={64}
                />
                <div className="cart-line-info">
                  <b>{product.name}</b>
                  <small>{product.fandom} · {product.price} c/u</small>
                  <span className="qty">
                    <button
                      type="button"
                      onClick={() => decreaseFromCart(product.id)}
                      aria-label={`Quitar una unidad de ${product.name}`}
                    >
                      −
                    </button>
                    <span aria-live="polite">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => addToCart(product, false)}
                      disabled={quantity >= product.stock || cart.length >= 40}
                      aria-label={`Agregar una unidad de ${product.name}`}
                    >
                      +
                    </button>
                  </span>
                </div>
                <b className="line-total">{money(product.amount * quantity)}</b>
                <button
                  type="button"
                  className="remove"
                  onClick={() => removeFromCart(product.id)}
                  aria-label={`Quitar ${product.name} del carrito`}
                >
                  <Icon name="close" />
                </button>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="cart-foot">
            <p className="muted small">
              <span>{cart.length}</span> {cart.length === 1 ? "producto" : "productos"} · <b>{money(total)}</b>
            </p>
            <Checkout
              key={cart.map((product) => product.id).join(",")}
              cart={cart}
              onSent={() => {
                clearCart();
                closeCart();
              }}
            />
            <p className="muted tiny center">
              Te ayudaremos a confirmar stock, entrega y pago por QR.
            </p>
          </div>
        )}
      </aside>
    </>
  );
}
