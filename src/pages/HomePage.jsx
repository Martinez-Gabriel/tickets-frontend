import React from "react";
import Carousel from "../components/Carousel.jsx";
import ReservationForm from "../components/ReservationForm.jsx";

const images = [
  { src: "/images/carousel-01.jpg", alt: "C.A.J.U Danzas - foto 1" },
  { src: "/images/carousel-02.jpg", alt: "C.A.J.U Danzas - foto 2" },
  { src: "/images/carousel-03.jpg", alt: "C.A.J.U Danzas - foto 3" },
  { src: "/images/carousel-04.jpg", alt: "C.A.J.U Danzas - foto 4" },
  { src: "/images/carousel-05.jpg", alt: "C.A.J.U Danzas - foto 5" },
  { src: "/images/carousel-06.jpg", alt: "C.A.J.U Danzas - foto 6" },
  { src: "/images/carousel-07.jpg", alt: "C.A.J.U Danzas - foto 7" },
  { src: "/images/carousel-08.jpg", alt: "C.A.J.U Danzas - foto 8" },
  { src: "/images/carousel-09.jpg", alt: "C.A.J.U Danzas - foto 9" },
  { src: "/images/carousel-10.jpg", alt: "C.A.J.U Danzas - foto 10" },
  { src: "/images/carousel-11.jpg", alt: "C.A.J.U Danzas - foto 11" },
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
