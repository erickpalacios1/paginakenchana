import Image from "next/image";

export default function About() {
  return (
    <section id="nosotros" className="dark-sec about">
      <Image src="/assets/logo.jpeg" alt="" width={80} height={80} />
      <p className="serif">
        Objetos pequeños, emociones gigantes y una comunidad que colecciona
        felicidad.
      </p>
      <p className="soft-w mx">
        Kenchana nació para acercarte piezas especiales, elegidas con cariño y
        un toque de color.
      </p>
    </section>
  );
}
