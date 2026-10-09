export const ASSAM_MEGHALAYA_COORDS: [number, number] = [92.25, 25.75]; // [lng, lat]

export const BRAND = {
  void: "#030508",
  obsidian: "#060A10",
  panel: "#0B1018",
  card: "#0E1522",
  cardBorder: "#192233",
  titanium: "#E2E8F0",
  silver: "#8A99AD",
  crimson: "#FF2A36",
  crimsonMuted: "#80121A",
  crimsonGlow: "rgba(255, 42, 54, 0.2)",
  emerald: "#10B981",
  amber: "#F59E0B",
};

export const TILE_ENDPOINTS = {
  ESRI_DARK_GRAY:
    "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
  ESRI_DARK_REFERENCE:
    "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
  ESRI_SATELLITE:
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
};

// Strict, serializable GeoJSON FeatureCollection for Fault Lines
export const TECTONIC_FAULTS_DATA = {
  type: "FeatureCollection" as const,
  features: [
    {
      type: "Feature" as const,
      properties: { name: "Kopili Fault Zone", slip: "2.3 mm/yr", status: "Active Shear" },
      geometry: {
        type: "LineString" as const,
        coordinates: [
          [92.1, 25.1],
          [92.4, 25.6],
          [92.8, 26.2],
          [93.3, 26.9],
        ],
      },
    },
    {
      type: "Feature" as const,
      properties: { name: "Dauki Fault", slip: "4.5 mm/yr", status: "Locked Thrust" },
      geometry: {
        type: "LineString" as const,
        coordinates: [
          [90.1, 25.18],
          [91.2, 25.19],
          [92.3, 25.15],
          [93.5, 25.12],
        ],
      },
    },
    {
      type: "Feature" as const,
      properties: { name: "Oldham Fault (1897 Source)", slip: "Blind Thrust", status: "Locked" },
      geometry: {
        type: "LineString" as const,
        coordinates: [
          [90.5, 25.75],
          [91.3, 25.9],
          [91.8, 25.95],
        ],
      },
    },
    {
      type: "Feature" as const,
      properties: { name: "Main Frontal Thrust (MFT)", slip: "14.2 mm/yr", status: "Megathrust" },
      geometry: {
        type: "LineString" as const,
        coordinates: [
          [89.5, 26.8],
          [91.5, 27.0],
          [93.5, 27.3],
          [95.5, 27.9],
        ],
      },
    },
  ],
};

// Strict, serializable GeoJSON FeatureCollection for 16 GNSS Stations
export const GNSS_STATIONS_DATA = {
  type: "FeatureCollection" as const,
  features: [
    { type: "Feature" as const, properties: { code: "GUWA", ve: 40.12, vn: 34.25 }, geometry: { type: "Point" as const, coordinates: [91.731, 26.154] } },
    { type: "Feature" as const, properties: { code: "SHIL", ve: 39.81, vn: 34.62 }, geometry: { type: "Point" as const, coordinates: [91.883, 25.568] } },
    { type: "Feature" as const, properties: { code: "TEZU", ve: 43.51, vn: 31.84 }, geometry: { type: "Point" as const, coordinates: [96.162, 27.914] } },
    { type: "Feature" as const, properties: { code: "BOMD", ve: 35.24, vn: 31.02 }, geometry: { type: "Point" as const, coordinates: [92.423, 27.264] } },
    { type: "Feature" as const, properties: { code: "ITAN", ve: 41.05, vn: 32.91 }, geometry: { type: "Point" as const, coordinates: [93.612, 27.098] } },
    { type: "Feature" as const, properties: { code: "DIBR", ve: 41.22, vn: 33.54 }, geometry: { type: "Point" as const, coordinates: [94.911, 27.483] } },
    { type: "Feature" as const, properties: { code: "SILC", ve: 38.92, vn: 35.11 }, geometry: { type: "Point" as const, coordinates: [92.802, 24.833] } },
    { type: "Feature" as const, properties: { code: "KOHI", ve: 36.41, vn: 32.12 }, geometry: { type: "Point" as const, coordinates: [94.112, 25.671] } },
    { type: "Feature" as const, properties: { code: "AIZW", ve: 38.20, vn: 36.42 }, geometry: { type: "Point" as const, coordinates: [92.721, 23.732] } },
    { type: "Feature" as const, properties: { code: "AGAR", ve: 40.52, vn: 36.81 }, geometry: { type: "Point" as const, coordinates: [91.282, 23.831] } },
    { type: "Feature" as const, properties: { code: "TURA", ve: 40.81, vn: 35.04 }, geometry: { type: "Point" as const, coordinates: [90.221, 25.512] } },
    { type: "Feature" as const, properties: { code: "LHAS", ve: 42.14, vn: 16.52 }, geometry: { type: "Point" as const, coordinates: [91.104, 29.657] } },
    { type: "Feature" as const, properties: { code: "KATH", ve: 38.62, vn: 24.21 }, geometry: { type: "Point" as const, coordinates: [85.321, 27.702] } },
    { type: "Feature" as const, properties: { code: "GANG", ve: 37.12, vn: 28.54 }, geometry: { type: "Point" as const, coordinates: [88.612, 27.331] } },
    { type: "Feature" as const, properties: { code: "DARJ", ve: 37.84, vn: 30.21 }, geometry: { type: "Point" as const, coordinates: [88.261, 27.042] } },
    { type: "Feature" as const, properties: { code: "LCK4", ve: 39.42, vn: 36.10 }, geometry: { type: "Point" as const, coordinates: [80.954, 26.912] } },
  ],
};