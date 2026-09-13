import { techStack } from '../data/techStack';
import TechCategory from './TechCategory';

export default function SkillsGrid() {
  return (
    <div className="tech-stack-categories">
      {techStack.map(category => (
        <TechCategory key={category.title} {...category} />
      ))}
    </div>
  );
}
