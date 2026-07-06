"use client";

import { useEffect, useRef } from "react";

const cards = [
  {
    icon: (
      <svg viewBox="0 0 48 48" fill="none" className="w-12 h-12">
        <circle cx="24" cy="24" r="20" stroke="url(#g1)" strokeWidth="2" />
        <path d="M16 24l6 6 10-12" stroke="url(#g1)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <defs><linearGradient id="g1" x1="4" y1="4" x2="44" y2="44"><stop stopColor="#6366f1" /><stop offset="1" stopColor="#a855f7" /></linearGradient></defs>
      </svg>
    ),
    title: "Expert Faculty",
    desc: "Learn from experienced educators who have guided hundreds of students to IITs and top medical colleges.",
  },
  {
    icon: (
      <svg viewBox="0 0 48 48" fill="none" className="w-12 h-12">
        <path d="M24 4l6 12 13 2-9.5 9 2.5 13L24 34l-12 6 2.5-13L5 18l13-2z" stroke="url(#g2)" strokeWidth="2" strokeLinejoin="round" />
        <defs><linearGradient id="g2" x1="5" y1="4" x2="43" y2="44"><stop stopColor="#fbbf24" /><stop offset="1" stopColor="#ef4444" /></linearGradient></defs>
      </svg>
    ),
    title: "Proven Results",
    desc: "Our methodical approach and dedicated mentorship have consistently produced top rankers year after year.",
  },
  {
    icon: (
      <svg viewBox="0 0 48 48" fill="none" className="w-12 h-12">
        <rect x="8" y="8" width="32" height="32" rx="8" stroke="url(#g3)" strokeWidth="2" />
        <path d="M18 24h12M24 18v12" stroke="url(#g3)" strokeWidth="3" strokeLinecap="round" />
        <defs><linearGradient id="g3" x1="8" y1="8" x2="40" y2="40"><stop stopColor="#06b6d4" /><stop offset="1" stopColor="#3b82f6" /></linearGradient></defs>
      </svg>
    ),
    title: "Flexible Learning",
    desc: "Study at your own pace with on-demand resources, recorded lectures, and round-the-clock doubt clearing.",
  },
];

export default function About() {
  const sectionRef = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add("visible");
        });
      },
      { threshold: 0.1 }
    );
    const els = sectionRef.current?.querySelectorAll(".reveal");
    els?.forEach((el) => observer.observe(el));
    return () => els?.forEach((el) => observer.unobserve(el));
  }, []);

  return (
    <section id="about" ref={sectionRef} className="relative py-24 sm:py-32">
      {/* Subtle background gradient */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-brand-900/5 to-transparent pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6 relative">
        {/* Section header */}
        <div className="reveal text-center max-w-3xl mx-auto mb-16">
          <span className="inline-block px-4 py-1.5 rounded-full glass text-xs font-semibold text-brand-300 uppercase tracking-widest mb-4">
            Why Mount JEE NEET
          </span>
          <h2 className="font-display text-4xl sm:text-5xl font-bold mb-5">
            Reach the <span className="gradient-text">Peak</span> of Your
            Potential
          </h2>
          <p className="text-gray-400 text-lg leading-relaxed">
            We don&apos;t just teach — we mentor, guide, and walk with you every
            step of the way to the summit of your dreams.
          </p>
        </div>

        {/* Cards */}
        <div className="grid md:grid-cols-3 gap-6">
          {cards.map((card, i) => (
            <div
              key={i}
              className="reveal group p-8 rounded-2xl glass hover:bg-white/[0.06] transition-all duration-500 hover:border-brand-500/20 hover:shadow-[0_0_40px_rgba(99,102,241,0.1)] hover:-translate-y-1"
              style={{ transitionDelay: `${(i + 1) * 100}ms` }}
            >
              <div className="mb-5 group-hover:scale-110 transition-transform duration-300">
                {card.icon}
              </div>
              <h3 className="font-display text-xl font-bold text-white mb-3">
                {card.title}
              </h3>
              <p className="text-gray-400 leading-relaxed">{card.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
