"use client";

import { useEffect, useRef } from "react";

const Check = () => (
  <svg className="w-4 h-4 text-brand-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path d="M20 6L9 17l-5-5" />
  </svg>
);

const courses = [
  {
    tag: "JEE",
    tagColor: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    title: "JEE Main + Advanced",
    desc: "Comprehensive preparation for engineering aspirants targeting IITs, NITs, and other top institutions.",
    features: [
      "Physics, Chemistry & Mathematics",
      "Personal mentor assigned",
      "Weekly mock tests & analysis",
      "Previous year question practice",
    ],
    featured: false,
  },
  {
    tag: "JEE + NEET",
    tagColor: "bg-brand-500/10 text-brand-400 border-brand-500/20",
    title: "Foundation Course",
    desc: "For Class 9 & 10 students building a strong base for both JEE and NEET from the ground up.",
    features: [
      "All subjects covered",
      "Olympiad preparation included",
      "School board + competitive prep",
      "Parent-teacher meetings",
    ],
    featured: true,
    badge: "Most Popular",
  },
  {
    tag: "NEET",
    tagColor: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    title: "NEET UG",
    desc: "Focused preparation for medical aspirants to secure a seat in India's top medical colleges.",
    features: [
      "Physics, Chemistry & Biology",
      "NCERT-focused approach",
      "Daily practice problems",
      "NEET-specific test series",
    ],
    featured: false,
  },
];

export default function Courses() {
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
    <section id="courses" ref={sectionRef} className="relative py-24 sm:py-32">
      {/* Background accent */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-surface/50 to-transparent pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6 relative">
        <div className="reveal text-center max-w-3xl mx-auto mb-16">
          <span className="inline-block px-4 py-1.5 rounded-full glass text-xs font-semibold text-brand-300 uppercase tracking-widest mb-4">
            Our Programs
          </span>
          <h2 className="font-display text-4xl sm:text-5xl font-bold">
            Choose Your <span className="gradient-text">Path</span>
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-6 items-start">
          {courses.map((course, i) => (
            <div
              key={i}
              className={`reveal relative p-8 rounded-2xl transition-all duration-500 hover:-translate-y-2 ${
                course.featured
                  ? "bg-gradient-to-b from-brand-600/10 to-accent-600/5 border-2 border-brand-500/30 shadow-[0_0_60px_rgba(99,102,241,0.15)]"
                  : "glass hover:border-white/10"
              }`}
              style={{ transitionDelay: `${(i + 1) * 100}ms` }}
            >
              {/* Featured badge */}
              {course.badge && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-gradient-to-r from-brand-600 to-accent-600 text-xs font-bold text-white shadow-lg">
                  {course.badge}
                </div>
              )}

              {/* Tag */}
              <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold border ${course.tagColor} mb-5`}>
                {course.tag}
              </span>

              <h3 className="font-display text-2xl font-bold text-white mb-3">
                {course.title}
              </h3>
              <p className="text-gray-400 text-sm leading-relaxed mb-6">
                {course.desc}
              </p>

              <ul className="space-y-3 mb-8">
                {course.features.map((feat, j) => (
                  <li key={j} className="flex items-start gap-2 text-sm text-gray-300">
                    <Check />
                    {feat}
                  </li>
                ))}
              </ul>

              <a
                href="#contact"
                className={`block text-center py-3 rounded-xl font-semibold text-sm transition-all duration-300 ${
                  course.featured
                    ? "bg-gradient-to-r from-brand-600 to-accent-600 text-white hover:shadow-[0_0_30px_rgba(99,102,241,0.4)] hover:scale-[1.02]"
                    : "border border-white/10 text-white hover:bg-white/5 hover:border-white/20"
                }`}
              >
                Enquire Now
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
