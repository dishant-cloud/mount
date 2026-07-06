"use client";

import { useEffect, useRef, useState } from "react";

const infoCards = [
  { emoji: "📍", title: "Visit Us", lines: ["Mount JEE NEET Coaching Centre", "Gauchar, Uttarakhand"] },
  { emoji: "📞", title: "Call Us", lines: ["+91 97609 88233"] },
  { emoji: "📧", title: "Email Us", lines: ["info@mountjeeneet.com", "admissions@mountjeeneet.com"] },
  { emoji: "⏰", title: "Office Hours", lines: ["Mon – Sat: 8 AM – 8 PM", "Sunday: 10 AM – 4 PM"] },
];

export default function Contact() {
  const sectionRef = useRef(null);
  const [submitted, setSubmitted] = useState(false);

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

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 4000);
  };

  return (
    <section id="contact" ref={sectionRef} className="relative py-24 sm:py-32">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-brand-900/5 to-transparent pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6 relative">
        <div className="reveal text-center max-w-3xl mx-auto mb-16">
          <span className="inline-block px-4 py-1.5 rounded-full glass text-xs font-semibold text-brand-300 uppercase tracking-widest mb-4">
            Get In Touch
          </span>
          <h2 className="font-display text-4xl sm:text-5xl font-bold mb-5">
            Ready to <span className="gradient-text">Begin?</span>
          </h2>
          <p className="text-gray-400 text-lg">
            Fill out the form below and we&apos;ll get back to you within 24 hours.
          </p>
        </div>

        <div className="grid lg:grid-cols-5 gap-8">
          {/* Form — 3 cols */}
          <form
            onSubmit={handleSubmit}
            className="reveal lg:col-span-3 glass-light rounded-2xl p-8 space-y-5 [transition-delay:100ms]"
          >
            {/* Student name */}
            <div>
              <label htmlFor="studentName" className="block text-sm font-medium text-gray-300 mb-1.5">
                Student Name
              </label>
              <input
                type="text"
                id="studentName"
                placeholder="Enter student's full name"
                required
                className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/30 transition-all text-sm"
              />
            </div>

            {/* Class + Target */}
            <div className="grid sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="studentClass" className="block text-sm font-medium text-gray-300 mb-1.5">
                  Class
                </label>
                <select
                  id="studentClass"
                  required
                  className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 text-white focus:outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/30 transition-all text-sm appearance-none cursor-pointer"
                >
                  <option value="" className="bg-surface">Select Class</option>
                  <option value="9" className="bg-surface">Class 9</option>
                  <option value="10" className="bg-surface">Class 10</option>
                  <option value="11" className="bg-surface">Class 11</option>
                  <option value="12" className="bg-surface">Class 12</option>
                  <option value="dropper" className="bg-surface">Dropper</option>
                </select>
              </div>
              <div>
                <label htmlFor="examTarget" className="block text-sm font-medium text-gray-300 mb-1.5">
                  Target Exam
                </label>
                <select
                  id="examTarget"
                  required
                  className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 text-white focus:outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/30 transition-all text-sm appearance-none cursor-pointer"
                >
                  <option value="" className="bg-surface">Select Exam</option>
                  <option value="jee" className="bg-surface">JEE (Main + Advanced)</option>
                  <option value="neet" className="bg-surface">NEET UG</option>
                  <option value="both" className="bg-surface">Both JEE & NEET</option>
                  <option value="foundation" className="bg-surface">Foundation</option>
                </select>
              </div>
            </div>

            {/* Phone */}
            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-gray-300 mb-1.5">
                Phone Number
              </label>
              <input
                type="tel"
                id="phone"
                placeholder="+91 XXXXX XXXXX"
                required
                className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/30 transition-all text-sm"
              />
            </div>

            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-300 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                id="email"
                placeholder="student@email.com"
                className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/30 transition-all text-sm"
              />
            </div>

            {/* Message */}
            <div>
              <label htmlFor="message" className="block text-sm font-medium text-gray-300 mb-1.5">
                Any Message (Optional)
              </label>
              <textarea
                id="message"
                rows={3}
                placeholder="Tell us about your goals..."
                className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/30 transition-all text-sm resize-none"
              />
            </div>

            <button
              type="submit"
              className="group w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-gradient-to-r from-brand-600 to-accent-600 text-white font-semibold text-sm hover:shadow-[0_0_30px_rgba(99,102,241,0.4)] transition-all duration-300 hover:scale-[1.02]"
            >
              {submitted ? (
                <>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5" /></svg>
                  Enquiry Sent!
                </>
              ) : (
                <>
                  Send Enquiry
                  <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
                </>
              )}
            </button>
          </form>

          {/* Info cards — 2 cols */}
          <div className="reveal lg:col-span-2 space-y-4 [transition-delay:200ms]">
            {infoCards.map((card, i) => (
              <div
                key={i}
                className="glass-light rounded-2xl p-5 flex items-start gap-4 hover:bg-white/[0.06] transition-all duration-300 group"
              >
                <div className="text-2xl group-hover:scale-110 transition-transform duration-300">
                  {card.emoji}
                </div>
                <div>
                  <h4 className="font-display font-bold text-white text-sm mb-1">
                    {card.title}
                  </h4>
                  {card.lines.map((line, j) => (
                    <p key={j} className="text-gray-400 text-sm">
                      {line}
                    </p>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
