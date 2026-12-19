import { NextResponse } from "next/server";
import { rfc9457Error } from "@/lib/api-key-auth";
import { getDivisions, TOTAL_BD_DISTRICTS, TOTAL_BD_DIVISIONS } from "@/lib/bd-geo";
import { consumeRateLimit, extractClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const GEO_CACHE_CONTROL = "public, s-maxage=3600";
const NO_STORE = "no-store";
const API_VERSION = "2026-12-01";
const GEO_RATE_LIMIT = 60;
const GEO_RATE_WINDOW_SECONDS = 60;
const MAX_FILTER_LENGTH = 80;

function problemResponse(
  status: number,
  title: string,
  detail: string,
  headers: Record<string, string>
): NextResponse {
  return new NextResponse(JSON.stringify(rfc9457Error(status, title, detail)), {
    status,
    headers: {
      "Content-Type": "application/problem+json",
      ...headers,
    },
  });
}

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const ip = extractClientIp(request);
    const rateLimit = await consumeRateLimit(
      `commercial:bd:geo:ip:${ip}`,
      GEO_RATE_LIMIT,
      GEO_RATE_WINDOW_SECONDS
    );

    const rateLimitHeaders: Record<string, string> = {
      "RateLimit-Limit": String(GEO_RATE_LIMIT),
      "RateLimit-Remaining": String(rateLimit.remaining),
      "RateLimit-Reset": String(
        Math.ceil(rateLimit.resetAt.getTime() / 1000)
      ),
      "X-API-Version": API_VERSION,
    };

    if (!rateLimit.allowed) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((rateLimit.resetAt.getTime() - Date.now()) / 1000)
      );
      return problemResponse(
        429,
        "Too Many Requests",
        "Rate limit exceeded. Please retry after the reset window.",
        {
          ...rateLimitHeaders,
          "RateLimit-Remaining": "0",
          "Retry-After": String(retryAfterSeconds),
          "Cache-Control": NO_STORE,
        }
      );
    }

    const url = new URL(request.url);
    const divisionFilter = (url.searchParams.get("division") ?? "").trim();
    const districtFilter = (url.searchParams.get("district") ?? "").trim();

    if (
      divisionFilter.length > MAX_FILTER_LENGTH ||
      districtFilter.length > MAX_FILTER_LENGTH
    ) {
      return problemResponse(
        400,
        "Bad Request",
        `division and district filters must be at most ${MAX_FILTER_LENGTH} characters.`,
        { ...rateLimitHeaders, "Cache-Control": NO_STORE }
      );
    }

    const allDivisions = getDivisions();
    let selectedDivisions = allDivisions;

    if (divisionFilter) {
      const needle = divisionFilter.toLowerCase();
      selectedDivisions = allDivisions.filter(
        (division) =>
          division.name_en.toLowerCase() === needle ||
          division.name_bn.toLowerCase() === needle
      );

      if (selectedDivisions.length === 0) {
        return problemResponse(
          400,
          "Bad Request",
          `Unknown division: ${divisionFilter}`,
          { ...rateLimitHeaders, "Cache-Control": NO_STORE }
        );
      }
    }

    if (districtFilter) {
      const needle = districtFilter.toLowerCase();
      const hasDistrict = selectedDivisions.some((division) =>
        division.districts.some(
          (district) =>
            district.name_en.toLowerCase() === needle ||
            district.name_bn.toLowerCase() === needle
        )
      );

      if (!hasDistrict) {
        return problemResponse(
          400,
          "Bad Request",
          `Unknown district: ${districtFilter}`,
          { ...rateLimitHeaders, "Cache-Control": NO_STORE }
        );
      }

      selectedDivisions = selectedDivisions
        .map((division) => ({
          ...division,
          districts: division.districts.filter(
            (district) =>
              district.name_en.toLowerCase() === needle ||
              district.name_bn.toLowerCase() === needle
          ),
        }))
        .filter((division) => division.districts.length > 0);
    }

    const districts = selectedDivisions.flatMap((division) =>
      division.districts.map((district) => ({
        ...district,
        division: division.name_en,
        divisionNameBn: division.name_bn,
      }))
    );
    const upazilas = districts.flatMap((district) => district.upazilas);

    return NextResponse.json(
      {
        divisions: selectedDivisions,
        districts,
        upazilas,
        meta: {
          totalDivisions: selectedDivisions.length,
          totalDistricts: districts.length,
          totalUpazilas: upazilas.length,
          dataset: {
            divisions: TOTAL_BD_DIVISIONS,
            districts: TOTAL_BD_DISTRICTS,
          },
        },
      },
      {
        headers: {
          ...rateLimitHeaders,
          "Cache-Control": GEO_CACHE_CONTROL,
        },
      }
    );
  } catch (err) {
    console.error("[api/v1/bd/geo] Unexpected failure:", err);
    return problemResponse(
      500,
      "Internal Server Error",
      "Bangladesh geo lookup is temporarily unavailable.",
      { "Cache-Control": NO_STORE, "X-API-Version": API_VERSION }
    );
  }
}
