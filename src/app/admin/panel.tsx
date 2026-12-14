"use client";

import { useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import Icon from "../components/icons";

export default function Panel({
  section,
  menu,
  children,
}: {
  section: string;
  menu: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  function toggleTheme() {
    const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("kenchana-theme", theme);
    } catch {
      // El tema sigue aplicado durante la visita.
    }
  }

  return (
    <>
      <main className="main">
        <header className="topbar">
          <div><p className="crumb-t">{section}</p><p className="crumb-s">Panel administrativo</p></div>
          <div className="top-actions">
            <button type="button" className="icon-btn" onClick={toggleTheme} aria-label="Cambiar tema">
              <Icon name="moon" className="theme-moon" /><Icon name="sun" className="theme-sun" />
            </button>
            <button type="button" className="icon-btn menu-toggle" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="admin-sidebar" aria-label={open ? "Cerrar menú" : "Abrir menú"}>
              <Icon name={open ? "close" : "menu"} />
            </button>
          </div>
        </header>
        <div className="content">{children}</div>
      </main>
      <button type="button" className="backdrop" hidden={!open} aria-label="Cerrar menú" onClick={() => setOpen(false)} />
      <aside id="admin-sidebar" className={`sidebar ${open ? "open" : ""}`}>
        <div className="side-top">
          <div className="brand">
            <Image src="/assets/logo.jpeg" alt="" width={44} height={44} />
            <div><b>Kenchana</b><small>ADMINISTRACIÓN</small></div>
          </div>
          <button type="button" className="icon-btn close-side" aria-label="Cerrar menú" onClick={() => setOpen(false)}><Icon name="close" /></button>
        </div>
        <nav className="side-nav" aria-label="Administración" onClick={(event) => {
          if (event.target instanceof Element && event.target.closest("a")) setOpen(false);
        }}>{menu}</nav>
        <Link href="/" className="to-store">← Ir a la tienda</Link>
      </aside>
    </>
  );
}

export function DeleteButton({ item, label = "Eliminar" }: { item: string; label?: string }) {
  return (
    <button type="submit" className="link danger" onClick={(event) => {
      if (!window.confirm(`¿${label} ${item}?`)) event.preventDefault();
    }}>{label}</button>
  );
}

export function ConfirmButton({ question, children, className }: { question: string; children: ReactNode; className?: string }) {
  return (
    <button type="submit" className={className} onClick={(event) => {
      if (!window.confirm(question)) event.preventDefault();
    }}>{children}</button>
  );
}
