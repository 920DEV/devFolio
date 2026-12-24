import { Mail, Workflow } from "lucide-react";
import type { CSSProperties } from "react";
import { AchievementRing } from "./AchievementRing";
import { AvatarScene } from "./AvatarScene";
import { ChipList } from "./ChipList";
import { nodeIcons } from "./nodeIcons";
import { ResumeAssistant } from "./ResumeAssistant";
import { TopNav } from "./TopNav";
import type { OrbitNode, Profile } from "../types/portfolio";

type HeroSectionProps = {
  profile: Profile;
  nodes: OrbitNode[];
  selected: OrbitNode;
  selectedId: OrbitNode["id"];
  onSelect: (id: OrbitNode["id"]) => void;
};

export function HeroSection({
  profile,
  nodes,
  selected,
  selectedId,
  onSelect,
}: HeroSectionProps) {
  const SelectedIcon = nodeIcons[selected.id];

  return (
    <section className="hero-section" aria-labelledby="hero-title">
      <TopNav profile={profile} />

      <div className="hero-intro">
        <div className="hero-copy">
          <p className="eyebrow">{profile.tagline}</p>
          <h1 id="hero-title">{profile.name}</h1>
          <p className="hero-summary">{profile.summary}</p>
          <div className="hero-actions">
            <a className="primary-link" href={`mailto:${profile.email}`}>
              <Mail size={18} aria-hidden="true" />
              Contact Dev
            </a>
            <a className="secondary-link" href="#projects">
              <Workflow size={18} aria-hidden="true" />
              View selected work
            </a>
          </div>
          <div className="hero-proof" aria-label="Measured engineering impact">
            <p>MEASURED IMPACT</p>
            <div className="hero-proof-grid">
              <div>
                <strong>800 <span>ms</span> <b aria-hidden="true">to</b> 300 <span>ms</span></strong>
                <small>Write latency across Solr, Oracle, and MongoDB</small>
              </div>
              <div>
                <strong>58<span>%</span></strong>
                <small>Faster perceived content load with streaming APIs</small>
              </div>
            </div>
          </div>
        </div>

        <div className="hero-visual">
          <div className="orbit-stage" style={{ "--system-accent": selected.color } as CSSProperties}>
            <AvatarScene accentColor={selected.color} />
            <AchievementRing items={nodes} activeId={selectedId} onSelect={onSelect} />
          </div>
          <p className="orbit-hint">Move your cursor to turn the avatar. Select a system to explore the work.</p>
          <aside className="orbit-detail" aria-live="polite" aria-label="Selected system details">
            <div className="orbit-detail-heading">
              <SelectedIcon size={18} aria-hidden="true" />
              <div>
                <p>{selected.orbit}</p>
                <h2>{selected.label}</h2>
              </div>
            </div>
            <strong>{selected.value}</strong>
            <p className="orbit-detail-description">{selected.detail}</p>
            <ChipList items={selected.tech} />
          </aside>
        </div>
      </div>

      <ResumeAssistant />
    </section>
  );
}
