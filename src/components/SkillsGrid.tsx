import React from 'react';

const skills = [
  { name: 'React', color: 'cyan' },
  { name: 'Astro', color: 'purple' },
  { name: 'TypeScript', color: 'cyan' },
  { name: 'Tailwind\u00a0CSS', color: 'cyan' },
  { name: 'Node.js', color: 'purple' },
  { name: 'PostgreSQL', color: 'cyan' },
];

export default function SkillsGrid() {
  return (
    <div role="list" aria-label="Skills" className="grid grid-cols-2 md:grid-cols-3 gap-6 w-full">
      {skills.map((skill, idx) => (
        <div 
          key={idx}
          role="listitem"
          tabIndex={0}
          className={`relative group cursor-pointer h-32 glass-card flex items-center justify-center transition-[transform,box-shadow,border-color] duration-300 hover:scale-105 hover:-translate-y-2 focus-visible:scale-105 focus-visible:-translate-y-2 ${
            skill.color === 'cyan' ? 'hover:neon-border-cyan focus-visible:neon-border-cyan' : 'hover:neon-border-purple focus-visible:neon-border-purple'
          }`}
        >
          <span className={`text-xl font-mono font-bold transition-colors duration-300 ${
            skill.color === 'cyan' ? 'group-hover:neon-text-cyan group-focus-visible:neon-text-cyan' : 'group-hover:neon-text-purple group-focus-visible:neon-text-purple'
          }`}>
            {skill.name}
          </span>
        </div>
      ))}
    </div>
  );
}
