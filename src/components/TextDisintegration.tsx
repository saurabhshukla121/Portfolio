import React, { useEffect, useRef } from 'react';

export default function TextDisintegration({ children }: { children: React.ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const isGlitching = useRef(false);

  useEffect(() => {
    const handleGlitch = () => {
      if (!containerRef.current || isGlitching.current) return;
      isGlitching.current = true;
      
      const elements = containerRef.current.querySelectorAll('h1, p, a, span');
      
      elements.forEach((el) => {
        const htmlEl = el as HTMLElement;
        
        // Save original styles if not already saved
        if (!htmlEl.hasAttribute('data-orig-style')) {
          htmlEl.setAttribute('data-orig-style', htmlEl.style.cssText);
        }

        const rx = (Math.random() - 0.5) * 50;
        const ry = (Math.random() - 0.5) * 50;
        const skew = (Math.random() - 0.5) * 20;
        const blur = Math.random() * 8 + 2;
        
        // Ensure inline elements can transform
        if (window.getComputedStyle(htmlEl).display === 'inline') {
          htmlEl.style.display = 'inline-block';
        }

        htmlEl.style.transition = 'none';
        htmlEl.style.transform = `translate(${rx}px, ${ry}px) skewX(${skew}deg)`;
        htmlEl.style.filter = `blur(${blur}px) hue-rotate(${Math.random() * 90}deg)`;
        htmlEl.style.opacity = '0.6';
        htmlEl.style.color = Math.random() > 0.5 ? '#00f3ff' : '#b500ff';

        // Reset
        setTimeout(() => {
          htmlEl.style.transition = 'transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275), filter 0.4s ease-out, opacity 0.4s ease-out';
          htmlEl.style.transform = 'translate(0, 0) skewX(0)';
          htmlEl.style.filter = 'blur(0px)';
          htmlEl.style.opacity = '1';
          
          // Let CSS transitions finish before resetting color fully
          setTimeout(() => {
            htmlEl.style.cssText = htmlEl.getAttribute('data-orig-style') || '';
          }, 400);
        }, 150 + Math.random() * 200); // Random reset staggered
      });

      // Cooldown
      setTimeout(() => {
        isGlitching.current = false;
      }, 1000);
    };

    window.addEventListener('text-glitch', handleGlitch);
    return () => window.removeEventListener('text-glitch', handleGlitch);
  }, []);

  return (
    <div ref={containerRef} id="hero-text-container" className="space-y-6 text-center lg:text-left z-20 pointer-events-auto">
      {children}
    </div>
  );
}
