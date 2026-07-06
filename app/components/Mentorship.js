"use client";

import { useEffect, useRef } from "react";

const points = [
  {
    emoji: "🎯",
    title: "Goal-Oriented Guidance",
    desc: "Your mentor sets personalized milestones and ensures you hit every one of them.",
  },
  {
    emoji: "🕐",
    title: "Anytime Access",
    desc: "Stuck at midnight? No problem. Reach out to your mentor whenever you need help.",
  },
  {
    emoji: "📊",
    title: "Weekly Progress Reviews",
    desc: "Regular check-ins to adapt your plan and keep you on the fastest track to success.",
  },
];

export default function Mentorship() {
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
    <section id="mentorship" ref={sectionRef} className="relative py-24 sm:py-32">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          {/* Left — Content */}
          <div className="reveal">
            <span className="inline-block px-4 py-1.5 rounded-full glass text-xs font-semibold text-brand-300 uppercase tracking-widest mb-4">
              Personal Mentorship
            </span>
            <h2 className="font-display text-4xl sm:text-5xl font-bold mb-6">
              Your Mentor,{" "}
              <span className="gradient-text">Always Available</span>
            </h2>
            <p className="text-gray-400 text-lg leading-relaxed mb-10">
              At Mount JEE NEET, every student gets a personal mentor who knows
              their strengths, weaknesses, and goals. This isn&apos;t just
              tutoring — it&apos;s a partnership built on trust and commitment.
            </p>

            <div className="space-y-6">
              {points.map((p, i) => (
                <div key={i} className="flex gap-4 group">
                  <div className="shrink-0 w-12 h-12 rounded-xl glass-light flex items-center justify-center text-xl group-hover:scale-110 transition-transform duration-300">
                    {p.emoji}
                  </div>
                  <div>
                    <h4 className="font-display font-bold text-white mb-1">
                      {p.title}
                    </h4>
                    <p className="text-gray-400 text-sm leading-relaxed">
                      {p.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right — Chat mock */}
          <div className="reveal [transition-delay:200ms]">
            <div className="relative">
              {/* Glow behind the card */}
              <div className="absolute inset-0 bg-gradient-to-br from-brand-600/20 to-accent-500/10 rounded-3xl blur-3xl" />

              <div className="relative glass-light rounded-3xl p-6 sm:p-8">
                {/* Header */}
                <div className="flex items-center gap-3 mb-6 pb-5 border-b border-white/5">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center text-white font-bold text-sm">
                    M
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold text-white text-sm">
                      Your Personal Mentor
                    </h4>
                    <span className="text-xs text-gray-500">
                      Always just a message away
                    </span>
                  </div>
                  <span className="relative flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500" />
                  </span>
                </div>

                {/* Chat bubbles */}
                <div className="space-y-4">
                  <div className="flex justify-start">
                    <div className="max-w-[80%] px-4 py-3 rounded-2xl rounded-tl-md bg-surface-lighter text-sm text-gray-200">
                      Hi! How&apos;s your preparation going for the optics
                      chapter? 📖
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <div className="max-w-[80%] px-4 py-3 rounded-2xl rounded-tr-md bg-brand-600/30 text-sm text-gray-200">
                      I&apos;m stuck on wave optics problems 😅
                    </div>
                  </div>
                  <div className="flex justify-start">
                    <div className="max-w-[80%] px-4 py-3 rounded-2xl rounded-tl-md bg-surface-lighter text-sm text-gray-200">
                      No worries! Let&apos;s do a quick video call and solve
                      them together. Free now? 🎯
                    </div>
                  </div>
                </div>

                {/* Input */}
                <div className="mt-6 flex items-center gap-3 p-3 rounded-xl glass">
                  <span className="text-sm text-gray-500 flex-1">
                    Type your doubt...
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-r from-brand-600 to-accent-600 flex items-center justify-center text-white text-sm cursor-pointer hover:scale-110 transition-transform">
                    ➤
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
