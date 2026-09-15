import React, { useEffect, useRef } from 'react';

/**
 * Obsidian-Style Text Disintegration (Continuous Erosion)
 * Particles continuously flow/peel away from the text surface while in contact with the avatar.
 */
export default function TextDisintegration({ children }: { children: React.ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const particles = useRef<any[]>([]);
  const particleContainerRef = useRef<HTMLDivElement | null>(null);
  const activeWords = useRef<HTMLElement[]>([]);
  const avatarData = useRef({ x: -9999, y: -9999, radius: 0 });

  // 1. Wrap words in targetable spans on mount
  useEffect(() => {
    if (!containerRef.current) return;

    const serverRenderedWords = Array.from(
      containerRef.current.querySelectorAll<HTMLElement>('.disintegrate-word')
    );
    if (serverRenderedWords.length > 0) {
      activeWords.current = serverRenderedWords;
      containerRef.current.dataset.wrapped = 'true';
      return;
    }

    if (containerRef.current.dataset.wrapped) return;
    containerRef.current.dataset.wrapped = 'true';

    // Treat buttons/links as whole blocks rather than splitting their text
    const interactiveElements = Array.from(containerRef.current.querySelectorAll('a, button'));
    interactiveElements.forEach(el => {
      el.classList.add('disintegrate-word');
      // Ensure they can transform correctly
      if (window.getComputedStyle(el).display === 'inline') {
        (el as HTMLElement).style.display = 'inline-block';
      }
      (el as HTMLElement).style.transformOrigin = 'center';
      (el as HTMLElement).dataset.opacity = '1';
      (el as HTMLElement).dataset.scale = '1';
    });

    const walker = document.createTreeWalker(containerRef.current, NodeFilter.SHOW_TEXT, {
      acceptNode: (node) => {
        // Skip text nodes inside buttons or links since we handle them as whole blocks
        if (node.parentElement?.closest('a, button')) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    
    const nodesToReplace: { node: Text, fragment: DocumentFragment }[] = [];

    let node;
    while ((node = walker.nextNode())) {
      const text = node.nodeValue || '';
      if (!text.trim()) continue;

      const fragment = document.createDocumentFragment();
      const words = text.split(/(\s+)/);

      words.forEach(word => {
        if (word.trim()) {
          const span = document.createElement('span');
          span.className = 'disintegrate-word';
          span.style.display = 'inline-block'; 
          span.style.transformOrigin = 'center';
          span.textContent = word;
          span.dataset.opacity = '1';
          span.dataset.scale = '1';
          fragment.appendChild(span);
        } else {
          fragment.appendChild(document.createTextNode(word));
        }
      });
      nodesToReplace.push({ node: node as Text, fragment });
    }

    nodesToReplace.forEach(({ node, fragment }) => {
      node.parentNode?.replaceChild(fragment, node);
    });

    activeWords.current = Array.from(containerRef.current.querySelectorAll('.disintegrate-word'));
  }, []);

  // 2. Hero-scoped particle container
  useEffect(() => {
    const heroStage = containerRef.current?.closest<HTMLElement>('.hero-stage');
    if (!heroStage) return;

    // Remove a container left behind by hot reload or an older implementation.
    document.getElementById('obsidian-particles')?.remove();
    const container = document.createElement('div');
    container.id = 'obsidian-particles';
    container.setAttribute('aria-hidden', 'true');
    container.style.position = 'absolute';
    container.style.inset = '0';
    container.style.overflow = 'clip';
    container.style.pointerEvents = 'none';
    container.style.zIndex = '4';
    heroStage.appendChild(container);
    particleContainerRef.current = container;

    return () => {
      container.remove();
      if (particleContainerRef.current === container) particleContainerRef.current = null;
    };
  }, []);

  // 3. Avatar Tracker
  useEffect(() => {
    const handleAvatar = (e: any) => {
      avatarData.current = e.detail;
    };
    window.addEventListener('avatar-position', handleAvatar);
    return () => window.removeEventListener('avatar-position', handleAvatar);
  }, []);

  // 4. RAF Loop for Continuous Collision & Physics
  useEffect(() => {
    let animationFrameId = 0;
    let visible = true;
    let heroActive = !document.documentElement.dataset.activeSection
      || document.documentElement.dataset.activeSection === 'hero';
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    
    // Tunable Constants
    const EMISSION_SPEED = 4.0;
    const PARTICLES_PER_FRAME = 2;
    const PARTICLE_DAMPING = 0.96;
    const CONTACT_OPACITY_MIN = 0.25;

    const updateParticles = () => {
      if (!visible || !heroActive || document.hidden || motion.matches) { animationFrameId = 0; return; }
      const { x: ax, y: ay, radius: ar } = avatarData.current;
      const particleContainer = particleContainerRef.current;

      // 4a. Check Word Contacts & Emit Particles
      if (particleContainer && activeWords.current.length > 0) {
        const particleBounds = particleContainer.getBoundingClientRect();
        activeWords.current.forEach(word => {
          const rect = word.getBoundingClientRect();
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          
          const dx = cx - ax;
          const dy = cy - ay;
          const dist = Math.sqrt(dx * dx + dy * dy);
          
          const wordRadius = Math.max(rect.width, rect.height) / 2;
          
          let currentOpacity = parseFloat(word.dataset.opacity || '1');
          let currentScale = parseFloat(word.dataset.scale || '1');

          if (dist < (ar + wordRadius)) {
            // In Contact
            const overlapDepth = dist / (ar + wordRadius); // 0 (center) to 1 (edge)
            
            // Map depth so it completely disappears before the avatar is dead-center
            // If overlap is 50% or deeper, opacity hits 0.
            const targetOpacity = Math.max(0, (overlapDepth - 0.5) * 2);
            const targetScale = 0.5 + (overlapDepth * 0.5);

            // Lerp towards target
            currentOpacity += (targetOpacity - currentOpacity) * 0.3;
            currentScale += (targetScale - currentScale) * 0.3;

            // Emit Particles continuously
            if (particles.current.length < 400) {
              const color = window.getComputedStyle(word).color;
              
              // Normalize collision vector (pushing away from avatar)
              const nx = dist > 0 ? dx / dist : 0;
              const ny = dist > 0 ? dy / dist : 0;

              for (let i = 0; i < PARTICLES_PER_FRAME; i++) {
                const p = document.createElement('div');
                p.style.position = 'absolute';
                p.style.top = '0';
                p.style.left = '0';
                p.style.width = `${Math.random() * 2 + 3}px`; // 3-5px
                p.style.height = p.style.width;
                p.style.backgroundColor = color;
                p.style.willChange = 'transform, opacity';
                
                // Spawn within word bounds
                const px = rect.left - particleBounds.left + Math.random() * rect.width;
                const py = rect.top - particleBounds.top + Math.random() * rect.height;
                
                // Velocity: collisionNormal * speed + perpendicular jitter
                const jitterX = (Math.random() - 0.5) * 3;
                const jitterY = (Math.random() - 0.5) * 3;
                
                particleContainer.appendChild(p);
                
                particles.current.push({
                  el: p,
                  x: px,
                  y: py,
                  vx: (nx * EMISSION_SPEED) + jitterX,
                  vy: (ny * EMISSION_SPEED) + jitterY,
                  opacity: 1,
                  life: 1.0,
                  decay: Math.random() * 0.02 + 0.015,
                  rot: Math.random() * 360,
                  vRot: (Math.random() - 0.5) * 10
                });
              }
            }
          } else {
            // Not in contact, recover gracefully
            if (currentOpacity < 1 || currentScale < 1) {
              currentOpacity += (1 - currentOpacity) * 0.08;
              currentScale += (1 - currentScale) * 0.08;
              if (currentOpacity > 0.99) currentOpacity = 1;
              if (currentScale > 0.99) currentScale = 1;
            }
          }

          // Apply DOM styles if changed
          if (word.dataset.opacity !== currentOpacity.toString() || word.dataset.scale !== currentScale.toString()) {
            word.style.opacity = currentOpacity.toString();
            word.style.transform = `scale(${currentScale})`;
            word.dataset.opacity = currentOpacity.toString();
            word.dataset.scale = currentScale.toString();
          }
        });
      }
      
      // 4b. Update Active Particles
      for (let i = particles.current.length - 1; i >= 0; i--) {
        const p = particles.current[i];
        
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= PARTICLE_DAMPING; // linear damping
        p.vy *= PARTICLE_DAMPING;
        p.rot += p.vRot;
        
        p.life -= p.decay;
        p.opacity = Math.max(0, p.life);
        
        p.el.style.transform = `translate(${p.x}px, ${p.y}px) rotate(${p.rot}deg)`;
        p.el.style.opacity = p.opacity.toFixed(2);
        
        if (p.life <= 0) {
          p.el.remove();
          particles.current.splice(i, 1);
        }
      }
      animationFrameId = requestAnimationFrame(updateParticles);
    };
    
    const syncActivity = () => {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = 0;
      if (visible && heroActive && !document.hidden && !motion.matches) updateParticles();
      else {
        particles.current.forEach(p => p.el.remove());
        particles.current = [];
        avatarData.current = { x: -9999, y: -9999, radius: 0 };
        activeWords.current.forEach(word => {
          word.style.opacity = '1'; word.style.transform = 'scale(1)';
          word.dataset.opacity = '1'; word.dataset.scale = '1';
        });
      }
    };
    const handleSectionChange = (event: Event) => {
      const detail = (event as CustomEvent<{ id?: string }>).detail;
      heroActive = detail?.id === 'hero';
      syncActivity();
    };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; syncActivity(); });
    if (containerRef.current) observer.observe(containerRef.current);
    document.addEventListener('visibilitychange', syncActivity);
    motion.addEventListener('change', syncActivity);
    window.addEventListener('portfolio-section-change', handleSectionChange);
    syncActivity();
    return () => {
      cancelAnimationFrame(animationFrameId);
      observer.disconnect();
      document.removeEventListener('visibilitychange', syncActivity);
      motion.removeEventListener('change', syncActivity);
      window.removeEventListener('portfolio-section-change', handleSectionChange);
      particles.current.forEach(p => p.el.remove());
      particles.current = [];
    };
  }, []);

  return (
    <div ref={containerRef} id="hero-text-container" className="space-y-6 text-center lg:text-left z-20 pointer-events-auto">
      {children}
    </div>
  );
}
