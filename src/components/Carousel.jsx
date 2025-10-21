import React, { useEffect, useRef, useState } from "react";

export default function Carousel({ images = [], interval = 4000 }) {
  const [index, setIndex] = useState(0);
  const timerRef = useRef(null);
  const trackRef = useRef(null);
  const wrapperRef = useRef(null);
  const startX = useRef(0);
  const deltaX = useRef(0);
  const imageDimsRef = useRef({}); // { [idx]: { w, h } }
  const [desiredWidth, setDesiredWidth] = useState(null);

  const goTo = (i) => setIndex((i + images.length) % images.length);
  const next = () => goTo(index + 1);
  const prev = () => goTo(index - 1);

  useEffect(() => {
    if (images.length <= 1) return;
    timerRef.current && clearInterval(timerRef.current);
    timerRef.current = setInterval(
      () => setIndex((i) => (i + 1) % images.length),
      interval
    );
    return () => clearInterval(timerRef.current);
  }, [images.length, interval]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    // Desplazar basado en el ancho del contenedor (no del track completo)
    const offset = (index * 100) / images.length;
    track.style.transform = `translateX(-${offset}%)`;
  }, [index, images.length]);

  // Recalcular el ancho deseado para evitar espacios laterales
  const recalcWidth = (idx) => {
    const car = wrapperRef.current;
    if (!car) return;
    const parent = car.parentElement;
    const dims = imageDimsRef.current[idx];
    const height = car.clientHeight;
    if (!height || !parent) return;

    let targetWidth = parent.clientWidth;
    if (dims && dims.w && dims.h) {
      const ar = dims.w / dims.h;
      targetWidth = Math.min(parent.clientWidth, Math.round(height * ar));
    }

    // Límite mínimo para evitar que quede demasiado angosto
    const minWidth = Math.min(parent.clientWidth, 280);
    const width = Math.max(targetWidth, minWidth);
    setDesiredWidth(width);
  };

  useEffect(() => {
    recalcWidth(index);
    const onResize = () => recalcWidth(index);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, images.length]);

  const onTouchStart = (e) => {
    startX.current = e.touches[0].clientX;
    deltaX.current = 0;
  };
  const onTouchMove = (e) => {
    deltaX.current = e.touches[0].clientX - startX.current;
  };
  const onTouchEnd = () => {
    if (Math.abs(deltaX.current) > 50) {
      deltaX.current < 0 ? next() : prev();
    }
    startX.current = 0;
    deltaX.current = 0;
  };

  const onImgLoad = (i, e) => {
    const img = e?.target;
    if (img && img.naturalWidth && img.naturalHeight) {
      imageDimsRef.current[i] = { w: img.naturalWidth, h: img.naturalHeight };
      if (i === index) recalcWidth(i);
    }
  };

  return (
    <div
      className="carousel card"
      ref={wrapperRef}
      style={{
        width: desiredWidth ? `${desiredWidth}px` : undefined,
        margin: "0 auto",
      }}
      onMouseEnter={() => clearInterval(timerRef.current)}
      onMouseLeave={() => {
        timerRef.current = setInterval(
          () => setIndex((i) => (i + 1) % images.length),
          interval
        );
      }}
    >
      <div
        className="carousel-track"
        ref={trackRef}
        style={{ width: `${images.length * 100}%` }}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      >
        {images.map((img, i) => (
          <img
            key={i}
            src={img.src}
            alt={img.alt || `Slide ${i + 1}`}
            style={{ width: `${100 / images.length}%` }}
            onLoad={(e) => onImgLoad(i, e)}
          />
        ))}
      </div>
      {images.length > 1 && (
        <>
          <button
            aria-label="Anterior"
            className="carousel-btn prev"
            onClick={prev}
          >
            ‹
          </button>
          <button
            aria-label="Siguiente"
            className="carousel-btn next"
            onClick={next}
          >
            ›
          </button>
          <div className="carousel-dots">
            {images.map((_, i) => (
              <button
                key={i}
                className={`carousel-dot ${index === i ? "active" : ""}`}
                aria-label={`Ir al slide ${i + 1}`}
                onClick={() => goTo(i)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
