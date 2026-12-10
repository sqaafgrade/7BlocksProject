// ============================================================
// src/lib/compute/geoDistance.ts
// Pure Haversine distance, rural travel-time, and service radius checks
// ============================================================

import type { Coordinates, EquipmentListing } from '@/types';

const EARTH_RADIUS_KM = 6371;
const RURAL_ROAD_DETOUR_FACTOR = 1.25;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

function assertValidCoordinates(c: Coordinates): void {
  if (!Number.isFinite(c.lat) || !Number.isFinite(c.lng)) {
    throw new RangeError('Coordinates must be finite numbers.');
  }
  if (c.lat < -90 || c.lat > 90 || c.lng < -180 || c.lng > 180) {
    throw new RangeError('Coordinates out of valid geographic range.');
  }
}

export function haversineDistanceKm(a: Coordinates, b: Coordinates): number {
  assertValidCoordinates(a);
  assertValidCoordinates(b);
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * sinLng * sinLng;
  const dist = 2 * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return Math.round(dist * 10) / 10;
}

export function estimateTravelMinutes(distanceKm: number, avgSpeedKmh = 28): number {
  if (!Number.isFinite(distanceKm) || distanceKm < 0) {
    throw new RangeError('distanceKm must be non-negative.');
  }
  if (!Number.isFinite(avgSpeedKmh) || avgSpeedKmh <= 0) {
    throw new RangeError('avgSpeedKmh must be positive.');
  }
  if (distanceKm === 0) return 0;
  const roadKm = distanceKm * RURAL_ROAD_DETOUR_FACTOR;
  return Math.max(1, Math.round((roadKm / avgSpeedKmh) * 60));
}

export interface ServiceCoverageResult {
  distanceKm: number;
  travelMinutes: number;
  withinRadius: boolean;
}

export function isWithinServiceRadius(
  listing: EquipmentListing,
  farmerCoords: Coordinates
): ServiceCoverageResult {
  const distanceKm = haversineDistanceKm(farmerCoords, listing.coordinates);
  const travelMinutes = estimateTravelMinutes(distanceKm);
  const withinRadius = distanceKm <= listing.serviceRadiusKm;
  return { distanceKm, travelMinutes, withinRadius };
}
