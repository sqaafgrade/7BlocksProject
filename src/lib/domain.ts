export const CATEGORIES = [
  'All equipment',
  'Tractors',
  'Harvesters',
  'Seed drills',
  'Water pumps',
  'Implements',
] as const;

export type Category = Exclude<(typeof CATEGORIES)[number], 'All equipment'>;
export type Role = 'farmer' | 'owner';
export type Status = 'pending' | 'accepted' | 'declined' | 'cancelled' | 'completed';
export type PaymentStatus = 'unpaid' | 'paid';
export type PaymentMethod = 'cash_on_pickup' | 'razorpay';
export type NotificationType =
  | 'new_order'
  | 'order_accepted'
  | 'order_rejected'
  | 'order_cancelled'
  | 'order_completed'
  | 'payment_received';

export interface Profile {
  uid: string;
  name: string;
  email: string;
  photo: string;
  role: Role;
  phone: string;
  address: string;
}

export interface Listing {
  id: string;
  ownerId: string;
  ownerName: string;
  ownerPhoto: string;
  title: string;
  category: Category;
  description: string;
  images: string[];
  price: number;
  location: string;
  latitude: number;
  longitude: number;
  radius: number;
  condition: 'Excellent' | 'Good' | 'Fair';
  specification: string;
  availableFrom: string;
  availableTo: string;
  delivery: boolean;
  operator: boolean;
  active: boolean;
  createdAt: number;
}

export interface Contact {
  name: string;
  phone: string;
  address: string;
}

export interface Booking {
  id: string;
  listingId: string;
  listingTitle: string;
  listingImage: string;
  ownerId: string;
  farmerId: string;
  farmerName: string;
  farmerEmail: string;
  start: string;
  end: string;
  days: number[];
  use: string;
  fulfillment: 'pickup' | 'delivery';
  dailyPrice: number;
  total: number;
  status: Status;
  farmerContact: Contact;
  ownerContact: Contact | null;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  paymentId: string;
  paidAt: number;
  createdAt: number;
}

export interface Schedule {
  blockedDays: number[];
  lastBookingId: string;
  lastAction: string;
}

export interface Review {
  id: string;
  bookingId: string;
  listingId: string;
  ownerId: string;
  farmerId: string;
  farmerName: string;
  rating: number;
  comment: string;
  createdAt: number;
}

export interface AppNotification {
  id: string;
  recipientId: string;
  senderId: string;
  bookingId: string;
  type: NotificationType;
  title: string;
  body: string;
  createdAt: number;
  read: boolean;
}

export interface Snapshot {
  listings: Listing[];
  bookings: Booking[];
  schedules: Record<string, Schedule>;
  reviews: Review[];
  notifications: AppNotification[];
}

export const DAY_MS = 86_400_000;

export const isoDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export const today = () => isoDate(new Date());

export const dateAfter = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return isoDate(d);
};

export const dayNumber = (date: string) => Math.floor(Date.parse(`${date}T00:00:00Z`) / DAY_MS);

export function rentalDays(start: string, end: string): number[] {
  const first = dayNumber(start);
  const last = dayNumber(end);
  const count = last - first + 1;
  if (!Number.isFinite(count) || count < 1 || count > 14) {
    throw new Error('Choose a rental of 1 to 14 days.');
  }
  return Array.from({ length: count }, (_, i) => first + i);
}

export function rangeHasBlockedDay(start: string, end: string, blockedDays: number[]): boolean {
  if (!start || !end || end < start) return false;
  try {
    return rentalDays(start, end).some(day => blockedDays.includes(day));
  } catch {
    return false;
  }
}

export function nextAvailableWindow(
  availableFrom: string,
  availableTo: string,
  blockedDays: number[],
  durationDays: number,
): { start: string; end: string } | null {
  const floor = availableFrom > today() ? availableFrom : today();
  const minDay = dayNumber(floor);
  const maxDay = dayNumber(availableTo);
  if (!Number.isFinite(minDay) || !Number.isFinite(maxDay) || maxDay < minDay) return null;

  for (let startDay = minDay; startDay + durationDays - 1 <= maxDay; startDay++) {
    let valid = true;
    for (let offset = 0; offset < durationDays; offset++) {
      if (blockedDays.includes(startDay + offset)) {
        valid = false;
        break;
      }
    }
    if (valid) {
      const startDate = new Date(startDay * DAY_MS);
      const endDate = new Date((startDay + durationDays - 1) * DAY_MS);
      return {
        start: startDate.toISOString().slice(0, 10),
        end: endDate.toISOString().slice(0, 10),
      };
    }
  }
  return null;
}

export const money = (amount: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);

export const prettyDate = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

export const initials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .map(n => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

export function distanceKm(a: [number, number], b: [number, number]) {
  const rad = (n: number) => (n * Math.PI) / 180;
  const h =
    Math.sin(rad(b[0] - a[0]) / 2) ** 2 +
    Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(rad(b[1] - a[1]) / 2) ** 2;
  return Math.round(6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)) * 10) / 10;
}

export function validateRental(listing: Listing, start: string, end: string, blocked: number[]) {
  const days = rentalDays(start, end);
  if (!listing.active) throw new Error('This equipment is no longer listed.');
  if (start < today()) throw new Error('Please select today or a future date.');
  if (start < listing.availableFrom || end > listing.availableTo) {
    throw new Error('Your dates are outside the owner’s availability.');
  }
  if (days.some(d => blocked.includes(d))) {
    throw new Error('Some of these dates are already booked. Please choose other dates.');
  }
  return days;
}

export function listingRatingSummary(reviews: Review[], listingId: string): { average: number; count: number } {
  const matched = reviews.filter(r => r.listingId === listingId);
  if (!matched.length) return { average: 0, count: 0 };
  const total = matched.reduce((sum, r) => sum + r.rating, 0);
  return {
    average: Math.round((total / matched.length) * 10) / 10,
    count: matched.length,
  };
}

export function readableError(error: unknown) {
  const message = error instanceof Error ? error.message : 'Something went wrong. Please try again.';
  if (message.includes('popup-closed')) return 'Sign-in was closed. You can try again whenever you’re ready.';
  if (message.includes('unauthorized-domain')) {
    return 'Add this website’s domain in Firebase Authentication → Settings → Authorized domains.';
  }
  if (message.includes('permission-denied')) {
    return 'Access was denied. Check that your Firebase security rules are deployed and you are signed in.';
  }
  if (message.includes('unavailable') || message.includes('network-request-failed')) {
    return 'You’re offline. Reconnect to save changes or request equipment.';
  }
  if (message.includes('popup-blocked')) return 'Allow the Google sign-in popup in your browser, then try again.';
  return message;
}

export interface MonthlyBucket {
  key: string;
  label: string;
  amount: number;
  count: number;
}

export interface DashboardMetrics {
  totalRequests: number;
  pendingCount: number;
  acceptedCount: number;
  completedCount: number;
  declinedOrCancelledCount: number;
  confirmedValue: number;
  paidValue: number;
  pendingValue: number;
  bookedDaysCount: number;
  activeListingsCount: number;
  totalListingsCount: number;
  monthlySeries: MonthlyBucket[];
  statusBreakdown: { status: Status; count: number; percentage: number }[];
}

export function computeDashboardMetrics(
  bookings: Booking[],
  ownedListings: Listing[],
  referenceDate: Date = new Date(),
): DashboardMetrics {
  const pending = bookings.filter(b => b.status === 'pending');
  const accepted = bookings.filter(b => b.status === 'accepted');
  const completed = bookings.filter(b => b.status === 'completed');
  const declinedOrCancelled = bookings.filter(b => b.status === 'declined' || b.status === 'cancelled');
  const confirmed = [...accepted, ...completed];

  const confirmedValue = confirmed.reduce((sum, b) => sum + b.total, 0);
  const paidValue = confirmed.filter(b => b.paymentStatus === 'paid').reduce((sum, b) => sum + b.total, 0);
  const pendingValue = pending.reduce((sum, b) => sum + b.total, 0);
  const bookedDaysCount = confirmed.reduce((sum, b) => sum + b.days.length, 0);

  const buckets: MonthlyBucket[] = [];
  for (let offset = 5; offset >= 0; offset--) {
    const d = new Date(referenceDate.getFullYear(), referenceDate.getMonth() - offset, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-IN', { month: 'short' });
    buckets.push({ key, label, amount: 0, count: 0 });
  }

  for (const booking of confirmed) {
    const monthKey = booking.start.slice(0, 7);
    const bucket = buckets.find(b => b.key === monthKey);
    if (bucket) {
      bucket.amount += booking.total;
      bucket.count += 1;
    }
  }

  const total = bookings.length || 1;
  const statuses: Status[] = ['accepted', 'pending', 'completed', 'declined', 'cancelled'];
  const statusBreakdown = statuses.map(status => {
    const count = bookings.filter(b => b.status === status).length;
    return { status, count, percentage: Math.round((count / total) * 100) };
  });

  return {
    totalRequests: bookings.length,
    pendingCount: pending.length,
    acceptedCount: accepted.length,
    completedCount: completed.length,
    declinedOrCancelledCount: declinedOrCancelled.length,
    confirmedValue,
    paidValue,
    pendingValue,
    bookedDaysCount,
    activeListingsCount: ownedListings.filter(l => l.active).length,
    totalListingsCount: ownedListings.length,
    monthlySeries: buckets,
    statusBreakdown,
  };
}
