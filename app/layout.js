import { Inter, Outfit } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

export const metadata = {
  title: "Mount JEE NEET — A New Way of Learning",
  description:
    "Premium coaching with anytime personal mentorship. A revolutionary way to crack JEE & NEET. Starting 6th July 2026.",
  keywords:
    "JEE coaching, NEET coaching, personal mentorship, Mount JEE NEET, IIT JEE, NEET preparation",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${inter.variable} ${outfit.variable}`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
