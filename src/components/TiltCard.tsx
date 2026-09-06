import React, { useRef, useState } from 'react';

interface GlowCardProps {
  children: React.ReactNode;
  className?: string;
  glowColor?: 'cyan' | 'purple' | 'none';
}

export default function GlowCard({ children, className = '', glowColor = 'none' }: GlowCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [glowPosition, setGlowPosition] = useState({ x: 50, y: 50 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    
    const rect = cardRef.current.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    
    setGlowPosition({ 
      x: (mouseX / width) * 100, 
      y: (mouseY / height) * 100 
    });
  };

  const borderClass = glowColor === 'cyan' 
    ? 'neon-border-cyan' 
    : glowColor === 'purple' 
      ? 'neon-border-purple' 
      : '';

  return (
    <div 
      ref={cardRef}
      className={`relative w-full ${className}`}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className={`glass-card h-full w-full relative overflow-hidden ${borderClass} transition-shadow duration-300 ${isHovered ? 'shadow-lg shadow-black/50' : ''}`}>
        
        {/* Interactive Hover Glow (Cursor Follower inside card) */}
        {isHovered && glowColor !== 'none' && (
          <div 
            className="pointer-events-none absolute inset-0 transition-opacity duration-300 opacity-100"
            style={{
              background: `radial-gradient(circle 250px at ${glowPosition.x}% ${glowPosition.y}%, ${
                glowColor === 'cyan' ? 'rgba(0, 243, 255, 0.15)' : 'rgba(181, 0, 255, 0.15)'
              }, transparent)`
            }}
          />
        )}
        
        {/* Content */}
        <div className="relative z-10 p-8 h-full">
          {children}
        </div>
      </div>
    </div>
  );
}

