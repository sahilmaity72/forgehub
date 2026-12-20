import HeroSection from "../components/home/HeroSection";
import HowItWorksSection from "../components/home/HowItWorksSection";
import FeaturesSection from "../components/home/FeaturesSection";
import ProjectPreviewSection from "../components/home/ProjectPreviewSection";
import CtaSection from "../components/home/CtaSection";
import Footer from "../components/home/Footer";

function Home() {
  return (
    <div className="bg-[#0e0c15] text-[#f7f4fc]">
      <main>
        <HeroSection />
        <HowItWorksSection />
        <FeaturesSection />
        <ProjectPreviewSection />
        <CtaSection />
      </main>
      <Footer />
    </div>
  );
}

export default Home;
