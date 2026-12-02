import { isIP } from "node:net";

import { open, type CityResponse, type Reader } from "maxmind";

import { env } from "../config/env.js";
import { logger } from "../utils/logger.js";

export interface GeoLocation {
  country: string | null;
  countryCode: string | null;
  region: string | null;
  city: string | null;
  timezone: string | null;
  locationSource: string | null;
}

const unavailable: GeoLocation = {
  country: null,
  countryCode: null,
  region: null,
  city: null,
  timezone: null,
  locationSource: null,
};

let readerPromise: Promise<Reader<CityResponse>> | undefined;

async function getReader(): Promise<Reader<CityResponse>> {
  if (!env.GEOIP_DATABASE_PATH) {
    throw new Error("GEOIP_DATABASE_PATH is not configured");
  }
  if (!readerPromise) {
    readerPromise = open<CityResponse>(env.GEOIP_DATABASE_PATH).catch((error: unknown) => {
      readerPromise = undefined;
      throw error;
    });
  }
  return readerPromise;
}

export async function lookupGeoLocation(ip: string | undefined): Promise<GeoLocation> {
  if (!env.GEOIP_DATABASE_PATH || !ip || isIP(ip) === 0) return unavailable;

  try {
    const record = (await getReader()).get(ip);
    if (!record) return unavailable;
    const country = record.country?.names?.en ?? null;
    const countryCode = record.country?.iso_code ?? null;
    const region = record.subdivisions?.[0]?.names?.en ?? null;
    const city = record.city?.names?.en ?? null;
    const timezone = record.location?.time_zone ?? null;
    const hasLocation = country !== null || region !== null || city !== null;

    return {
      country,
      countryCode,
      region,
      city,
      timezone,
      locationSource: hasLocation ? "maxmind-city-database" : null,
    };
  } catch (error) {
    logger.warn(
      { errorType: error instanceof Error ? error.name : "UnknownError" },
      "GeoIP lookup unavailable",
    );
    return unavailable;
  }
}
