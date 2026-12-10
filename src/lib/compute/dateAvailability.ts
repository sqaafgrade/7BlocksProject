// ============================================================
// src/lib/compute/dateAvailability.ts
// Pure calendar availability and booking conflict detection engine
// Zero DOM/React dependencies — 100% unit-testable
// ============================================================

import { BookingStatus, type DateRange, type EquipmentListing, type RentalRequest } from '@/types';

const MS_PER_DAY = 86_400_000;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export interface AvailabilityCheckResult {
  available: boolean;
  conflictReason: string | null;
}

export interface CalendarDayStatus {
  date: string;
  status: 'available' | 'booked' | 'blocked';
}

export function parseIsoDate(iso: string): number {
  if (!ISO_DATE_RE.test(iso)) {
    throw new RangeError(`Invalid ISO date format: ${iso}`);
  }
  const [y, m, d] = iso.split('-').map(Number);
  const utc = Date.UTC(y, m - 1, d);
  const check = new Date(utc);
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) {
    throw new RangeError(`Non-existent calendar date: ${iso}`);
  }
  return utc;
}

export function countRentalDays(startDate: string, endDate: string): number {
  const startMs = parseIsoDate(startDate);
  const endMs = parseIsoDate(endDate);
  if (endMs < startMs) {
    throw new RangeError('End date cannot be earlier than start date.');
  }
  return Math.floor((endMs - startMs) / MS_PER_DAY) + 1;
}

export function rangesOverlap(a: DateRange, b: DateRange): boolean {
  const aStart = parseIsoDate(a.startDate);
  const aEnd = parseIsoDate(a.endDate);
  const bStart = parseIsoDate(b.startDate);
  const bEnd = parseIsoDate(b.endDate);
  if (aEnd < aStart || bEnd < bStart) {
    throw new RangeError('Date range end cannot precede start.');
  }
  return aStart <= bEnd && bStart <= aEnd;
}

export function isEquipmentAvailable(
  listing: EquipmentListing,
  startDate: string,
  endDate: string,
  existingRequests: RentalRequest[] = []
): AvailabilityCheckResult {
  const reqStart = parseIsoDate(startDate);
  const reqEnd = parseIsoDate(endDate);
  if (reqEnd < reqStart) {
    throw new RangeError('End date cannot precede start date.');
  }
  const winStart = parseIsoDate(listing.availableFrom);
  const winEnd = parseIsoDate(listing.availableTo);
  if (reqStart < winStart || reqEnd > winEnd) {
    return { available: false, conflictReason: `Outside listing window (${listing.availableFrom} to ${listing.availableTo}).` };
  }
  const reqRange: DateRange = { startDate, endDate };
  const hasBlocked = listing.blockedDates.some((b) => rangesOverlap(reqRange, b));
  if (hasBlocked) {
    return { available: false, conflictReason: 'Owner marked one or more requested dates unavailable.' };
  }
  const acceptedOverlap = existingRequests.find(
    (r) => r.equipmentId === listing.id && r.status === BookingStatus.Accepted && rangesOverlap(reqRange, r)
  );
  if (acceptedOverlap) {
    return { available: false, conflictReason: `Booked from ${acceptedOverlap.startDate} to ${acceptedOverlap.endDate}.` };
  }
  return { available: true, conflictReason: null };
}

export function buildCalendarDays(
  listing: EquipmentListing,
  startIso: string,
  numDays: number,
  requests: RentalRequest[]
): CalendarDayStatus[] {
  if (!Number.isInteger(numDays) || numDays <= 0 || numDays > 60) {
    throw new RangeError('numDays must be an integer between 1 and 60.');
  }
  const startMs = parseIsoDate(startIso);
  const days: CalendarDayStatus[] = [];
  for (let i = 0; i < numDays; i += 1) {
    const iso = new Date(startMs + i * MS_PER_DAY).toISOString().slice(0, 10);
    const dayRange: DateRange = { startDate: iso, endDate: iso };
    const isBooked = requests.some(
      (r) => r.equipmentId === listing.id && r.status === BookingStatus.Accepted && rangesOverlap(dayRange, r)
    );
    const isBlocked =
      iso < listing.availableFrom ||
      iso > listing.availableTo ||
      listing.blockedDates.some((b) => rangesOverlap(dayRange, b));
    const status = isBooked ? 'booked' : isBlocked ? 'blocked' : 'available';
    days.push({ date: iso, status });
  }
  return days;
}
