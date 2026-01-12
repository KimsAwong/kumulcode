// Helper to convert Hex to HSL (space separated for shadcn/ui)
export function hexToHsl(hex: string): string {
  let r = 0, g = 0, b = 0;
  if (hex.length === 4) {
    r = parseInt("0x" + hex[1] + hex[1]);
    g = parseInt("0x" + hex[2] + hex[2]);
    b = parseInt("0x" + hex[3] + hex[3]);
  } else if (hex.length === 7) {
    r = parseInt("0x" + hex[1] + hex[2]);
    g = parseInt("0x" + hex[3] + hex[4]);
    b = parseInt("0x" + hex[5] + hex[6]);
  }
  r /= 255;
  g /= 255;
  b /= 255;
  const cmin = Math.min(r, g, b),
        cmax = Math.max(r, g, b),
        delta = cmax - cmin;
  let h = 0, s = 0, l = 0;
  if (delta === 0) h = 0;
  else if (cmax === r) h = ((g - b) / delta) % 6;
  else if (cmax === g) h = (b - r) / delta + 2;
  else h = (r - g) / delta + 4;
  h = Math.round(h * 60);
  if (h < 0) h += 360;
  l = (cmax + cmin) / 2;
  s = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1));
  s = +(s * 100).toFixed(1);
  l = +(l * 100).toFixed(1);
  return `${h} ${s}% ${l}%`;
}
// Helper to convert HSL (space separated) to Hex
export function hslToHex(hsl: string): string {
  // Handle "0 0% 100%" or "222.2 84% 4.9%"
  const parts = hsl.split(' ').map(p => parseFloat(p));
  if (parts.length < 3) return '#000000';
  const h = parts[0];
  const s = parts[1];
  const l = parts[2];
  const sPct = s / 100;
  const lPct = l / 100;
  const c = (1 - Math.abs(2 * lPct - 1)) * sPct;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = lPct - c / 2;
  let r = 0, g = 0, b = 0;
  if (0 <= h && h < 60) { r = c; g = x; b = 0; }
  else if (60 <= h && h < 120) { r = x; g = c; b = 0; }
  else if (120 <= h && h < 180) { r = 0; g = c; b = x; }
  else if (180 <= h && h < 240) { r = 0; g = x; b = c; }
  else if (240 <= h && h < 300) { r = x; g = 0; b = c; }
  else if (300 <= h && h < 360) { r = c; g = 0; b = x; }
  r = Math.round((r + m) * 255);
  g = Math.round((g + m) * 255);
  b = Math.round((b + m) * 255);
  const toHex = (n: number) => {
    const hex = n.toString(16);
    return hex.length === 1 ? "0" + hex : hex;
  };
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}
export interface ThemeVariable {
  name: string;
  value: string;
  type: 'color' | 'number';
  label: string;
}
export const THEME_VARS: ThemeVariable[] = [
  { name: '--background', value: '', type: 'color', label: 'Background' },
  { name: '--foreground', value: '', type: 'color', label: 'Foreground' },
  { name: '--primary', value: '', type: 'color', label: 'Primary' },
  { name: '--primary-foreground', value: '', type: 'color', label: 'Primary Foreground' },
  { name: '--secondary', value: '', type: 'color', label: 'Secondary' },
  { name: '--secondary-foreground', value: '', type: 'color', label: 'Secondary Foreground' },
  { name: '--muted', value: '', type: 'color', label: 'Muted' },
  { name: '--muted-foreground', value: '', type: 'color', label: 'Muted Foreground' },
  { name: '--accent', value: '', type: 'color', label: 'Accent' },
  { name: '--accent-foreground', value: '', type: 'color', label: 'Accent Foreground' },
  { name: '--destructive', value: '', type: 'color', label: 'Destructive' },
  { name: '--border', value: '', type: 'color', label: 'Border' },
  { name: '--input', value: '', type: 'color', label: 'Input' },
  { name: '--ring', value: '', type: 'color', label: 'Ring' },
  { name: '--radius', value: '', type: 'number', label: 'Radius (rem)' },
];
export function parseTheme(css: string): Record<string, string> {
  const vars: Record<string, string> = {};
  // Match :root { ... } block content
  const rootMatch = css.match(/:root\s*{([^}]+)}/);
  if (rootMatch) {
    const content = rootMatch[1];
    // Match --var: value;
    const varRegex = /(--[\w-]+):\s*([^;]+);/g;
    let match;
    while ((match = varRegex.exec(content)) !== null) {
      vars[match[1]] = match[2].trim();
    }
  }
  return vars;
}
export function updateThemeCss(css: string, updates: Record<string, string>): string {
  let newCss = css;
  // Ensure :root exists
  if (!newCss.includes(':root')) {
    newCss += '\n@layer base {\n  :root {\n  }\n}';
  }
  Object.entries(updates).forEach(([key, value]) => {
    const regex = new RegExp(`(${key}):\\s*([^;]+);`);
    if (regex.test(newCss)) {
      newCss = newCss.replace(regex, `${key}: ${value};`);
    } else {
      // Insert if not exists (simple insertion into :root)
      newCss = newCss.replace(/:root\s*{/, `:root {\n    ${key}: ${value};`);
    }
  });
  return newCss;
}