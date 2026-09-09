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
          key={skill.name}
          role="listitem"
          tabIndex={0}
          className={`group relative glass-card p-6 flex flex-col items-center justify-center gap-4 cursor-pointer transition-all duration-300 ease-out transform hover:-translate-y-2 hover:scale-[1.02] hover:ambient-border-glow focus-visible:ambient-border-glow`}
        >
          <span className={`text-xl font-mono font-bold transition-colors duration-300 group-hover:ambient-text-glow group-focus-visible:ambient-text-glow`}>
            {skill.name}
          </span>
        </div>
      ))}
    </div>
  );
}
