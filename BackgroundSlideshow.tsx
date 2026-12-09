import React, { useEffect, useState } from 'react';

const BACKGROUND_SLIDES = [
  {
    src: '/assets/aistudio/images__2__8be6fe7a.jpg',
    alt: 'Broiler chickens inside poultry house',
  },
  {
    src: '/assets/aistudio/images__3__c0251e5c.jpg',
    alt: 'Close-up of healthy broiler chick',
  },
  {
    src: '/assets/aistudio/large-poultry_broiler_chicken_young_31942cfa.webp',
    alt: 'Young broiler chicks in brooding pen',
  },
];

const SLIDE_INTERVAL_MS = 6000;

const BackgroundSlideshow: React.FC = () => {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % BACKGROUND_SLIDES.length);
    }, SLIDE_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, []);

  return (
    <div
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none"
      aria-hidden="true"
    >
      {BACKGROUND_SLIDES.map((slide, index) => {
        const isActive = index === activeIndex;
        return (
          <img
            key={slide.src}
            src={slide.src}
            alt={slide.alt}
            referrerPolicy="no-referrer"
            className={`absolute inset-0 w-full h-full object-cover object-center transition-all duration-[2000ms] ease-in-out ${
              isActive ? 'opacity-100 scale-105' : 'opacity-0 scale-100'
            }`}
          />
        );
      })}
      {/* Frosted dark glass atmospheric veil keeping the poultry slideshow visible with crisp contrast */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-950/70 via-black/55 to-red-950/60 backdrop-blur-[2px]" />
    </div>
  );
};

export default BackgroundSlideshow;
