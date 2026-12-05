import { colors } from '@/lib/theme';

const CELL = 46;

/** Diamond-quilted navy lining, drawn with CSS so it costs nothing to render. */
export function Quilt() {
  const line = colors.quiltLine;
  return (
    <div
      aria-hidden
      style={{
        position: 'absolute', inset: 0, pointerEvents: 'none',
        backgroundColor: colors.quilt,
        backgroundImage: [
          `radial-gradient(circle at 50% 50%, rgba(139,146,144,0.35) 0 1.6px, transparent 2.2px)`,
          `repeating-linear-gradient(45deg, transparent 0 ${CELL / 1.414 - 1}px, ${line} ${CELL / 1.414 - 1}px ${CELL / 1.414}px)`,
          `repeating-linear-gradient(-45deg, transparent 0 ${CELL / 1.414 - 1}px, ${line} ${CELL / 1.414 - 1}px ${CELL / 1.414}px)`,
          `radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.05), transparent 60%)`,
        ].join(','),
        backgroundSize: `${CELL}px ${CELL}px, auto, auto, 100% 100%`,
        backgroundPosition: `${CELL / 2}px ${CELL / 2}px, 0 0, 0 0, 0 0`,
      }}
    />
  );
}
