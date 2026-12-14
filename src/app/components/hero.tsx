import Image from "next/image";
import { heroImages } from "../data/kenchana";
import Icon from "./icons";

export default function Hero() {
  return (
    <section id="novedades" className="container hero">
      <div>
        <div className="tag">
          <span className="dot" />
          Nueva colección · Seoul Days
        </div>
        <h1 className="serif">
          Pequeñas cosas,<em> mucha alegría.</em>
        </h1>
        <p className="lead">
          Coleccionables adorables para llevar tus personajes favoritos siempre
          contigo.
        </p>
        <div className="row">
          <a href="#productos" className="btn btn-primary">
            Ver colección <Icon name="arrow" />
          </a>
          <a href="#categorias" className="link-u">
            Explorar categorías
          </a>
        </div>
        <p className="muted small proof">
          <strong>+2.4k</strong> coleccionistas felices
        </p>
      </div>

      <div className="hero-art">
        <div className="art-main">
          <Image
            src={heroImages.main}
            alt="Llavero con porta-photocard y colgantes sobre fondo rosa"
            width={960}
            height={1321}
            sizes="(min-width: 1280px) 450px, (min-width: 720px) 38vw, 62vw"
            priority
          />
        </div>
        <div className="art-small">
          <Image
            src={heroImages.small}
            alt="Accesorio rosa de ILLIT con cuentas y dijes"
            width={960}
            height={1011}
            sizes="(min-width: 1280px) 285px, (min-width: 720px) 24vw, 40vw"
          />
        </div>
        <div className="drop">
          <small>Drop limitado</small>
          <b>−20%</b>
        </div>
        <div className="fav">
          <span className="fav-ic">
            <Icon name="heart" />
          </span>
          <div>
            <small className="muted">Favorito de la semana</small>
            <b>Lucky Charm</b>
          </div>
        </div>
      </div>
    </section>
  );
}
