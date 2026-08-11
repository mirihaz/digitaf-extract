import { Box } from "@mui/material";
import { accents } from "@/lib/colors";

// A paper-cutout style banner: wavy hill silhouette, two oak-leaf shapes,
// a dotted texture patch, and a loose flock of birds — all in the app's
// muted accent palette. Purely decorative.
const BIRDS: Array<{ x: number; y: number; scale: number }> = [
  { x: 760, y: 40, scale: 1 },
  { x: 800, y: 25, scale: 0.8 },
  { x: 840, y: 45, scale: 0.9 },
  { x: 700, y: 55, scale: 0.7 },
  { x: 880, y: 30, scale: 0.7 },
  { x: 920, y: 50, scale: 0.8 },
  { x: 660, y: 35, scale: 0.6 },
  { x: 960, y: 40, scale: 0.6 },
];

function Bird({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <path
      d={`M ${x} ${y} q 8 -8 16 0 q 8 -8 16 0`}
      stroke="#3D362C"
      strokeWidth={2.5 * scale}
      strokeLinecap="round"
      fill="none"
      opacity={0.55}
    />
  );
}

export default function HeroIllustration() {
  return (
    <Box
      sx={{
        width: "100%",
        height: { xs: 140, sm: 180, md: 220 },
        mb: 3,
        borderRadius: 4,
        overflow: "hidden",
      }}
    >
      <svg viewBox="0 0 1200 260" width="100%" height="100%" preserveAspectRatio="xMidYMax slice">
        <defs>
          <radialGradient id="sky" cx="35%" cy="20%" r="75%">
            <stop offset="0%" stopColor={accents.dustyBlue.soft} stopOpacity="1" />
            <stop offset="100%" stopColor={accents.dustyBlue.soft} stopOpacity="0" />
          </radialGradient>
          <pattern id="sandDots" width="14" height="14" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.6" fill={accents.sand.main} opacity="0.8" />
          </pattern>
        </defs>

        {/* sky wash */}
        <rect x="0" y="0" width="1200" height="260" fill="url(#sky)" />

        {/* flock of birds */}
        {BIRDS.map((bird, i) => (
          <Bird key={i} {...bird} />
        ))}

        {/* hill silhouette */}
        <path
          d="M0,190 C120,140 260,210 400,160 C560,105 700,195 860,150 C980,115 1100,165 1200,140 L1200,260 L0,260 Z"
          fill="#3D362C"
          opacity="0.88"
        />

        {/* dotted texture patch on the hill */}
        <ellipse cx="600" cy="200" rx="90" ry="45" fill="url(#sandDots)" />

        {/* sage oak-leaf, left */}
        <path
          d="M300,260 C280,190 320,160 305,95 C345,150 375,175 355,235 C348,248 320,256 300,260 Z"
          fill={accents.sage.main}
          opacity="0.92"
        />
        <path d="M305,95 C300,150 300,205 300,255" stroke="#FAF5EC" strokeWidth="2.5" fill="none" opacity="0.6" />

        {/* blush oak-leaf, right */}
        <path
          d="M850,260 C815,180 870,130 850,55 C905,130 940,170 905,235 C895,250 865,258 850,260 Z"
          fill={accents.blush.main}
          opacity="0.92"
        />
        <path d="M850,55 C848,120 850,190 850,255" stroke="#FAF5EC" strokeWidth="2.5" fill="none" opacity="0.6" />
      </svg>
    </Box>
  );
}
