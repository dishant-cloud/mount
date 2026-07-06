"use client";

import { useEffect, useRef } from "react";
import CountUp from "./CountUp";

export default function Hero() {
  const sectionRef = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
          }
        });
      },
      { threshold: 0.1 }
    );
    const els = sectionRef.current?.querySelectorAll(".reveal");
    els?.forEach((el) => observer.observe(el));
    return () => els?.forEach((el) => observer.unobserve(el));
  }, []);

  return (
    <section
      id="home"
      ref={sectionRef}
      className="relative min-h-screen flex items-center justify-center overflow-hidden"
    >
      {/* Background shapes */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Large gradient orbs */}
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] rounded-full bg-brand-600/15 blur-[120px] animate-pulse-glow" />
        <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] rounded-full bg-accent-500/10 blur-[100px] animate-pulse-glow [animation-delay:2s]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-brand-500/5 blur-[150px]" />

        {/* Floating particles */}
        {[...Array(6)].map((_, i) => (
          <div
            key={i}
            className="absolute rounded-full bg-brand-400/20 animate-float"
            style={{
              width: `${4 + i * 2}px`,
              height: `${4 + i * 2}px`,
              top: `${15 + i * 15}%`,
              left: `${10 + i * 15}%`,
              animationDelay: `${i * 0.8}s`,
              animationDuration: `${5 + i}s`,
            }}
          />
        ))}

        {/* Grid pattern */}
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)",
            backgroundSize: "60px 60px",
          }}
        />
      </div>

      {/* Content */}
      <div className="relative z-10 max-w-5xl mx-auto px-6 text-center pt-28 pb-20">
        {/* Badge */}
        <div className="reveal inline-flex items-center gap-2 px-4 py-2 rounded-full glass-light text-sm text-brand-300 mb-8">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500" />
          </span>
          Starting 6th July 2026 — Limited Seats
        </div>

        {/* Heading */}
        <h1 className="reveal font-display text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-black tracking-tight leading-[1.05] mb-6 [transition-delay:100ms]">
          A <span className="gradient-text">New Way</span>
          <br />
          of Learning
        </h1>

        {/* Subtitle */}
        <p className="reveal max-w-2xl mx-auto text-lg sm:text-xl text-gray-400 leading-relaxed mb-10 [transition-delay:200ms]">
          Conquer JEE & NEET with personalized mentorship that&apos;s available{" "}
          <strong className="text-white">anytime, anywhere</strong>. Your summit
          starts here.
        </p>

        {/* CTA buttons */}
        <div className="reveal flex flex-col sm:flex-row items-center justify-center gap-4 mb-16 [transition-delay:300ms]">
          <a
            href="#contact"
            className="group inline-flex items-center gap-2 px-8 py-4 rounded-full bg-gradient-to-r from-brand-600 to-accent-600 text-white font-semibold text-lg shadow-[0_0_40px_rgba(99,102,241,0.3)] hover:shadow-[0_0_60px_rgba(99,102,241,0.5)] transition-all duration-500 hover:scale-105"
          >
            Start Your Journey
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
          <a
            href="#about"
            className="inline-flex items-center gap-2 px-8 py-4 rounded-full border border-white/10 text-white font-semibold text-lg hover:bg-white/5 hover:border-white/20 transition-all duration-300"
          >
            Learn More
          </a>
        </div>

        {/* Stats */}
        <div className="reveal flex items-center justify-center gap-6 sm:gap-12 [transition-delay:400ms]">
          <div className="text-center">
            <div className="text-3xl sm:text-4xl font-display font-bold text-white">
              <CountUp target={24} /><span className="text-brand-400">/7</span>
            </div>
            <div className="text-xs sm:text-sm text-gray-500 mt-1">
              Mentorship
            </div>
          </div>
          <div className="w-px h-12 bg-white/10" />
          <div className="text-center">
            <div className="text-3xl sm:text-4xl font-display font-bold text-white">
              <CountUp target={100} /><span className="text-brand-400">%</span>
            </div>
            <div className="text-xs sm:text-sm text-gray-500 mt-1">
              Personalized
            </div>
          </div>
          <div className="w-px h-12 bg-white/10" />
          <div className="text-center">
            <div className="text-3xl sm:text-4xl font-display font-bold text-white">
              <CountUp target={1} /><span className="text-brand-400">:1</span>
            </div>
            <div className="text-xs sm:text-sm text-gray-500 mt-1">
              Attention
            </div>
          </div>
        </div>
      </div>

      {/* Scroll indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2">
        <div className="w-6 h-10 rounded-full border-2 border-white/20 flex justify-center pt-2">
          <div
            className="w-1 h-2 rounded-full bg-white/60"
            style={{ animation: "scroll-wheel 1.5s ease-in-out infinite" }}
          />
        </div>
      </div>
    </section>
  );
}
