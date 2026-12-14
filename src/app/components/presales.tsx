import Image from "next/image";
import { PRODUCT_IMAGE_PATH, whatsappLink, type ShopPresale } from "../lib/shop";
import Icon from "./icons";

export default function Presales({ presales, whatsapp }: { presales: ShopPresale[]; whatsapp: string }) {
  return (
    <section id="preventa" className="dark-sec">
      <div className="container">
        <div className="head">
          <div>
            <p className="eyebrow light">Drops internacionales</p>
            <h2 className="title serif">Preventas abiertas</h2>
          </div>
          <p className="soft-w">
            Reserva tu lugar en el próximo batch antes de que se complete el
            cupo.
          </p>
        </div>

        {presales.length === 0 && <p className="soft-w">Por el momento no hay preventas disponibles.</p>}
        <div className="pre-grid">
          {presales.map((presale) => {
            const progress = Math.round(presale.taken / presale.slots * 100);
            return (
            <article className="pre" key={presale.id}>
              <Image
                src={presale.image}
                alt=""
                width={600}
                height={375}
                unoptimized={presale.image.startsWith(PRODUCT_IMAGE_PATH)}
              />
              <div className="pre-body">
                <div className="pre-top">
                  <h3 className="serif">{presale.name}</h3>
                  <span className="tagp">PREVENTA</span>
                </div>
                <small>{presale.deadline}</small>
                <div className="between">
                  <b>{presale.taken} de {presale.slots} cupos</b>
                  <span style={{ opacity: 0.6 }}>{progress}%</span>
                </div>
                <div className="bar">
                  <i style={{ width: `${progress}%` }} />
                </div>
                {presale.taken >= presale.slots ? <p className="soft-w">Cupos agotados</p> : (
                  <a className="btn" href={whatsappLink(whatsapp, `Hola Kenchana, quiero consultar una reserva para ${presale.name}.`)} target="_blank" rel="noreferrer">
                    Reservar por WhatsApp <Icon name="whatsapp" />
                  </a>
                )}
              </div>
            </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
