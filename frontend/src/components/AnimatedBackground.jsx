import { useEffect, useState } from 'react';
import { MeshGradient } from '@paper-design/shaders-react';
import { cn } from '@/lib/utils';

// Soft theme tones around the accent ("Signal doux" light, "Thème sombre" dark).
// Kept here as hex because the shader needs concrete colors, not CSS variables.
const LIGHT_STOPS = ['#f4f4ef', '#ffd3c2', '#bcd4ff', '#d9ccff', '#dcf5e8'];
const DARK_STOPS = ['#0b0b0a', '#1b1b19', '#0e2244', '#22184a', '#0a2e1f'];

function darken(hex, amount = 0.55) {
  const channels = [1, 3, 5].map((start) => Math.round(Number.parseInt(hex.slice(start, start + 2), 16) * (1 - amount)));
  return `#${channels.map((value) => value.toString(16).padStart(2, '0')).join('')}`;
}

// lib/theme.js only flips the "dark" class on <html>, so watch that class.
function useIsDark() {
  const root = document.documentElement;
  const [isDark, setIsDark] = useState(() => root.classList.contains('dark'));
  useEffect(() => {
    const observer = new MutationObserver(() => setIsDark(root.classList.contains('dark')));
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, [root]);
  return isDark;
}

function usePrefersReducedMotion() {
  const query = '(prefers-reduced-motion: reduce)';
  const [reduced, setReduced] = useState(() => globalThis.matchMedia(query).matches);
  useEffect(() => {
    const media = globalThis.matchMedia(query);
    const onChange = () => setReduced(media.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

// alwaysDark: for panels that stay dark in both themes (login hero).
export default function AnimatedBackground({ accentHex, alwaysDark = false, className = 'fixed inset-0 -z-10' }) {
  const isDark = useIsDark() || alwaysDark;
  const reduced = usePrefersReducedMotion();
  const [base, ...tones] = isDark ? DARK_STOPS : LIGHT_STOPS;
  const accent = isDark ? darken(accentHex) : accentHex;
  const colors = isDark ? [base, tones[0], accent, ...tones.slice(1)] : [base, accent, ...tones];

  return (
    <div aria-hidden="true" className={cn('pointer-events-none', className)}>
      <MeshGradient
        colors={colors}
        distortion={0.85}
        swirl={0.5}
        speed={reduced ? 0 : 0.3}
        minPixelRatio={1}
        // Smooth gradient: a quarter of full HD looks the same and keeps the GPU cool.
        maxPixelCount={960 * 540}
        style={{ width: '100%', height: '100%' }}
      />
    </div>
  );
}
