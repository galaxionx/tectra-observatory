import { NextResponse } from "next/server";

// Current active granule metadata & data store
let activeGranuleState = {
  isRealData: false,
  granuleId: "NISAR_L2_PR_GUNW_028_012_A_20261002T010722",
  productType: "UNWRAPPED_PHASE_LOS",
  wavelengthCm: 24.0,
  satellite: "NISAR L-Band",
  imageUrl: "/sample-sar-fallback.png", // Fallback local sample
  coordinates: [
    [91.5, 27.2], // NW
    [94.2, 27.2], // NE
    [94.5, 24.6], // SE
    [91.8, 24.6], // SW
  ] as [[number, number], [number, number], [number, number], [number, number]],
  updatedAt: new Date().toISOString(),
};

// GET /api/granules: Frontend polls or fetches the active SAR raster
export async function GET() {
  return NextResponse.json({
    status: "OK",
    granule: activeGranuleState,
  });
}

// POST /api/granules: Kaggle pipeline pushes real compressed rasters here
export async function POST(req: Request) {
  try {
    const contentType = req.headers.get("content-type") || "";

    if (contentType.includes("application/json")) {
      const body = await req.json();

      if (!body.imageBase64 && !body.imageUrl) {
        return NextResponse.json(
          { error: "Missing imageBase64 or imageUrl in payload" },
          { status: 400 }
        );
      }

      activeGranuleState = {
        isRealData: true,
        granuleId: body.granuleId || `NISAR_INGESTED_${Date.now()}`,
        productType: body.productType || "INTERFEROGRAM_PHASE",
        wavelengthCm: body.wavelengthCm || 24.0,
        satellite: body.satellite || "NISAR L-Band",
        imageUrl: body.imageBase64 || body.imageUrl,
        coordinates: body.coordinates || activeGranuleState.coordinates,
        updatedAt: new Date().toISOString(),
      };

      return NextResponse.json({
        success: true,
        message: "Real NISAR Granule raster ingested successfully",
        granuleId: activeGranuleState.granuleId,
      });
    }

    return NextResponse.json({ error: "Unsupported Content-Type" }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}