import Svg, { Circle, Line, Path, Polyline, Rect } from 'react-native-svg';
import { colors } from '../theme';
export type IconName = 'bus' | 'bell' | 'arrow' | 'navigation' | 'radar' | 'speed' | 'seat' | 'check' | 'close' | 'card' | 'pin' | 'clock';
export default function Icon({ name, size = 20, color = colors.ink }: { name: IconName; size?: number; color?: string }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    {name === 'bus' && <><Rect x="5" y="3" width="14" height="16" rx="3" /><Path d="M5 11h14M9 3v8M15 3v8M7 19v2M17 19v2" /><Line x1="8" y1="15" x2="9" y2="15" /><Line x1="15" y1="15" x2="16" y2="15" /></>}
    {name === 'bell' && <Path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4M12 2V1" />}
    {name === 'arrow' && <Path d="M4 12h16M14 6l6 6-6 6" />}
    {name === 'navigation' && <Path d="m21 3-7 18-4-7-7-4 18-7Z" />}
    {name === 'radar' && <><Circle cx="12" cy="12" r="9" /><Circle cx="12" cy="12" r="5" /><Circle cx="12" cy="12" r="1" /><Path d="m12 12 6-7" /></>}
    {name === 'speed' && <><Path d="M4 18a9 9 0 1 1 16 0H4ZM12 14l5-6M5 12h1M18 12h1M12 4v2" /><Circle cx="12" cy="14" r="1" /></>}
    {name === 'seat' && <><Path d="M7 3v10h10V8M5 9v8h14M7 17v4M17 17v4" /><Rect x="10" y="2" width="7" height="4" rx="1" /></>}
    {name === 'check' && <Polyline points="5 12 10 17 20 6" />}
    {name === 'close' && <Path d="m6 6 12 12M18 6 6 18" />}
    {name === 'card' && <><Rect x="3" y="5" width="18" height="14" rx="3" /><Path d="M7 10h4M7 14h2M15 9c2 2 2 4 0 6" /></>}
    {name === 'pin' && <><Path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" /><Circle cx="12" cy="10" r="2" /></>}
    {name === 'clock' && <><Circle cx="12" cy="12" r="9" /><Path d="M12 7v5l3 2" /></>}
  </Svg>;
}
