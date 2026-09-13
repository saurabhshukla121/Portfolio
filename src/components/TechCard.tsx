import type { CSSProperties } from 'react';
import type { TechItem } from '../data/techStack';

type TechCardProps = TechItem;

export default function TechCard({ name, icon: Icon, monogram, color }: TechCardProps) {
  return (
    <div
      className="tech-card-shell"
      role="img"
      aria-label={`${name} technology`}
      tabIndex={0}
      style={{ '--tech-accent': color } as CSSProperties}
    >
      <div className="tech-card">
        <span className="tech-card-icon" aria-hidden="true">
          {Icon ? <Icon /> : <span className="tech-card-monogram">{monogram}</span>}
        </span>
        <span className="tech-card-name">{name}</span>
      </div>
    </div>
  );
}
