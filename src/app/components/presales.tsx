import Image from "next/image";
import { formatCalendarDate, parseCalendarDate } from "../lib/calendar";
import { PRODUCT_IMAGE_PATH, whatsappLink, type ShopPresale } from "../lib/shop";
import Icon from "./icons";

export default function Presales({ presales, whatsapp, today }: { presales: ShopPresale[]; whatsapp: string; today: string }) {
  return (
    <section id="preventa" className="dark-sec">
      <div className="container">
        <div className="head">
          <div>
            <p className="eyebrow light">Drops internacionales</p>
            <h2 className="title serif">Preventas</h2>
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
            const closesOn = parseCalendarDate(presale.deadline);
            const closed = Boolean(closesOn && closesOn < today);
            return (
            <article className="pre" key={presale.id}>
              <Image
                src={presale.image}
                alt=""
                width={600}
                height={375}
                sizes="(min-width: 1280px) 380px, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                unoptimized={presale.image.startsWith(PRODUCT_IMAGE_PATH)}
              />
              <div className="pre-body">
                <div className="pre-top">
                  <h3 className="serif">{presale.name}</h3>
                  <span className="tagp">{closed ? "CERRADA" : "PREVENTA"}</span>
                </div>
                <small>{closesOn ? <>Cierre: <time dateTime={closesOn}>{formatCalendarDate(closesOn)}</time></> : presale.deadline}</small>
                <div className="between">
                  <b>{presale.taken} de {presale.slots} cupos</b>
                  <span style={{ opacity: 0.6 }}>{progress}%</span>
                </div>
                <div className="bar">
                  <i style={{ width: `${progress}%` }} />
                </div>
                {closed || presale.taken >= presale.slots ? (
                  <p className="soft-w">{closed ? "El plazo de reserva terminó." : "Cupos agotados"}</p>
                ) : (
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
