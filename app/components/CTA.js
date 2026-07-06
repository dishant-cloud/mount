"use client";

import { useEffect, useRef } from "react";

export default function CTA() {
  const sectionRef = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add("visible");
        });
      },
      { threshold: 0.2 }
    );
    const els = sectionRef.current?.querySelectorAll(".reveal");
    els?.forEach((el) => observer.observe(el));
    return () => els?.forEach((el) => observer.unobserve(el));
  }, []);

  return (
    <section ref={sectionRef} className="relative py-24 sm:py-32">
      <div className="max-w-5xl mx-auto px-6">
        <div className="reveal relative overflow-hidden rounded-3xl p-10 sm:p-16 text-center">
          {/* Background gradient */}
          <div className="absolute inset-0 bg-gradient-to-br from-brand-700/30 via-brand-600/20 to-accent-600/20" />
          <div className="absolute inset-0 glass" />
          
          {/* Decorative orbs */}
          <div className="absolute top-0 right-0 w-64 h-64 rounded-full bg-brand-500/10 blur-[80px]" />
          <div className="absolute bottom-0 left-0 w-48 h-48 rounded-full bg-accent-500/10 blur-[60px]" />

          <div className="relative z-10">
            <h2 className="font-display text-3xl sm:text-5xl font-bold mb-5">
              Your Journey to{" "}
              <span className="gradient-text-warm">IIT / AIIMS</span>
              <br />
              Starts Now
            </h2>
            <p className="text-gray-400 text-lg max-w-xl mx-auto mb-8">
              Join the first batch starting{" "}
              <strong className="text-white">6th July 2026</strong>. Limited
              seats available for personalized mentorship.
            </p>
            <a
              href="#contact"
              className="group inline-flex items-center gap-2 px-8 py-4 rounded-full bg-gradient-to-r from-brand-600 to-accent-600 text-white font-semibold text-lg shadow-[0_0_40px_rgba(99,102,241,0.3)] hover:shadow-[0_0_60px_rgba(99,102,241,0.5)] transition-all duration-500 hover:scale-105"
            >
              Reserve Your Seat
              <svg
                className="w-5 h-5 group-hover:translate-x-1 transition-transform"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                viewBox="0 0 24 24"
              >
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
