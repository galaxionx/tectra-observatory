import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Converts InSAR Line-of-Sight unwrapped phase (radians) to surface displacement (mm).
 * d = (phase * lambda) / (4 * pi)
 * Default wavelength: NISAR L-band = 24.0 cm = 240 mm
 */
export function phaseToDisplacementMm(phaseRad: number, wavelengthMm = 240.0): number {
  return (phaseRad * wavelengthMm) / (4 * Math.PI);
}

/**
 * Formats coordinates into standard scientific notation (e.g., 25.7500°N, 92.2500°E)
 */
export function formatCoordinates(lat: number, lon: number): string {
  const latStr = `${Math.abs(lat).toFixed(4)}°${lat >= 0 ? "N" : "S"}`;
  const lonStr = `${Math.abs(lon).toFixed(4)}°${lon >= 0 ? "E" : "W"}`;
  return `${latStr}, ${lonStr}`;
}