"use client";

import { useEffect, useRef } from "react";

const features = [
  {
    num: "01",
    title: "Personal Mentorship — Anytime",
    desc: "Get dedicated one-on-one mentoring whenever you need it. No waiting, no queues — your mentor is just a call away.",
  },
  {
    num: "02",
    title: "Structured Study Plans",
    desc: "Custom study roadmaps tailored to your strengths and weaknesses, updated weekly based on your progress.",
  },
  {
    num: "03",
    title: "Regular Mock Tests",
    desc: "Full-length & topic-wise tests that simulate real exam conditions with detailed performance analytics.",
  },
  {
    num: "04",
    title: "Doubt Resolution 24/7",
    desc: "Never stay stuck. Get your doubts cleared instantly through chat, voice, or video at any hour of the day.",
  },
  {
    num: "05",
    title: "Concept-First Approach",
    desc: "We build deep understanding, not rote learning. Strong fundamentals lead to confident problem-solving.",
  },
  {
    num: "06",
    title: "Progress Tracking",
    desc: "Real-time dashboards for students and parents to track academic progress, test scores, and attendance.",
  },
];

export default function Features() {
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
    <section id="features" ref={sectionRef} className="relative py-24 sm:py-32">
      <div className="max-w-7xl mx-auto px-6">
        {/* Section header */}
        <div className="reveal text-center max-w-3xl mx-auto mb-16">
          <span className="inline-block px-4 py-1.5 rounded-full glass text-xs font-semibold text-brand-300 uppercase tracking-widest mb-4">
            What Sets Us Apart
          </span>
          <h2 className="font-display text-4xl sm:text-5xl font-bold">
            Built for <span className="gradient-text">Serious Aspirants</span>
          </h2>
        </div>

        {/* Feature grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f, i) => (
            <div
              key={i}
              className="reveal group relative p-8 rounded-2xl glass hover:bg-white/[0.06] transition-all duration-500 hover:-translate-y-1 hover:border-brand-500/20 hover:shadow-[0_0_40px_rgba(99,102,241,0.08)] overflow-hidden"
              style={{ transitionDelay: `${(i + 1) * 80}ms` }}
            >
              {/* Background number */}
              <span className="absolute -top-4 -right-2 text-[100px] font-display font-black text-white/[0.02] group-hover:text-brand-500/[0.06] transition-colors duration-500 select-none leading-none">
                {f.num}
              </span>

              <span className="inline-block text-sm font-mono font-bold text-brand-400 mb-4">
                {f.num}
              </span>
              <h3 className="font-display text-lg font-bold text-white mb-3">
                {f.title}
              </h3>
              <p className="text-gray-400 text-sm leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
