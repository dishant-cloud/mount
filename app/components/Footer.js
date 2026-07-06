import Link from "next/link";

const quickLinks = [
  { href: "#home", label: "Home" },
  { href: "#about", label: "About" },
  { href: "#features", label: "Features" },
  { href: "#courses", label: "Courses" },
  { href: "#contact", label: "Contact" },
];

const programLinks = [
  { href: "#courses", label: "JEE Main + Advanced" },
  { href: "#courses", label: "NEET UG" },
  { href: "#courses", label: "Foundation Course" },
  { href: "#mentorship", label: "Personal Mentorship" },
];

export default function Footer() {
  return (
    <footer className="relative border-t border-white/5">
      <div className="absolute inset-0 bg-gradient-to-t from-surface/80 to-transparent pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6 py-16 relative">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand */}
          <div className="sm:col-span-2 lg:col-span-2">
            <Link href="#" className="flex items-center gap-2 mb-4">
              <span className="text-2xl font-bold text-brand-400">▲</span>
              <span className="text-xl font-display font-bold text-white">
                Mount <span className="gradient-text">JEE NEET</span>
              </span>
            </Link>
            <p className="text-gray-500 text-sm leading-relaxed max-w-sm">
              A new way of learning from Gauchar, Uttarakhand. Personalized
              mentorship for JEE & NEET aspirants. Reach the peak of your
              potential with Mount JEE NEET.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-display font-bold text-white text-sm mb-4">
              Quick Links
            </h4>
            <ul className="space-y-2.5">
              {quickLinks.map((link) => (
                <li key={link.href + link.label}>
                  <a
                    href={link.href}
                    className="text-gray-500 text-sm hover:text-brand-400 transition-colors duration-300"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Programs */}
          <div>
            <h4 className="font-display font-bold text-white text-sm mb-4">
              Programs
            </h4>
            <ul className="space-y-2.5">
              {programLinks.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className="text-gray-500 text-sm hover:text-brand-400 transition-colors duration-300"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 pt-6 border-t border-white/5 text-center">
          <p className="text-gray-600 text-sm">
            © 2026 Mount JEE NEET. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
