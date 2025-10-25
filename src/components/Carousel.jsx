import React, { useEffect, useRef, useState } from "react";

export default function Carousel({
  images = [],
  interval = 4000,
  continuous = false,
}) {
  const timerRef = useRef(null);
  const trackRef = useRef(null);
  const wrapperRef = useRef(null);
  const isAnimating = useRef(false);
  const startX = useRef(0);
  const deltaX = useRef(0);
  const imageDimsRef = useRef({}); // { [idx]: { w, h } }
  const [desiredWidth, setDesiredWidth] = useState(null);

  // If continuous mode is requested we'll render a duplicated slide set and
  // animate the track with a CSS keyframes animation for a truly seamless loop.
  const isContinuous = continuous && images && images.length > 1;

  // slides used for the non-continuous (clone) mode
  const slides =
    images && images.length > 1
      ? [images[images.length - 1], ...images, images[0]]
      : images;
  const [slideIndex, setSlideIndex] = useState(
    images && images.length > 1 ? 1 : 0
  );

  const total = isContinuous ? images.length * 2 : slides.length;

  const displayIndex = isContinuous
    ? 0 // in continuous mode we don't use the displayIndex for animation control
    : (slideIndex - 1 + (images.length || 1)) % (images.length || 1);

  const next = () => {
    if (isAnimating.current) return;
    isAnimating.current = true;
    setSlideIndex((s) => s + 1);
  };
  const prev = () => {
    if (isAnimating.current) return;
    isAnimating.current = true;
    setSlideIndex((s) => s - 1);
  };
  const goToDisplay = (i) => {
    if (isAnimating.current) return;
    isAnimating.current = true;
    setSlideIndex(i + 1);
  };

  useEffect(() => {
    if (isContinuous) return; // continuous mode uses CSS animation
    if (!images || images.length <= 1) return;
    timerRef.current && clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      if (isAnimating.current) return;
      isAnimating.current = true;
      setSlideIndex((s) => s + 1);
    }, interval);
    return () => clearInterval(timerRef.current);
  }, [images.length, interval, isContinuous]);

  // Move track according to slideIndex and total slides (skip in continuous mode)
  useEffect(() => {
    if (isContinuous) return;
    const track = trackRef.current;
    if (!track) return;
    const offset = (slideIndex * 100) / total; // percent
    track.style.transform = `translateX(-${offset}%)`;
  }, [slideIndex, total, isContinuous]);

  // Handle transition end to jump from clones to real slides (no visual flicker)
  useEffect(() => {
    if (isContinuous) return;
    const track = trackRef.current;
    if (!track || !images || images.length <= 1) return;

    const onTransitionEnd = () => {
      // if moved to the last clone (which shows first image), jump to the real first
      if (slideIndex === total - 1) {
        // disable transition, jump to real first (index 1)
        track.style.transition = "none";
        setSlideIndex(1);
        // force a reflow so that when we re-enable transition it doesn't animate the jump
        // eslint-disable-next-line no-unused-expressions
        track.offsetHeight;
        track.style.transition = "transform 500ms ease";
        // allow further navigation
        isAnimating.current = false;
        return;
      }

      // if moved to the first clone (which shows last image), jump to the real last
      if (slideIndex === 0) {
        track.style.transition = "none";
        setSlideIndex(total - 2);
        // force reflow
        // eslint-disable-next-line no-unused-expressions
        track.offsetHeight;
        track.style.transition = "transform 500ms ease";
        isAnimating.current = false;
        return;
      }

      // normal transition finished — allow navigation again
      isAnimating.current = false;
    };

    track.addEventListener("transitionend", onTransitionEnd);
    return () => track.removeEventListener("transitionend", onTransitionEnd);
    // slideIndex intentionally read inside handler
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [images.length, total, slideIndex, isContinuous]);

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
    recalcWidth(displayIndex);
    const onResize = () => recalcWidth(displayIndex);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [displayIndex, images.length]);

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
      // For continuous mode we duplicate the images; map loaded index to real image index
      if (isContinuous) {
        const realIdx = i % images.length;
        imageDimsRef.current[realIdx] = {
          w: img.naturalWidth,
          h: img.naturalHeight,
        };
        if (realIdx === displayIndex) recalcWidth(realIdx);
      } else {
        const realIdx =
          images && images.length > 1
            ? (i - 1 + images.length) % images.length
            : i;
        imageDimsRef.current[realIdx] = {
          w: img.naturalWidth,
          h: img.naturalHeight,
        };
        if (realIdx === displayIndex) recalcWidth(realIdx);
      }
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
      onMouseEnter={() => {
        if (isContinuous) {
          const track = trackRef.current;
          if (track) track.style.animationPlayState = "paused";
        } else {
          clearInterval(timerRef.current);
        }
      }}
      onMouseLeave={() => {
        if (isContinuous) {
          const track = trackRef.current;
          if (track) track.style.animationPlayState = "running";
        } else {
          timerRef.current = setInterval(() => {
            if (isAnimating.current) return;
            isAnimating.current = true;
            setSlideIndex((s) => s + 1);
          }, interval);
        }
      }}
    >
      <div
        className="carousel-track"
        ref={trackRef}
        style={{
          // If we calculated a desired pixel width use a fixed pixel layout
          // to avoid percent/pixel rounding mismatches during fast transitions.
          ...(desiredWidth
            ? { width: `${total * desiredWidth}px` }
            : { width: `${total * 100}%` }),
          ...(isContinuous
            ? {
                animation: `continuousScroll ${Math.max(
                  8,
                  (images.length * interval) / 1000
                )}s linear infinite`,
              }
            : {}),
        }}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      >
        {(isContinuous ? [...images, ...images] : slides).map((img, i) => (
          <img
            key={i}
            src={img.src}
            alt={img.alt || `Slide ${i + 1}`}
            style={
              desiredWidth
                ? {
                    width: `${desiredWidth}px`,
                    // keep image from shrinking or growing
                    flex: "0 0 auto",
                  }
                : { width: `${100 / total}%` }
            }
            onLoad={(e) => onImgLoad(i, e)}
          />
        ))}
      </div>
      {images.length > 1 && (
        <>
          {!isContinuous && (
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
            </>
          )}
          <div className="carousel-dots">
            {!isContinuous &&
              images.map((_, i) => (
                <button
                  key={i}
                  className={`carousel-dot ${
                    displayIndex === i ? "active" : ""
                  }`}
                  aria-label={`Ir al slide ${i + 1}`}
                  onClick={() => goToDisplay(i)}
                />
              ))}
          </div>
        </>
      )}
    </div>
  );
}
