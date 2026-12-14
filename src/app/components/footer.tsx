import Image from "next/image";
import Link from "next/link";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container foot-in">
        <Link href="/" className="brand">
          <Image
            src="/assets/logo.jpeg"
            alt="Logo de Kenchana"
            width={48}
            height={48}
          />
          <span>Kenchana</span>
        </Link>
        <p className="muted">
          Coleccionables que hacen tus días un poquito más especiales.
        </p>
        <div className="foot-links">
          <a href="https://www.instagram.com/kenchana.store.bo/" target="_blank">Instagram</a>
          <a href="https://www.tiktok.com/@kenchana.bo" target="_blank">TikTok</a>
          <a href="#">Ayuda</a>
          <Link href="/admin">Administración</Link>
        </div>
      </div>
    </footer>
  );
}
