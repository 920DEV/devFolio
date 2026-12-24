import type { CSSProperties } from "react";
import { nodeIcons } from "./nodeIcons";
import type { OrbitNode } from "../types/portfolio";

type AccentStyle = CSSProperties & { "--accent"?: string };

type AchievementRingProps = {
  items: OrbitNode[];
  activeId: OrbitNode["id"];
  onSelect: (id: OrbitNode["id"]) => void;
};

export function AchievementRing({ items, activeId, onSelect }: AchievementRingProps) {
  return (
    <div className="achievement-ring" role="list" aria-label="Systems and achievements">
      {items.map((item) => {
        const Icon = nodeIcons[item.id];
        const isActive = item.id === activeId;

        return (
          <div
            className={`ring-slot ring-slot-${item.id}`}
            key={item.id}
          >
            <button
              type="button"
              className={isActive ? "ring-card is-active" : "ring-card"}
              style={{ "--accent": item.color } as AccentStyle}
              onFocus={() => onSelect(item.id)}
              onMouseEnter={() => onSelect(item.id)}
              onClick={() => onSelect(item.id)}
              role="listitem"
              aria-pressed={isActive}
            >
              <Icon size={17} aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          </div>
        );
      })}
    </div>
  );
}
