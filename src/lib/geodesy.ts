/**
 * Converts InSAR Line-of-Sight (LOS) unwrapped phase in radians to displacement in millimeters.
 * Equation: d = (phase * lambda) / (4 * pi)
 */
export function phaseToDisplacementMm(phaseRad: number, wavelengthMm = 240.0): number {
  return (phaseRad * wavelengthMm) / (4 * Math.PI);
}

/**
 * Formats decimal coordinates into standardized scientific geodetic notation.
 */
export function formatCoordinates(lat: number, lon: number): string {
  const latStr = `${Math.abs(lat).toFixed(4)}°${lat >= 0 ? "N" : "S"}`;
  const lonStr = `${Math.abs(lon).toFixed(4)}°${lon >= 0 ? "E" : "W"}`;
  return `${latStr}, ${lonStr}`;
}

/**
 * Maps probability scores to standardized geophysical advisory tiers.
 */
export function getHazardLevel(prob: number): {
  tier: "NORMAL" | "ADVISORY" | "CRITICAL";
  label: string;
  colorClass: string;
} {
  if (prob >= 80.0) {
    return { tier: "CRITICAL", label: "Critical Strain Anomaly", colorClass: "text-[#EF4444]" };
  }
  if (prob >= 50.0) {
    return { tier: "ADVISORY", label: "Tectonic Advisory", colorClass: "text-[#F59E0B]" };
  }
  return { tier: "NORMAL", label: "Quiescent Baseline", colorClass: "text-[#10B981]" };
}