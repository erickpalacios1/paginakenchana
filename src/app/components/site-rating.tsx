"use client";

import { useActionState, useRef, useState } from "react";
import { submitSiteRating } from "../lib/site-rating";
import Icon from "./icons";

export default function SiteRating() {
  const [stars, setStars] = useState(0);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const request = useRef("");
  const [state, submit, pending] = useActionState(
    async (_previous: Awaited<ReturnType<typeof submitSiteRating>> | null, form: FormData) => {
      request.current ||= Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");
      try {
        return await submitSiteRating(request.current, form.get("stars"), form.get("firstName"), form.get("lastName"));
      } catch {
        return { error: "No pudimos guardar tu calificación. Inténtalo de nuevo." };
      }
    },
    null,
  );

  return (
    <section className="container section" aria-labelledby="site-rating-title">
      <div className="card site-rating">
        <h2 className="serif" id="site-rating-title">¿Qué te pareció nuestra página?</h2>
        <p role="status">{state?.saved && "¡Gracias por calificar nuestra página!"}</p>
        {!state?.saved && (
          <form action={submit}>
            <div className="rating-names">
              <label className="small">Nombre<input name="firstName" autoComplete="given-name" maxLength={80} value={firstName} onChange={(event) => setFirstName(event.target.value)} required /></label>
              <label className="small">Apellido<input name="lastName" autoComplete="family-name" maxLength={80} value={lastName} onChange={(event) => setLastName(event.target.value)} required /></label>
            </div>
            <fieldset disabled={pending}>
              <legend className="muted">Selecciona de 1 a 5 estrellas</legend>
              <div className="site-rating-stars">
                {[1, 2, 3, 4, 5].map((value) => (
                  <label key={value} className={value <= stars ? "selected" : ""}>
                    <input
                      type="radio"
                      name="stars"
                      value={value}
                      checked={stars === value}
                      onChange={() => setStars(value)}
                      aria-label={`${value} ${value === 1 ? "estrella" : "estrellas"}`}
                      required
                    />
                    <Icon name="star" />
                  </label>
                ))}
              </div>
            </fieldset>
            <button type="submit" className="btn btn-primary" disabled={pending}>
              {pending ? "Enviando…" : "Enviar calificación"}
            </button>
            {state?.error && <p role="alert">{state.error}</p>}
          </form>
        )}
      </div>
    </section>
  );
}
