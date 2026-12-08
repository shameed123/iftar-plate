import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

const star = (x: number, y: number, size: number) =>
  `M ${x} ${y - size} Q ${x + 1} ${y - 1} ${x + size} ${y} Q ${x + 1} ${y + 1} ${x} ${y + size} Q ${x - 1} ${y + 1} ${x - size} ${y} Q ${x - 1} ${y - 1} ${x} ${y - size}Z`;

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
