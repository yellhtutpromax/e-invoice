import React, { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const BubbleBg = () => {
  const containerRef = useRef(null);
  const bubblesRef = useRef([]);

  useEffect(() => {
    const bubbles = [];
    const bubbleCount = 8;
    const container = containerRef.current;

    // Create bubbles
    for (let i = 0; i < bubbleCount; i++) {
      const bubble = document.createElement('div');
      bubble.innerHTML = `
        <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
          <circle cx="50" cy="50" r="${40 + Math.random() * 10}" 
            fill="rgba(173, 216, 230, ${0.2 + Math.random() * 0.3})" 
            stroke="rgba(255, 255, 255, 0.5)" 
            stroke-width="1"/>
        </svg>
      `;

      const size = 5 + Math.random() * 15;
      bubble.style.width = `${size}vw`;
      bubble.style.height = `${size}vw`;
      bubble.style.position = 'absolute';
      bubble.style.left = `${Math.random() * 100}vw`;
      bubble.style.top = `${Math.random() * 100}vh`;
      bubble.style.opacity = '0.6';
      bubble.style.zIndex = '-9999';
      bubble.style.pointerEvents = 'none';
      bubble.style.willChange = 'transform';

      container.appendChild(bubble);
      bubbles.push(bubble);
    }

    bubblesRef.current = bubbles;

    // Set up animations
    bubbles.forEach((bubble) => {
      const speed = 0.5 + Math.random();
      const movement = 100 + Math.random() * 200;
      const rotation = Math.random() * 360;
      const scaleVariation = 0.5 + Math.random() * 0.5;

      // Floating animation
      gsap.fromTo(bubble,
        {
          rotation: -rotation,
          scale: scaleVariation
        },
        {
          rotation: rotation,
          scale: 1 + scaleVariation,
          duration: 10 * speed,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut'
        }
      );

      // Scroll animation - modified to maintain position
      gsap.to(bubble, {
        y: `+=${100 + Math.random() * 200}`,
        x: `${(Math.random() - 0.5) * 100}`,
        scale: 0.8 + Math.random() * 0.4,
        scrollTrigger: {
          scrub: true, // Smoother scrubbing
          start: "top bottom",
          end: "bottom top",
          onUpdate: self => {
            // This helps maintain position when scrolling stops
            if (!self.isActive) {
              gsap.set(bubble, { y: self.progress * 200 });
            }
          }
        }
      });
    });

    return () => {
      bubbles.forEach(bubble => container.removeChild(bubble));
      ScrollTrigger.getAll().forEach(trigger => trigger.kill());
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 overflow-hidden pointer-events-none"
      style={{ zIndex: -9999 }}
    />
  );
};

export default BubbleBg;
