import { AboutSection } from "../components/AboutSection";
import { ExperienceSection } from "../components/ExperienceSection";
import { Hero } from "../components/Hero";
import { HowIWorkSection } from "../components/HowIWorkSection";
import { ProjectsSection } from "../components/ProjectsSection";
import { site } from "../content/site";
import { useDocumentTitle } from "../useDocumentTitle";

export function HomePage() {
  useDocumentTitle(site.homeTitle);

  return (
    <>
      <Hero />
      <ProjectsSection />
      <HowIWorkSection />
      <ExperienceSection />
      <AboutSection />
    </>
  );
}
