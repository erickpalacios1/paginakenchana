import Icon from "./icons";

export default function Community() {
  return (
    <section className="container section">
      <div className="center">
        <p className="eyebrow">Más que una tienda</p>
        <h2 className="title serif">Tu comunidad Kenchana</h2>
        <p className="muted mx">
          Colecciona, comparte y recibe recompensas por ser parte.
        </p>
      </div>

      <div className="com-grid">
        <article className="com green">
          <span className="com-ic">
            <Icon name="sparkles" />
          </span>
          <p className="eyebrow dk">Puntos Kenchana</p>
          <h3 className="serif">
            Cada compra te acerca a una recompensa.
          </h3>
          <div className="prog-box">
            <p className="between">
              <b>Tu próximo regalo</b>
              <b>320 / 500 pts</b>
            </p>
            <div className="bar">
              <i style={{ width: "64%", background: "#5f9a50" }} />
            </div>
            <small>180 puntos más para un set de stickers gratis.</small>
          </div>
        </article>

        <article className="com lilac">
          <span className="com-ic">
            <Icon name="users" />
          </span>
          <p className="eyebrow dk">Kenchana Trade Corner</p>
          <h3 className="serif">Encuentra esa photocard que te falta.</h3>
          <p className="small">
            Publica tus repetidas, descubre intercambios locales y conoce
            coleccionistas en nuestros Trade Days.
          </p>
          <button
            className="btn"
            type="button"
            style={{ background: "#624b8e", color: "#fff", marginTop: 24 }}
          >
            Explorar intercambios
          </button>
        </article>
      </div>
    </section>
  );
}
