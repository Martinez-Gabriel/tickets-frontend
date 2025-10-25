import React from "react";
import Carousel from "../components/Carousel.jsx";
import ReservationForm from "../components/ReservationForm.jsx";

const images = [
  { src: "/images/img-1.jpeg", alt: "Ballet clásico - Presentación 1" },
  { src: "/images/img-2.jpeg", alt: "Ballet contemporáneo - Presentación 2" },
  { src: "/images/img-3.jpeg", alt: "Ensayo general - Presentación 3" },
  { src: "/images/img-4.jpeg", alt: "Ensayo general - Presentación 3" },
  { src: "/images/img-5.jpeg", alt: "Ensayo general - Presentación 3" },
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
