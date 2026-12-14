"use client";

import Image from "next/image";
import Link from "next/link";
import Icon from "./icons";
import { useStore } from "./store-provider";

const navLinks = [
  { href: "#novedades", label: "Novedades" },
  { href: "#productos", label: "Tienda" },
  { href: "#categorias", label: "Categorías" },
  { href: "#eventos", label: "Eventos" },
  { href: "#nosotros", label: "Nosotros" },
];

export default function Header() {
  const {
    cart,
    mobileNavOpen,
    openCart,
    toggleTheme,
    toggleMobileNav,
    closeMobileNav,
  } = useStore();

  return (
    <header className="header">
      <div className="container header-in">
        <Link href="/" className="brand" aria-label="Kenchana, inicio">
          <Image
            src="/assets/logo.jpeg"
            alt="Logo de Kenchana"
            width={48}
            height={48}
          />
          <span>Kenchana</span>
        </Link>

        <nav className="nav" aria-label="Navegación principal">
          {navLinks.map((link) => (
            <a key={link.href} href={link.href}>
              {link.label}
            </a>
          ))}
        </nav>

        <div className="actions">
          <button
            className="icon-btn theme-btn"
            type="button"
            onClick={toggleTheme}
            aria-label="Cambiar tema"
          >
            <span className="theme-moon">
              <Icon name="moon" />
            </span>
            <span className="theme-sun">
              <Icon name="sun" />
            </span>
          </button>
          <button className="icon-btn hide-sm" type="button" aria-label="Buscar">
            <Icon name="search" />
          </button>
          <button
            className="icon-btn hide-sm"
            type="button"
            aria-label="Favoritos"
          >
            <Icon name="heart" />
          </button>
          <button
            className="icon-btn relative"
            type="button"
            onClick={openCart}
            aria-label="Carrito"
          >
            <Icon name="bag" />
            {cart.length > 0 && <span className="badge">{cart.length}</span>}
          </button>
          <button
            className="icon-btn menu-btn"
            type="button"
            onClick={toggleMobileNav}
            aria-label={mobileNavOpen ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={mobileNavOpen}
            aria-controls="store-menu"
          >
            <Icon name={mobileNavOpen ? "close" : "menu"} />
          </button>
        </div>
      </div>

      <nav className="mobile-nav" id="store-menu" aria-label="Navegación principal" hidden={!mobileNavOpen}>
        {navLinks.map((link) => (
          <a key={link.href} href={link.href} onClick={closeMobileNav}>
            {link.label}
          </a>
        ))}
      </nav>
    </header>
  );
}
