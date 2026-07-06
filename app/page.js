import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import About from "./components/About";
import Features from "./components/Features";
import Courses from "./components/Courses";
import Mentorship from "./components/Mentorship";
import CTA from "./components/CTA";
import Contact from "./components/Contact";
import Footer from "./components/Footer";

export default function Home() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <About />
        <Features />
        <Courses />
        <Mentorship />
        <CTA />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
