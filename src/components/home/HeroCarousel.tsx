"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

const SLIDES = [
  { src: "/hero/hs/s1.jpg", alt: "Resort suite", pos: "center" },
  { src: "/hero/hs/s2.jpg", alt: "Wellness therapy", pos: "center" },
  { src: "/hero/hs/s3.jpg", alt: "Hot-stone therapy", pos: "center" },
  { src: "/hero/hs/s4.jpg", alt: "Clinic room", pos: "center" },
  { src: "/hero/hs/s5.jpg", alt: "Hospital building", pos: "center" },
  { src: "/hero/hs/s6b.jpg", alt: "Medical consultation", pos: "center top" },
  { src: "/hero/hs/s7.jpg", alt: "Modern hospital", pos: "center" },
  { src: "/hero/hs/s8b.jpg", alt: "Clinic reception", pos: "center" },
  { src: "/hero/hs/s9.jpg", alt: "Therapeutic massage", pos: "center" },
];

export function HeroCarousel({ fullBleed = false }: { fullBleed?: boolean }) {
  const [i, setI] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setI((p) => (p + 1) % SLIDES.length), 5000);
    return () => clearInterval(id);
  }, []);

  if (fullBleed) {
    return (
      <div className="hero3-bg">
        {SLIDES.map((s, idx) => (
          <Image
            key={s.src}
            src={s.src}
            alt={s.alt}
            fill
            sizes="100vw"
            priority={idx === 0}
            className={`hero3-slide ${idx === i ? "is-active" : ""}`}
            style={{ objectFit: "cover", objectPosition: s.pos }}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="hero3-arch">
      {SLIDES.map((s, idx) => (
        <Image
          key={s.src}
          src={s.src}
          alt={s.alt}
          fill
          sizes="100vw"
          priority={idx === 0}
          className={`hero3-slide ${idx === i ? "is-active" : ""}`}
          style={{ objectFit: "cover" }}
        />
      ))}
      {!fullBleed && (
        <div className="hero3-dotsnav" aria-hidden="true">
          {SLIDES.map((_, idx) => (
            <span key={idx} className={idx === i ? "on" : ""} />
          ))}
        </div>
      )}
    </div>
  );
}
