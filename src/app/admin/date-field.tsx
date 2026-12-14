"use client";

import { useId, useState } from "react";
import { parseCalendarDate } from "../lib/calendar";

interface DateFieldProps {
  label: string;
  name: string;
  today: string;
  currentDate?: string;
  currentLabel?: string;
  required?: boolean;
}

function manualDate(date: string) {
  const [year, month, day] = date.split("-");
  return `${day}/${month}/${year}`;
}

export default function DateField({ label, name, today, currentDate, currentLabel, required }: DateFieldProps) {
  const id = useId();
  const [manual, setManual] = useState(false);
  const [text, setText] = useState(() => currentDate && currentDate >= today ? manualDate(currentDate) : "");

  return (
    <div className="date-field">
      <label htmlFor={id}>{label}</label>
      {manual ? (
        <input
          key="manual"
          className="field"
          id={id}
          name={name}
          type="text"
          inputMode="numeric"
          placeholder="DD/MM/AAAA"
          maxLength={10}
          value={text}
          required={required}
          aria-describedby={`${id}-hint`}
          onChange={(event) => {
            const input = event.currentTarget;
            const date = parseCalendarDate(input.value);
            const digits = input.value.replace(/\D/g, "").slice(0, 8);
            const next = date ? manualDate(date) : [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join("/");
            const parsed = parseCalendarDate(next);
            input.setCustomValidity(!next ? "" : !parsed ? "Escribe una fecha válida con día, mes y año." :
              parsed < today ? "Selecciona hoy o una fecha futura." : "");
            setText(next);
          }}
          pattern="[0-9]{2}/[0-9]{2}/[0-9]{4}"
        />
      ) : (
        <input
          key="calendar"
          className="field"
          id={id}
          name={name}
          type="date"
          min={today}
          max="9999-12-31"
          value={parseCalendarDate(text) ?? ""}
          required={required}
          aria-describedby={`${id}-hint`}
          onChange={(event) => setText(event.target.value ? manualDate(event.target.value) : "")}
        />
      )}
      <div className="date-field-tools">
        <button type="button" aria-controls={id} className="date-mode" onClick={() => setManual(!manual)}>
          {manual ? "Usar calendario" : "Escribir fecha"}
        </button>
        <p id={`${id}-hint`} className="sub">
          {manual ? "DD/MM/AAAA · desde hoy" : "Desde hoy"}
          {currentLabel && (!currentDate || currentDate < today) && <><br />Fecha actual: {currentLabel}. Vacío conserva esa fecha.</>}
        </p>
      </div>
    </div>
  );
}
