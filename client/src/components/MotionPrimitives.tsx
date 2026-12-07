import { motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';

export function PageTransition({ children, className = '' }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduce ? 0 : 0.32, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerContainer({
  children,
  className = '',
  delay = 0.04
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : 'hidden'}
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: reduce ? 0 : delay
          }
        }
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function FormattedText({ text, className = '' }: { text: string; className?: string }) {
  const lines = text.split('\n');
  return (
    <div className={`space-y-1.5 ${className}`}>
      {lines.map((line, i) => {
        if (!line.trim()) return <div key={i} className="h-1" />;
        const parts = line.split(/(\*\*[^*]+\*\*)/g);
        return (
          <p key={i} className="leading-relaxed">
            {parts.map((part, j) =>
              part.startsWith('**') && part.endsWith('**') ? (
                <strong key={j} className="font-semibold text-white">
                  {part.slice(2, -2)}
                </strong>
              ) : (
                <span key={j}>{part}</span>
              )
            )}
          </p>
        );
      })}
    </div>
  );
}

export function StaggerItem({ children, className = '' }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      variants={{
        hidden: reduce ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: reduce ? 0 : 0.35, ease: [0.22, 1, 0.36, 1] }
        }
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function GlowCard3D({
  children,
  className = '',
  onClick
}: {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      onClick={onClick}
      whileHover={
        reduce
          ? undefined
          : {
              y: -5,
              scale: 1.012,
              boxShadow: '0 18px 40px -12px rgba(56, 189, 248, 0.22), 0 0 24px rgba(139, 92, 246, 0.18)'
            }
      }
      whileTap={reduce ? undefined : { scale: 0.985 }}
      transition={{ type: 'spring', stiffness: 320, damping: 24 }}
      className={`transition-colors duration-200 ${className}`}
    >
      {children}
    </motion.div>
  );
}

export function Button3D({
  children,
  className = '',
  onClick,
  disabled,
  type = 'button',
  title
}: {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
  title?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.button
      type={type}
      title={title}
      disabled={disabled}
      onClick={onClick}
      whileHover={
        reduce || disabled
          ? undefined
          : {
              y: -2,
              scale: 1.02,
              boxShadow: '0 10px 26px -6px rgba(139, 92, 246, 0.45)'
            }
      }
      whileTap={reduce || disabled ? undefined : { y: 0, scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 450, damping: 26 }}
      className={`cursor-pointer disabled:cursor-not-allowed transition-all duration-150 ${className}`}
    >
      {children}
    </motion.button>
  );
}

export function AnimatedProgressBar({
  percent,
  className = '',
  barClassName = 'from-violet-500 to-cyan-400'
}: {
  percent: number;
  className?: string;
  barClassName?: string;
}) {
  const reduce = useReducedMotion();
  const clamped = Math.min(100, Math.max(0, percent));
  return (
    <div className={`w-full h-2.5 bg-[#070b20] rounded-full overflow-hidden border border-indigo-950/70 ${className}`}>
      <motion.div
        initial={reduce ? { width: `${clamped}%` } : { width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: reduce ? 0 : 0.7, ease: [0.22, 1, 0.36, 1] }}
        className={`h-full bg-gradient-to-r rounded-full ${barClassName}`}
      />
    </div>
  );
}

const PARTICLES = [
  { left: '8%', top: '18%', size: 4, delay: 0 },
  { left: '22%', top: '72%', size: 3, delay: 1.2 },
  { left: '44%', top: '14%', size: 5, delay: 0.6 },
  { left: '68%', top: '28%', size: 3, delay: 1.8 },
  { left: '84%', top: '64%', size: 4, delay: 0.9 },
  { left: '92%', top: '20%', size: 3, delay: 2.1 }
];

export function FloatingAmbientParticles() {
  const reduce = useReducedMotion();
  if (reduce) return null;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {PARTICLES.map((p, i) => (
        <motion.span
          key={i}
          style={{ left: p.left, top: p.top, width: p.size, height: p.size }}
          animate={{ y: [-8, 10, -8], opacity: [0.25, 0.75, 0.25] }}
          transition={{ duration: 5 + i * 0.7, repeat: Infinity, delay: p.delay, ease: 'easeInOut' }}
          className="absolute rounded-full bg-cyan-300 shadow-[0_0_10px_rgba(34,211,238,0.8)]"
        />
      ))}
    </div>
  );
}

export function SkeletonCard({ lines = 3 }: { lines?: number }) {
  return (
    <div className="p-5 rounded-2xl bg-[#0e1435]/80 border border-indigo-900/50 animate-pulse space-y-3">
      <div className="h-4 w-1/3 rounded bg-indigo-900/50" />
      {Array.from({ length: lines }).map((_, idx) => (
        <div key={idx} className="h-3 rounded bg-indigo-950/70" style={{ width: `${90 - idx * 14}%` }} />
      ))}
    </div>
  );
}
