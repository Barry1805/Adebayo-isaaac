import React, { useEffect, useRef } from 'react';
import '@splinetool/viewer';

interface Background3DProps {
  isDark: boolean;
}

const SPLINE_SCENE_URL = 'https://prod.spline.design/R9MWK7dGNCMhGsNX/scene.splinecode';

export const Background3D: React.FC<Background3DProps> = ({ isDark: _isDark }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const viewer = document.createElement('spline-viewer');
    viewer.setAttribute('url', SPLINE_SCENE_URL);
    viewer.setAttribute('loading', 'eager');
    viewer.setAttribute('events-target', 'global');
    viewer.style.width = '100%';
    viewer.style.height = '100%';
    viewer.style.display = 'block';

    const removeWatermark = () => {
      const shadow = viewer.shadowRoot;
      if (!shadow) return;

      if (!shadow.querySelector('style[data-hide-spline-logo]')) {
        const style = document.createElement('style');
        style.setAttribute('data-hide-spline-logo', 'true');
        style.textContent = `
          #logo {
            display: none !important;
            opacity: 0 !important;
            visibility: hidden !important;
            pointer-events: none !important;
            width: 0 !important;
            height: 0 !important;
            overflow: hidden !important;
          }
        `;
        shadow.appendChild(style);
      }

      shadow.querySelector('#logo')?.remove();
    };

    removeWatermark();
    viewer.addEventListener('load-complete', removeWatermark);
    container.appendChild(viewer);

    return () => {
      viewer.removeEventListener('load-complete', removeWatermark);
      if (viewer.parentElement === container) {
        container.removeChild(viewer);
      }
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none select-none overflow-hidden"
    >
      <div
        ref={containerRef}
        className="absolute top-12 sm:top-14 right-0 w-[85vw] sm:w-[68vw] md:w-[54vw] lg:w-[46vw] xl:w-[44vw] max-w-[440px] sm:max-w-[560px] md:max-w-[780px] h-[38vh] min-h-[260px] sm:h-[52vh] md:h-[68vh] lg:h-[72vh] max-h-[760px] opacity-45 sm:opacity-65 md:opacity-85 lg:opacity-100 transition-opacity duration-300"
        style={{
          maskImage: 'radial-gradient(ellipse 84% 84% at 56% 46%, black 52%, transparent 98%)',
          WebkitMaskImage: 'radial-gradient(ellipse 84% 84% at 56% 46%, black 52%, transparent 98%)',
        }}
      />
    </div>
  );
};
