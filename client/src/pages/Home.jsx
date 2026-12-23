import HeroSection from "../components/home/HeroSection";
import HowItWorksSection from "../components/home/HowItWorksSection";
import FeaturesSection from "../components/home/FeaturesSection";
import ProjectPreviewSection from "../components/home/ProjectPreviewSection";
import FeaturedShowcaseSection from "../components/home/FeaturedShowcaseSection";
import CtaSection from "../components/home/CtaSection";
import Footer from "../components/home/Footer";

function Home() {
  return (
    <div className="bg-velvet-bg text-velvet-ink">
      <main>
        <HeroSection />
        <HowItWorksSection />
        <FeaturesSection />
        <ProjectPreviewSection />
        <FeaturedShowcaseSection />
        <CtaSection />
      </main>
      <Footer />
    </div>
  );
}

export default Home;
