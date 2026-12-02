/** Flat Domela illustrations — same family as the Instagram kids and mum.
 *
 *  Flat colour shapes, no outlines, face B (two dot eyes, small smile, rosy
 *  cheeks), light pastels only. Honey is never used here: it belongs to the logo.
 *  Every drawing is decorative; the word next to it carries the meaning.
 */

const INK = '#2A3A33';
const HAIR = '#4E362B';
const SKIN = '#EBC6A9';
const CHEEK = '#DE9C92';
const CREAM = '#FFFDF7';
const BLUSH = '#F3E3E6';
const ROSE_L = '#F0C4CD';
const ROSE = '#C0627A';
const BLUE_L = '#CFDFEE';
const BLUE = '#8FADCB';
const SAGE_L = '#DCE8DE';
const SAGE = '#B3CBB9';
const BUTTER = '#F8EBC6';
const BISCUIT = '#E9D2BC';
const BISCUIT_D = '#CDAE90';

type ArtProps = { size?: number; className?: string };

function Face({ cx, cy, s = 1 }: { cx: number; cy: number; s?: number }) {
  return (
    <g>
      <circle cx={cx - 5 * s} cy={cy} r={1.7 * s} fill={HAIR} />
      <circle cx={cx + 5 * s} cy={cy} r={1.7 * s} fill={HAIR} />
      <circle cx={cx - 8.5 * s} cy={cy + 4.2 * s} r={2.2 * s} fill={CHEEK} opacity={0.55} />
      <circle cx={cx + 8.5 * s} cy={cy + 4.2 * s} r={2.2 * s} fill={CHEEK} opacity={0.55} />
      <path
        d={`M${cx - 3.2 * s} ${cy + 4 * s} Q${cx} ${cy + 7 * s} ${cx + 3.2 * s} ${cy + 4 * s}`}
        stroke={HAIR}
        strokeWidth={1.5 * s}
        strokeLinecap="round"
        fill="none"
      />
    </g>
  );
}

/** A toddler, head and shoulders: powder-blue top, pigtail. */
export function ChildArt({ size = 56, className }: ArtProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="15" y="46" width="34" height="22" rx="11" fill={BLUE_L} />
      <circle cx="47" cy="22" r="4.6" fill={HAIR} />
      <circle cx="32" cy="31" r="15" fill={SKIN} />
      <path d="M17 30 C17 19 24 15 32 15 C40 15 47 19 47 30 C42 24 36 22 32 22 C27 22 21 24 17 30 Z" fill={HAIR} />
      <Face cx={32} cy={32} />
    </svg>
  );
}

/** A friendly dog: biscuit fur, floppy ears, rose collar. */
export function PetArt({ size = 56, className }: ArtProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="18" y="48" width="28" height="20" rx="10" fill={BISCUIT} />
      <rect x="20" y="47" width="24" height="5" rx="2.5" fill={ROSE_L} />
      <circle cx="32" cy="53.5" r="2.6" fill={BUTTER} />
      <ellipse cx="17" cy="31" rx="6" ry="11" fill={BISCUIT_D} transform="rotate(18 17 31)" />
      <ellipse cx="47" cy="31" rx="6" ry="11" fill={BISCUIT_D} transform="rotate(-18 47 31)" />
      <ellipse cx="32" cy="32" rx="14" ry="14.5" fill={BISCUIT} />
      <ellipse cx="32" cy="40" rx="8" ry="6" fill={CREAM} />
      <circle cx="27" cy="29" r="1.8" fill={HAIR} />
      <circle cx="37" cy="29" r="1.8" fill={HAIR} />
      <circle cx="23" cy="35" r="2.2" fill={CHEEK} opacity={0.5} />
      <circle cx="41" cy="35" r="2.2" fill={CHEEK} opacity={0.5} />
      <ellipse cx="32" cy="37" rx="3" ry="2.2" fill={HAIR} />
      <path d="M29.5 41 Q32 43.5 34.5 41" stroke={HAIR} strokeWidth="1.5" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/** The home: cream walls, light-rose roof, powder-blue door, a little plant. */
export function HomeArt({ size = 56, className }: ArtProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="40" y="13" width="6" height="12" rx="1.5" fill={ROSE} opacity={0.55} />
      <rect x="15" y="29" width="34" height="26" rx="3" fill={CREAM} />
      <path d="M10 31 L32 13 L54 31 Z" fill={ROSE_L} strokeLinejoin="round" />
      <rect x="27" y="39" width="10" height="16" rx="5" fill={BLUE_L} />
      <circle cx="34.5" cy="47.5" r="1" fill={BLUE} />
      <rect x="18.5" y="35" width="6" height="6" rx="1.5" fill={BUTTER} />
      <rect x="39.5" y="35" width="6" height="6" rx="1.5" fill={BUTTER} />
      <rect x="47" y="49" width="7" height="6" rx="1.5" fill={ROSE_L} />
      <ellipse cx="48.5" cy="46" rx="2.6" ry="4" fill={SAGE} transform="rotate(-20 48.5 46)" />
      <ellipse cx="52.5" cy="46" rx="2.6" ry="4" fill={SAGE} transform="rotate(20 52.5 46)" />
      <rect x="8" y="55" width="48" height="2.5" rx="1.25" fill={SAGE} />
    </svg>
  );
}

/** A phone with a little heart: contacts. */
export function PhoneArt({ size = 40, className }: ArtProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="19" y="9" width="26" height="46" rx="6" fill={BLUE} />
      <rect x="22" y="14" width="20" height="34" rx="3" fill={CREAM} />
      <path d="M32 37 C25 32 26 25.5 29.5 25.5 C31 25.5 32 27 32 27 C32 27 33 25.5 34.5 25.5 C38 25.5 39 32 32 37 Z" fill={ROSE_L} />
      <circle cx="32" cy="51.5" r="1.6" fill={CREAM} />
    </svg>
  );
}

/** A suitcase: trips and packing. */
export function SuitcaseArt({ size = 40, className }: ArtProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="25" y="12" width="14" height="9" rx="3.5" fill="none" stroke={BLUE} strokeWidth="3" />
      <rect x="13" y="19" width="38" height="34" rx="6" fill={SAGE} />
      <rect x="22" y="19" width="5" height="34" fill={ROSE_L} />
      <rect x="37" y="19" width="5" height="34" fill={ROSE_L} />
      <circle cx="20" cy="56" r="3" fill={BLUE} />
      <circle cx="44" cy="56" r="3" fill={BLUE} />
    </svg>
  );
}

/** A folded note with a tick: the guide itself. */
export function GuideArt({ size = 40, className }: ArtProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="14" y="10" width="36" height="44" rx="5" fill={CREAM} />
      <rect x="20" y="19" width="18" height="3.5" rx="1.75" fill={INK} opacity={0.75} />
      <rect x="20" y="28" width="24" height="3" rx="1.5" fill={BLUE_L} />
      <rect x="20" y="35" width="20" height="3" rx="1.5" fill={BLUE_L} />
      <rect x="20" y="42" width="22" height="3" rx="1.5" fill={BLUE_L} />
      <circle cx="47" cy="48" r="9" fill={ROSE_L} />
      <path d="M43 48 L46 51 L51.5 45" stroke={INK} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

export const ART_BG = { blush: BLUSH, blue: BLUE_L, sage: SAGE_L, butter: BUTTER } as const;
