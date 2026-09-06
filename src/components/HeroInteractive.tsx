import React, { useState, useEffect } from 'react';

// Floating tools data matching the design
const tools = [
  { name: 'JS', icon: '{ }', color: '#f7df1e', top: '8%', left: '15%' },
  { name: 'HTML', icon: '</>', color: '#b500ff', top: '22%', left: '-5%' },
  { name: 'React', icon: '⚛', color: '#00f3ff', top: '45%', left: '-12%' },
  { name: 'Docker', icon: '🐳', color: '#2496ed', top: '70%', left: '-2%' },
  { name: 'Python', icon: '🐍', color: '#3776ab', top: '45%', right: '-8%' },
  { name: 'AWS', icon: '☁', color: '#ff9900', top: '70%', right: '8%' },
  { name: 'CSS', icon: '</>', color: '#00f3ff', top: '20%', right: '2%' },
];

const ToolCard = ({ tool, idx }: { tool: typeof tools[number]; idx: number }) => {
  const [isHovered, setIsHovered] = useState(false);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const ref = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const distance = Math.sqrt(dx * dx + dy * dy);

      // Only move if cursor is within 250px proximity
      const radius = 250;
      if (distance < radius) {
        const strength = 1 - distance / radius;
        const maxMove = 18;
        setOffset({
          x: (dx / distance) * strength * maxMove,
          y: (dy / distance) * strength * maxMove,
        });
      } else {
        setOffset(prev => ({
          x: prev.x * 0.9,
          y: prev.y * 0.9,
        }));
      }
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [idx]);

  return (
    <div
      ref={ref}
      role="listitem"
      aria-label={tool.name}
      tabIndex={0}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={() => setIsHovered(true)}
      onBlur={() => setIsHovered(false)}
      className="absolute z-20 rounded-full flex items-center justify-center gap-2 font-bold border cursor-pointer pointer-events-auto backdrop-blur-md overflow-hidden transition-[width,border-radius,background,box-shadow,border-color,transform] duration-150 ease-out"
      style={{
        top: tool.top,
        left: tool.left,
        right: tool.right,
        width: isHovered ? '160px' : '68px',
        height: '68px',
        borderRadius: isHovered ? '2rem' : '50%',
        color: tool.color,
        borderColor: isHovered ? tool.color : 'rgba(255,255,255,0.1)',
        background: isHovered ? 'rgba(15, 23, 42, 0.9)' : 'rgba(15, 23, 42, 0.5)',
        boxShadow: isHovered
          ? `0 0 25px ${tool.color}60, inset 0 0 15px ${tool.color}30`
          : `0 10px 30px rgba(0,0,0,0.5), inset 0 0 10px rgba(255,255,255,0.05)`,
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
        zIndex: isHovered ? 50 : 20 + idx,
      }}
    >
      <span aria-hidden="true" className="text-[28px] flex-shrink-0 leading-none">{tool.icon}</span>
      {isHovered && (
        <span className="text-sm font-mono whitespace-nowrap animate-[fadeIn_0.2s_ease-out]">{tool.name}</span>
      )}
    </div>
  );
};

export default function HeroInteractive() {
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;
      
      // Calculate normalized mouse position (-1 to 1)
      const nx = (e.clientX - cx) / cx;
      const ny = (e.clientY - cy) / cy;
      
      // Update global parallax for the hero backplate
      setOffsetX(nx * 20);
      setOffsetY(ny * 20);
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <div className="relative w-full min-h-[600px] flex items-center justify-center py-20 overflow-hidden">
      {/* Background Ambient Glows */}
      <div aria-hidden="true" className="absolute top-1/2 left-1/4 w-96 h-96 bg-neon-cyan/20 rounded-full blur-[100px] -translate-y-1/2 pointer-events-none mix-blend-screen" />
      <div aria-hidden="true" className="absolute top-1/2 right-1/4 w-96 h-96 bg-neon-purple/20 rounded-full blur-[100px] -translate-y-1/2 pointer-events-none mix-blend-screen" />

      <div className="container mx-auto px-4 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center relative z-10">
        
        {/* Text Content */}
        <div className="space-y-6 text-center lg:text-left z-20">
          <h1 className="text-5xl lg:text-7xl font-extrabold tracking-tight">
            Hi, I'm <span className="neon-text-cyan inline-block">Saurabh</span>
          </h1>
          <p className="text-xl lg:text-2xl text-slate-400 font-mono">
            Crafting digital experiences at the intersection of design and engineering.
          </p>
          <div className="pt-4 flex items-center justify-center lg:justify-start gap-4">
            <a href="#projects" className="bg-neon-cyan text-dark-slate px-8 py-3 rounded-md font-bold uppercase tracking-wider hover:bg-cyan-300 transition-colors shadow-[0_0_20px_rgba(0,243,255,0.4)]">
              View Work
            </a>
            <a href="#contact" className="border border-slate-600 px-8 py-3 rounded-md font-bold uppercase tracking-wider hover:border-neon-purple hover:text-neon-purple transition-colors">
              Contact
            </a>
          </div>
        </div>

        {/* The Avatar Container (Interactive) */}
        <div 
          className="relative w-80 h-[28rem] flex items-center justify-center transition-transform duration-200 ease-out mx-auto lg:ml-auto lg:mr-0"
          style={{ transform: `translate3d(${offsetX * 1.5}px, ${offsetY * 1.5}px, 0) rotateY(${offsetX * 0.3}deg) rotateX(${-offsetY * 0.3}deg)` }}
        >
          {/* Main glowing backplate */}
          <div aria-hidden="true" className="absolute inset-0 border-2 border-neon-purple/70 rounded-[2.5rem] shadow-[0_0_40px_rgba(181,0,255,0.3)] bg-slate-900 overflow-hidden">
            <img 
              src="/hero-avatar.png" 
              alt=""
              width={320}
              height={448}
              className="w-full h-full object-cover opacity-90 transition-transform duration-200 mix-blend-lighten"
              style={{ transform: `scale(1.05) translate3d(${offsetX * 0.2}px, ${offsetY * 0.2}px, 0)` }}
            />
            <div className="absolute inset-0 shadow-[inset_0_0_60px_rgba(11,15,25,0.9)] pointer-events-none"></div>
          </div>
          
          {/* Floating Tool Cards */}
          <div role="list" aria-label="Tech stack">
            {tools.map((tool, idx) => (
              <ToolCard key={idx} tool={tool} idx={idx} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
