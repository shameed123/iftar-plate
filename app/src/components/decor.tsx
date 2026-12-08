import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

const star = (x: number, y: number, size: number) =>
  `M ${x} ${y - size} Q ${x + 1} ${y - 1} ${x + size} ${y} Q ${x + 1} ${y + 1} ${x} ${y + size} Q ${x - 1} ${y + 1} ${x - size} ${y} Q ${x - 1} ${y - 1} ${x} ${y - size}Z`;

const backdrop = {
  peach: '#F8E8DB',
  sage: '#EBF0E6',
  cream: '#F9EDDD',
};

export function GlassBackdrop({ wide = false }: { wide?: boolean }) {
  return <Svg width="100%" height="100%" viewBox={wide ? '0 0 1440 900' : '0 0 430 820'}
    preserveAspectRatio="none" aria-hidden>
    {wide ? <>
      <Path d="M 903 938 V 286 A 298 298 0 0 1 1499 286 V 938 Z"
        fill={backdrop.sage} />
      <Path d="M -110 791 C 195 813 349 707 528 555 C 771 349 941 432 1156 266 C 1291 162 1366 50 1435 -110 L 1578 4 C 1478 236 1386 375 1229 484 C 1032 621 859 583 628 760 C 408 928 200 972 -102 979 Z"
        fill={backdrop.peach} />
      <Circle cx="821" cy="215" r="74" fill={backdrop.cream} />
    </> : <>
      <Path d="M 178 472 V 128 A 170 170 0 0 1 518 128 V 472 Z"
        fill={backdrop.peach} />
      <Path d="M -151 886 V 546 A 224 224 0 0 1 297 546 V 886 Z"
        fill={backdrop.sage} />
      <Path d="M -70 672 C 94 698 211 530 480 506 L 486 670 C 258 677 131 821 -70 814 Z"
        fill={backdrop.cream} />
      <Circle cx="356" cy="443" r="60" fill={backdrop.sage} />
    </>}
  </Svg>;
}

export function CrescentScene() {
  return <Svg width="100%" height="100%" viewBox="0 0 430 118" preserveAspectRatio="xMidYMid slice">
    <Defs><LinearGradient id="sky" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#F9D7B9" /><Stop offset="1" stopColor="#FFF0DA" /></LinearGradient></Defs>
    <Rect width="430" height="118" fill="url(#sky)" />
    <Path d="M0 93 Q32 87 64 109 T128 102 T210 112 T281 111 Q310 83 346 102 T430 94 V118 H0Z" fill="#F5D3B0" opacity=".55" />
    <Path d="M293 118 Q317 87 339 103 H351 V94 H359 V80 Q360 71 369 67 Q371 77 379 80 V88 H383 V72 Q382 57 402 50 Q421 57 421 73 V87 H426 V59 H430 V118Z" fill="#E6AC83" opacity=".57" />
    <Path d="M404 51 V43 M427 65 V49" stroke="#D3956B" strokeWidth="1.2" />
    <Path d="M359 16 A20 20 0 1 0 378 47 A21 21 0 0 1 359 16Z" fill="#CE8E39" />
    <Path d={star(327, 31, 7) + star(340, 61, 5) + star(396, 27, 5)} fill="#CE8E39" />
    <Circle cx="316" cy="53" r="1.5" fill="#CE8E39" />
  </Svg>;
}

export function Geometry() {
  return <Svg width="192" height="192" viewBox="0 0 180 180">
    <Path d="M90 7 115 48 162 34 147 79 175 90 147 101 162 146 115 132 90 173 65 132 18 146 33 101 5 90 33 79 18 34 65 48Z M90 29 107 61 142 53 133 84 150 90 133 96 142 127 107 119 90 151 73 119 38 127 47 96 30 90 47 84 38 53 73 61Z M90 48 100 77 130 90 100 103 90 132 80 103 50 90 80 77Z" fill="none" stroke="#D7A967" strokeWidth="1.2" opacity=".57" />
  </Svg>;
}
