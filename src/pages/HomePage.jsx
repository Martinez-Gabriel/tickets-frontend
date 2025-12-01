import React from "react";
import Carousel from "../components/Carousel.jsx";
import ReservationForm from "../components/ReservationForm.jsx";

const images = [
  { src: "/images/img-00.jpg", alt: "Ballet - Presentacion 0" },
  { src: "/images/img-01.jpg", alt: "Ballet - Presentacion 1" },
  { src: "/images/img-02.jpg", alt: "Ballet - Presentacion 2" },
  { src: "/images/img-03.jpg", alt: "Ballet - Presentacion 3" },
  { src: "/images/img-04.jpg", alt: "Ballet - Presentacion 4" },
  { src: "/images/img-05.jpg", alt: "Ballet - Presentacion 5" },
  { src: "/images/img-07.jpg", alt: "Ballet - Presentacion 7" },
  { src: "/images/img-09.jpg", alt: "Ballet - Presentacion 9" },
];

export default function HomePage() {
  return (
    <div className="page">
      <header className="hero">
        <div className="container">
          <h1 className="brand">
            <span className="brand-caju">C.A.J.U</span>
            <span className="brand-danzas">Danzas</span>
          </h1>
          <p className="subtitle">
            Reservá tus entradas para nuestra gala de fin de año.
          </p>
        </div>
      </header>

      <main className="container">
        <div className="home-grid">
          <section aria-label="Galería de fotos" className="section">
            <Carousel images={images} interval={4500} />
          </section>

          <section aria-label="Formulario de reserva" className="section">
            <ReservationForm />
          </section>
        </div>
      </main>

      <footer className="footer">
        <div className="container">
          <small>
            © {new Date().getFullYear()} MartWare Technologies - Todos los
            derechos reservados.
          </small>
        </div>
      </footer>
    </div>
  );
}
