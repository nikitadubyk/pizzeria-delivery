import { alpha, luminance, toRgba } from "@mantine/core";

export function withColorOpacity(color: string, opacity: number): string {
  return alpha(color, Math.min(1, Math.max(0, opacity)));
}

function colorOnSurface(color: string, surface: string): string {
  const { r, g, b, a } = toRgba(color);
  if (a === 1) return color;

  const background = toRgba(surface);
  const surfaceOpacity = 1 - a;
  const channels = [
    r * a + background.r * surfaceOpacity,
    g * a + background.g * surfaceOpacity,
    b * a + background.b * surfaceOpacity,
  ];
  return `rgb(${channels.join(", ")})`;
}

export function getContrastOnSurface(
  foreground: string,
  background: string,
  underlay: string
): number {
  const surface = colorOnSurface(background, underlay);
  const textLuminance = luminance(colorOnSurface(foreground, surface));
  const backgroundLuminance = luminance(surface);

  return (
    (Math.max(textLuminance, backgroundLuminance) + 0.05) /
    (Math.min(textLuminance, backgroundLuminance) + 0.05)
  );
}
