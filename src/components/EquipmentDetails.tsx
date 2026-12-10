import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  BadgeCheck,
  CalendarDays,
  Check,
  CreditCard,
  Heart,
  Leaf,
  MapPin,
  ShieldCheck,
  Star,
  Tractor,
  Truck,
} from 'lucide-react';
import { useStore } from '../lib/Store';
import type { Listing, PaymentMethod } from '../lib/domain';
import {
  dateAfter,
  listingRatingSummary,
  money,
  nextAvailableWindow,
  prettyDate,
  rangeHasBlockedDay,
  readableError,
  rentalDays,
  today,
  validateRental,
} from '../lib/domain';
import { AvailabilityCalendar, AddressCaptureControl, Avatar, ErrorNotice, Modal } from './Shared';

export default function EquipmentDetails({
  listing,
  saved = false,
  onToggleSave,
  onClose,
  onSignIn,
  onRequests,
}: {
  listing: Listing;
  saved?: boolean;
  onToggleSave?: () => void;
  onClose: () => void;
  onSignIn: () => void;
  onRequests: () => void;
}) {
  const { data, user, requestBooking } = useStore();
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [use, setUse] = useState('');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(user?.address || '');
  const [fulfillment, setFulfillment] = useState<'pickup' | 'delivery'>('pickup');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('razorpay');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [image, setImage] = useState(listing.images[0]);

  const blocked = data.schedules[listing.id]?.blockedDays || [];
  const reviews = data.reviews.filter(r => r.listingId === listing.id);
  const ratingSummary = listingRatingSummary(data.reviews, listing.id);

  let count = 0;
  try {
    count = rentalDays(start, end).length;
  } catch {
    /* Dates are not chosen yet. */
  }

  const hasOverlap = rangeHasBlockedDay(start, end, blocked);
  const minAllowedDate = listing.availableFrom > today() ? listing.availableFrom : today();
  const isExpired = listing.availableTo < minAllowedDate;

  const selectDate = (date: string) => {
    setError('');
    if (!start || end || date < start) {
      setStart(date);
      setEnd('');
      return;
    }
    if (rangeHasBlockedDay(start, date, blocked)) {
      setError('Selected range crosses already booked days. Please pick continuous open dates.');
      setStart(date);
      setEnd('');
      return;
    }
    setEnd(date);
  };

  const applyPreset = (durationDays: number) => {
    setError('');
    const windowDates = nextAvailableWindow(listing.availableFrom, listing.availableTo, blocked, durationDays);
    if (!windowDates) {
      setError(`No ${durationDays}-day open window is available in this schedule.`);
      return;
    }
    setStart(windowDates.start);
    setEnd(windowDates.end);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      onSignIn();
      return;
    }
    setError('');
    setBusy(true);
    try {
      validateRental(listing, start, end, blocked);
      await requestBooking(listing, {
        start,
        end,
        use: use.trim(),
        fulfillment,
        paymentMethod,
        farmerContact: { name: user.name, phone: phone.trim(), address: address.trim() },
      });
      setSent(true);
    } catch (err) {
      setError(readableError(err));
    } finally {
      setBusy(false);
    }
  };

  const maxEnd = (() => {
    if (!start) return isExpired ? listing.availableTo : dateAfter(13);
    const d = new Date(`${start}T12:00:00`);
    d.setDate(d.getDate() + 13);
    const max = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return max < listing.availableTo ? max : listing.availableTo;
  })();

  return (
    <Modal title={sent ? 'Your request is on its way' : 'A good fit for your farm'} onClose={onClose} wide>
      {sent ? (
        <div className="success-panel">
          <span>
            <Check size={42} />
          </span>
          <h2>One step closer to growing.</h2>
          <p>
            Your request for <strong>{listing.title}</strong> on {prettyDate(start)}–{prettyDate(end)} has been sent to{' '}
            {listing.ownerName}. You’ll see their contact details once they accept.
          </p>
          <div className="notice">
            Track the owner’s response in My bookings. Once accepted, you can complete payment via Razorpay or pay at
            pickup.
          </div>
          <button className="button button-primary" onClick={onRequests}>
            View my bookings
          </button>
        </div>
      ) : (
        <div className="detail-layout">
          <div className="detail-info">
            <div className="detail-photo-wrap">
              <img className="detail-photo" src={image} alt={listing.title} />
              {onToggleSave && (
                <button
                  type="button"
                  className={`save-button detail-save ${saved ? 'saved' : ''}`}
                  aria-label={`${saved ? 'Unsave' : 'Save'} ${listing.title}`}
                  aria-pressed={saved}
                  onClick={onToggleSave}
                >
                  <Heart size={18} fill={saved ? 'currentColor' : 'none'} />
                </button>
              )}
            </div>
            {listing.images.length > 1 && (
              <div className="photo-thumbnails">
                {listing.images.map(src => (
                  <button key={src} type="button" onClick={() => setImage(src)} aria-label="View equipment photo">
                    <img src={src} alt="Equipment alternate view" />
                  </button>
                ))}
              </div>
            )}
            <div className="detail-heading">
              <span className="eyebrow">{listing.category}</span>
              <h2>{listing.title}</h2>
              <p>
                <MapPin size={16} />
                {listing.location} <span>· {listing.radius} km service area</span>
                {ratingSummary.count > 0 && (
                  <span className="rating-inline">
                    · <Star size={14} fill="currentColor" /> {ratingSummary.average.toFixed(1)} ({ratingSummary.count})
                  </span>
                )}
              </p>
            </div>
            <div className="detail-chips">
              <span>
                <BadgeCheck size={16} />
                {listing.condition} condition
              </span>
              <span>
                <Tractor size={16} />
                {listing.specification}
              </span>
              {listing.delivery && (
                <span>
                  <Truck size={16} />
                  Delivery available
                </span>
              )}
              {listing.operator && (
                <span>
                  <Check size={16} />
                  Operator available
                </span>
              )}
            </div>
            <h3>Ready for a hard day’s work.</h3>
            <p className="description">{listing.description}</p>
            <div className="owner-box">
              <Avatar name={listing.ownerName} photo={listing.ownerPhoto} />
              <div>
                <strong>{listing.ownerName}</strong>
                <span>Google account verified</span>
              </div>
              <ShieldCheck size={24} />
            </div>
            <p className="privacy-note">
              <ShieldCheck size={16} />
              Owner contact details and pickup address are shared privately after your request is accepted. Google sign-in
              confirms account ownership.
            </p>
            <div className="detail-availability">
              <CalendarDays size={20} />
              <div>
                <strong>Rental window</strong>
                <p>
                  {prettyDate(listing.availableFrom)} –{' '}
                  {new Date(`${listing.availableTo}T12:00:00`).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </p>
              </div>
            </div>

            <div className="reviews-box">
              <div className="reviews-head">
                <h3>Verified farmer reviews</h3>
                {ratingSummary.count > 0 && (
                  <span className="rating-pill">
                    <Star size={12} fill="currentColor" />
                    {ratingSummary.average.toFixed(1)} ({ratingSummary.count})
                  </span>
                )}
              </div>
              {reviews.length ? (
                <div className="reviews-list">
                  {reviews.map(review => (
                    <article className="review-item" key={review.id}>
                      <div className="review-top">
                        <strong>{review.farmerName}</strong>
                        <span className="review-stars" aria-label={`${review.rating} out of 5 stars`}>
                          {Array.from({ length: 5 }, (_, i) => (
                            <Star
                              key={i}
                              size={13}
                              fill={i < review.rating ? 'currentColor' : 'none'}
                              className={i < review.rating ? 'star-filled' : 'star-empty'}
                            />
                          ))}
                        </span>
                      </div>
                      <p>{review.comment}</p>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="fine-print">No completed rental reviews yet for this machine.</p>
              )}
            </div>
          </div>

          <form className="booking-form" onSubmit={submit}>
            <div className="booking-price">
              <strong>{money(listing.price)}</strong>
              <span>/ day</span>
              <Leaf size={23} />
            </div>
            <p>Just the days you need. No platform fees.</p>

            {!isExpired && (
              <div className="quick-presets" aria-label="Quick duration presets">
                {[1, 2, 3, 5].map(days => (
                  <button
                    key={days}
                    type="button"
                    className={`preset-pill ${count === days ? 'active' : ''}`}
                    onClick={() => applyPreset(days)}
                  >
                    Next {days} day{days > 1 ? 's' : ''}
                  </button>
                ))}
              </div>
            )}

            <div className="field-row">
              <label>
                Start date
                <input
                  type="date"
                  aria-label="Start date"
                  required
                  disabled={isExpired}
                  value={start}
                  min={minAllowedDate}
                  max={listing.availableTo}
                  onChange={e => {
                    setError('');
                    setStart(e.target.value);
                    if (e.target.value > end) setEnd('');
                  }}
                />
              </label>
              <label>
                End date
                <input
                  type="date"
                  aria-label="End date"
                  required
                  disabled={isExpired}
                  value={end}
                  min={start || minAllowedDate}
                  max={maxEnd}
                  onChange={e => {
                    setError('');
                    setEnd(e.target.value);
                  }}
                />
              </label>
            </div>

            <AvailabilityCalendar
              blockedDays={blocked}
              availableFrom={listing.availableFrom}
              availableTo={listing.availableTo}
              start={start}
              end={end}
              onSelect={selectDate}
            />

            <label>
              How will you use it?
              <textarea
                required
                minLength={10}
                maxLength={700}
                rows={3}
                placeholder="e.g. Preparing 3 acres for sowing…"
                value={use}
                onChange={e => setUse(e.target.value)}
              />
            </label>

            <div className="field-row">
              <label>
                Pickup or delivery
                <select value={fulfillment} onChange={e => setFulfillment(e.target.value as 'pickup' | 'delivery')}>
                  <option value="pickup">I’ll pick it up</option>
                  {listing.delivery && <option value="delivery">Request delivery</option>}
                </select>
              </label>
              <label>
                Payment preference
                <select
                  value={paymentMethod}
                  onChange={e => setPaymentMethod(e.target.value as PaymentMethod)}
                >
                  <option value="razorpay">Razorpay (after accept)</option>
                  <option value="cash_on_pickup">Cash / UPI at pickup</option>
                </select>
              </label>
            </div>

            {user && (
              <>
                <label>
                  Your phone number
                  <input
                    type="tel"
                    autoComplete="tel"
                    required
                    pattern="[+0-9 .\-]{7,20}"
                    maxLength={20}
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                  />
                </label>
                <label>
                  {fulfillment === 'delivery' ? 'Delivery address' : 'Your village / area'}
                  <input
                    required
                    minLength={3}
                    maxLength={200}
                    value={address}
                    onChange={e => setAddress(e.target.value)}
                    placeholder="Village, landmark and district"
                  />
                </label>
                <AddressCaptureControl
                  label="Auto-capture my village / address"
                  onConfirm={captured =>
                    setAddress(fulfillment === 'delivery' ? captured.pickupAddress : captured.villageLabel)
                  }
                />
                <p className="fine-print">
                  Your contact information is shared only with this owner to coordinate your rental.
                </p>
              </>
            )}

            <div className="cost-breakdown">
              <span>
                {count ? `${money(listing.price)} × ${count} day${count > 1 ? 's' : ''}` : 'Choose your dates'}
                <strong>{count ? money(count * listing.price) : '—'}</strong>
              </span>
              <span>
                Platform fee<strong className="text-green">Free</strong>
              </span>
              <span className="total-row">
                Estimated total<strong>{count ? money(count * listing.price) : '—'}</strong>
              </span>
            </div>

            <ErrorNotice
              message={
                error || (hasOverlap ? 'Selected dates overlap a booked period. Choose open calendar dates.' : '')
              }
            />

            <button
              className="button button-primary button-full"
              disabled={busy || isExpired || hasOverlap || user?.uid === listing.ownerId || user?.role === 'owner'}
              type="submit"
            >
              {busy
                ? 'Sending request…'
                : isExpired
                  ? 'Availability window closed'
                  : user?.uid === listing.ownerId
                    ? 'This is your equipment'
                    : user?.role === 'owner'
                      ? 'Switch to farmer to request'
                      : user
                        ? 'Send rental request'
                        : 'Sign in to request'}
            </button>
            <p className="fine-print centered">
              <CreditCard size={12} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 4 }} />
              No payment charged now. Razorpay unlocks only after owner acceptance.
            </p>
          </form>
        </div>
      )}
    </Modal>
  );
}
