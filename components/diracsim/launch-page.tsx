import { ArrowDown } from "lucide-react";
import { SunflowerSection } from "@/components/diracsim/material-launch";
import { ScrollScene } from "@/components/diracsim/scroll-scene";

export function LaunchPage() {
  return (
    <main id="content" className="mission-page">
      <ScrollScene image="/media/dirac-material-hero-light-v4.webp" labelledBy="mission-title">
        <div className="mission-content">
          <div className="mission-statement">
            <h1 id="mission-title">A world where<br />robots learn</h1>
            <p>We turn real-world data into places robots can learn.</p>
          </div>
          <a className="scene-scroll-link" href="#sunflower">
            <span>Explore Sunflower 0.1</span><ArrowDown size={19} aria-hidden="true" />
          </a>
        </div>
      </ScrollScene>
      <SunflowerSection />
    </main>
  );
}
