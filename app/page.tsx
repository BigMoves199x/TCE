
import Navbar from "./components/ui/layout/Navbar";
import Hero from "./components/ui/home/Hero";
import ObserverShowcase from "./components/ui/home/ObserverShowcase";
import ShopShowcase from "./components/ui/home/ShopShowcase";
import SipAndPaintCampaign from "./components/ui/home/SipAndPaintCampaign";
import ContactSection from "./components/ui/home/ContactSection";

export default function Home() {
  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-[#07111F] text-white">
        <Hero />
        <ObserverShowcase />
        <SipAndPaintCampaign />
        <ShopShowcase />
        <ContactSection />
      </main>
    </>
  );
}
