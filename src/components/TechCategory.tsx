import type { TechCategoryConfig } from '../data/techStack';
import TechCard from './TechCard';

type TechCategoryProps = TechCategoryConfig;

export default function TechCategory({ title, items }: TechCategoryProps) {
  return (
    <section className="tech-category" aria-labelledby={`tech-${title.toLowerCase()}`}>
      <h3 id={`tech-${title.toLowerCase()}`} className="tech-category-title">{title}</h3>
      <div className="tech-category-grid">
        {items.map(item => <TechCard key={item.name} {...item} />)}
      </div>
    </section>
  );
}
