import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import {
  BarChart3,
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  Eye,
  EyeOff,
  IndianRupee,
  LockKeyhole,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Printer,
  Search,
  ShieldCheck,
  Star,
  Tractor,
  Truck,
  Users,
} from 'lucide-react';
import { computeDashboardMetrics, dateAfter, dayNumber, money, prettyDate, readableError, today } from '../lib/domain';
import type { Booking, Listing, Status } from '../lib/domain';
import { SEED_OWNER_EMAIL } from '../lib/starterCatalog';
import { useStore } from '../lib/Store';
import { useI18n } from '../lib/i18n';
import { openRazorpayCheckout, razorpayConfigured } from '../lib/razorpay';
import { AddressCaptureControl, Avatar, EmptyState, ErrorNotice, Modal } from './Shared';

type DashboardTab = 'overview' | 'requests' | 'equipment';

const HANDOVER_ITEMS = [
  'Equipment condition & tyres inspected together',
  'Fuel level & lubricant check agreed',
  'Safety guards, hitch & PTO verified',
  'Return time & handover location confirmed',
];

function loadChecklist(bookingId: string): boolean[] {
  try {
    const raw = localStorage.getItem(`farmly-handover-${bookingId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length === HANDOVER_ITEMS.length) return parsed;
    }
  } catch {
    /* Ignore storage access issues. */
  }
  return HANDOVER_ITEMS.map(() => false);
}

export function Dashboard({
  onList,
  onEdit,
  onExplore,
  notify,
}: {
  onList: () => void;
  onEdit: (listing: Listing) => void;
  onExplore: () => void;
  notify: (message: string) => void;
}) {
  const {
    user,
    data,
    changeStatus,
    saveListing,
    seedStarterCatalog,
    updateProfile,
    recordBookingPayment,
    submitReview,
  } = useStore();
  const { t } = useI18n();
  const [tab, setTab] = useState<DashboardTab>('overview');
  const [filter, setFilter] = useState('all');
  const [queryText, setQueryText] = useState('');
  const [action, setAction] = useState<{ booking: Booking; status: Status } | null>(null);
  const [handover, setHandover] = useState<Booking | null>(null);
  const [reviewTarget, setReviewTarget] = useState<Booking | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [checklist, setChecklist] = useState<boolean[]>([]);
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(user?.address || '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [payingId, setPayingId] = useState('');
  const [togglingId, setTogglingId] = useState('');

  useEffect(() => {
    setTab('overview');
    setFilter('all');
    setQueryText('');
  }, [user?.role]);

  if (!user) return null;

  const owner = user.role === 'owner';
  const bookings = useMemo(
    () =>
      data.bookings
        .filter(b => (owner ? b.ownerId === user.uid : b.farmerId === user.uid))
        .sort((a, b) => b.createdAt - a.createdAt),
    [data.bookings, owner, user.uid],
  );

  const owned = useMemo(() => data.listings.filter(l => l.ownerId === user.uid), [data.listings, user.uid]);
  const metrics = useMemo(() => computeDashboardMetrics(bookings, owned), [bookings, owned]);

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return bookings
      .filter(b => filter === 'all' || b.status === filter)
      .filter(
        b =>
          !q ||
          `${b.listingTitle} ${b.farmerName} ${b.use} ${b.farmerContact.address}`.toLowerCase().includes(q),
      );
  }, [bookings, filter, queryText]);

  const upcomingDays = useMemo(() => {
    const activeBookings = bookings.filter(b => b.status === 'accepted' || b.status === 'pending');
    return Array.from({ length: 14 }, (_, offset) => {
      const iso = dateAfter(offset);
      const num = dayNumber(iso);
      const acceptedCount = activeBookings.filter(b => b.status === 'accepted' && b.days.includes(num)).length;
      const pendingCount = activeBookings.filter(b => b.status === 'pending' && b.days.includes(num)).length;
      const d = new Date(`${iso}T12:00:00`);
      return {
        iso,
        dayNum: d.getDate(),
        weekday: d.toLocaleDateString('en-IN', { weekday: 'short' }).slice(0, 2),
        acceptedCount,
        pendingCount,
      };
    });
  }, [bookings]);

  const maxMonthlyAmount = Math.max(1000, ...metrics.monthlySeries.map(m => m.amount));
  const attentionQueue = bookings.filter(b => b.status === 'pending' || b.status === 'accepted').slice(0, 3);

  const perform = async (e: FormEvent) => {
    e.preventDefault();
    if (!action) return;
    setBusy(true);
    setError('');
    try {
      await changeStatus(
        action.booking,
        action.status,
        action.status === 'accepted' ? { name: user.name, phone: phone.trim(), address: address.trim() } : undefined,
      );
      notify(`Request ${action.status}.`);
      setAction(null);
    } catch (err) {
      setError(readableError(err));
    } finally {
      setBusy(false);
    }
  };

  const togglePublished = async (listing: Listing) => {
    setTogglingId(listing.id);
    try {
      await saveListing({ ...listing, active: !listing.active });
      notify(listing.active ? `${listing.title} paused from discovery.` : `${listing.title} is now live.`);
    } catch (err) {
      notify(readableError(err));
    } finally {
      setTogglingId('');
    }
  };

  const handlePayClick = async (booking: Booking) => {
    if (!razorpayConfigured) {
      notify('Razorpay Key ID (VITE_RAZORPAY_KEY_ID) is not configured.');
      return;
    }
    setPayingId(booking.id);
    try {
      const result = await openRazorpayCheckout({
        bookingId: booking.id,
        listingTitle: booking.listingTitle,
        amountInr: booking.total,
        farmerName: user.name,
        farmerEmail: user.email,
        farmerPhone: booking.farmerContact.phone,
      });
      await recordBookingPayment(booking, { paymentId: result.paymentId, paidAt: result.paidAt });
      notify(`Payment confirmed (${result.paymentId}).`);
    } catch (err) {
      notify(readableError(err));
    } finally {
      setPayingId('');
    }
  };

  const submitReviewForm = async (e: FormEvent) => {
    e.preventDefault();
    if (!reviewTarget) return;
    setBusy(true);
    setError('');
    try {
      await submitReview(reviewTarget, reviewRating, reviewComment);
      notify('Thank you! Your review is now visible on the equipment listing.');
      setReviewTarget(null);
      setReviewComment('');
      setReviewRating(5);
    } catch (err) {
      setError(readableError(err));
    } finally {
      setBusy(false);
    }
  };

  const openHandover = (booking: Booking) => {
    setChecklist(loadChecklist(booking.id));
    setHandover(booking);
  };

  const toggleCheckItem = (index: number) => {
    if (!handover) return;
    const next = checklist.map((val, idx) => (idx === index ? !val : val));
    setChecklist(next);
    try {
      localStorage.setItem(`farmly-handover-${handover.id}`, JSON.stringify(next));
    } catch {
      /* Ignore storage quota errors. */
    }
  };

  const whatsappUrlFor = (booking: Booking) => {
    const contactPhone = owner ? booking.farmerContact.phone : booking.ownerContact?.phone || '';
    const digits = contactPhone.replace(/[^\d]/g, '');
    const msg = encodeURIComponent(
      `Namaste! Farmly booking update for ${booking.listingTitle} (${prettyDate(booking.start)} - ${prettyDate(booking.end)}, Estimate ${money(booking.total)}).`,
    );
    return digits ? `https://wa.me/${digits}?text=${msg}` : `https://wa.me/?text=${msg}`;
  };

  const renderBookingCard = (booking: Booking) => {
    const hasReviewed = data.reviews.some(r => r.bookingId === booking.id);
    const statusKey = `status_${booking.status}` as const;

    return (
      <article className="request-card" key={booking.id}>
        <div className="request-main">
          <img src={booking.listingImage} alt={booking.listingTitle} />
          <div>
            <div className="badge-row">
              <span className={`status-badge status-${booking.status}`}>{t(statusKey)}</span>
              {booking.paymentStatus === 'paid' && (
                <span className="payment-badge">
                  <ShieldCheck size={12} />
                  {t('paidBadge')}
                </span>
              )}
            </div>
            <h3>{booking.listingTitle}</h3>
            <p>
              <CalendarDays size={15} />
              {prettyDate(booking.start)} – {prettyDate(booking.end)}{' '}
              <span>
                · {booking.days.length} day{booking.days.length > 1 ? 's' : ''}
              </span>
            </p>
            <p>
              {booking.fulfillment === 'delivery' ? <Truck size={15} /> : <MapPin size={15} />}
              {booking.fulfillment === 'delivery' ? 'Delivery requested' : 'Farmer pickup'}
              {owner && <span>· {booking.farmerName}</span>}
            </p>
          </div>
          <strong className="request-total">
            {money(booking.total)}
            <span>
              {booking.paymentStatus === 'paid'
                ? 'paid online'
                : booking.paymentMethod === 'cash_on_pickup'
                  ? 'pay at pickup'
                  : 'rental estimate'}
            </span>
          </strong>
        </div>

        <p className="request-use">“{booking.use}”</p>

        {booking.paymentId && (
          <div className="payment-receipt-line">
            <CreditCard size={14} />
            <span>
              Receipt ID: <code>{booking.paymentId}</code>
            </span>
          </div>
        )}

        {owner && (
          <div className="request-contact">
            <Users size={17} />
            <span>
              <strong>{booking.farmerContact.name}</strong> · {booking.farmerContact.phone}
              <br />
              {booking.farmerContact.address}
            </span>
            {booking.status === 'accepted' && (
              <a
                className="button button-outline button-small whatsapp-btn"
                href={whatsappUrlFor(booking)}
                target="_blank"
                rel="noreferrer"
              >
                <MessageCircle size={14} />
                {t('whatsappShare')}
              </a>
            )}
          </div>
        )}

        {!owner && booking.ownerContact && ['accepted', 'completed'].includes(booking.status) ? (
          <div className="request-contact">
            <Phone size={18} />
            <span>
              <strong>{booking.ownerContact.name}</strong>
              <br />
              {booking.ownerContact.phone} · {booking.ownerContact.address}
            </span>
            <div className="contact-action-group">
              <a
                className="button button-outline button-small"
                href={`tel:${booking.ownerContact.phone.replace(/[^+\d]/g, '')}`}
              >
                Call owner
              </a>
              {booking.status === 'accepted' && (
                <a
                  className="button button-outline button-small whatsapp-btn"
                  href={whatsappUrlFor(booking)}
                  target="_blank"
                  rel="noreferrer"
                >
                  <MessageCircle size={14} />
                  {t('whatsappShare')}
                </a>
              )}
            </div>
          </div>
        ) : (
          !owner &&
          booking.status === 'pending' && (
            <div className="privacy-note">
              <LockKeyhole size={16} />
              Owner contact details unlock after acceptance.
            </div>
          )
        )}

        {booking.status === 'declined' && (
          <p className="notice">This owner couldn’t accept these dates. Find another machine or try a different date.</p>
        )}

        <div className="request-actions">
          {owner && booking.status === 'pending' && (
            <>
              <button
                className="button button-primary button-small"
                onClick={() => {
                  setError('');
                  setPhone(user.phone || '');
                  setAddress(user.address || '');
                  setAction({ booking, status: 'accepted' });
                }}
              >
                Accept request
              </button>
              <button
                className="button button-outline button-small"
                onClick={() => {
                  setError('');
                  setAction({ booking, status: 'declined' });
                }}
              >
                Decline
              </button>
            </>
          )}

          {!owner && booking.status === 'accepted' && booking.paymentStatus === 'unpaid' && (
            <button
              type="button"
              className="button button-yellow button-small"
              disabled={payingId === booking.id}
              onClick={() => void handlePayClick(booking)}
            >
              <CreditCard size={14} />
              {payingId === booking.id ? 'Opening Razorpay…' : t('payWithRazorpay')}
            </button>
          )}

          {['accepted', 'completed'].includes(booking.status) && (
            <button type="button" className="button button-outline button-small" onClick={() => openHandover(booking)}>
              <ClipboardCheck size={14} />
              {t('handoverSheet')}
            </button>
          )}

          {!owner && booking.status === 'completed' && !hasReviewed && (
            <button
              type="button"
              className="button button-primary button-small"
              onClick={() => {
                setError('');
                setReviewRating(5);
                setReviewComment('');
                setReviewTarget(booking);
              }}
            >
              <Star size={14} />
              {t('leaveReview')}
            </button>
          )}

          {!owner && booking.status === 'completed' && hasReviewed && (
            <span className="reviewed-pill">
              <Check size={13} /> Reviewed
            </span>
          )}

          {['pending', 'accepted'].includes(booking.status) && (
            <button
              className="text-button danger"
              onClick={() => {
                setError('');
                setAction({ booking, status: 'cancelled' });
              }}
            >
              Cancel {booking.status === 'accepted' ? 'rental' : 'request'}
            </button>
          )}

          {owner && booking.status === 'accepted' && dayNumber(booking.end) < dayNumber(today()) && (
            <button
              className="button button-primary button-small"
              onClick={() => setAction({ booking, status: 'completed' })}
            >
              Mark completed
            </button>
          )}

          {!owner && ['declined', 'cancelled'].includes(booking.status) && (
            <button className="button button-outline button-small" onClick={onExplore}>
              Find alternatives
            </button>
          )}
        </div>
      </article>
    );
  };

  return (
    <section className="dashboard container" id="dashboard">
      <div className="section-heading">
        <div>
          <span className="eyebrow">
            YOUR FARMING CIRCLE · {owner ? 'EQUIPMENT OWNER PORTAL' : 'FARMER WORKSPACE'}
          </span>
          <h1>{owner ? t('dashOwnerHeading') : t('dashFarmerHeading')}</h1>
          <p>
            {owner
              ? 'Track earnings, schedule handovers, and manage the neighbours relying on your fleet.'
              : 'Monitor upcoming bookings, pay securely via Razorpay, inspect handover details, and review completed rentals.'}
          </p>
        </div>
        <div className="dashboard-head-actions">
          <button className="button button-primary" onClick={owner ? onList : onExplore}>
            {owner ? <Plus size={18} /> : <Tractor size={18} />}
            {owner ? t('listEquipment') : t('navFind')}
          </button>
        </div>
      </div>

      <div className="dashboard-stats">
        <div>
          <span>
            <IndianRupee size={18} />
            {owner ? 'Confirmed earnings' : 'Confirmed rental value'}
          </span>
          <strong>{money(metrics.confirmedValue)}</strong>
          <small>
            {money(metrics.paidValue)} paid online · {money(metrics.pendingValue)} pending
          </small>
        </div>
        <div>
          <span>
            <CalendarDays size={18} />
            Awaiting response
          </span>
          <strong>{metrics.pendingCount}</strong>
          <small>{metrics.pendingCount ? 'Action needed soon' : 'All caught up'}</small>
        </div>
        <div>
          <span>
            <Check size={18} />
            {owner ? 'Active fleet' : 'Accepted rentals'}
          </span>
          <strong>{owner ? `${metrics.activeListingsCount}/${metrics.totalListingsCount}` : metrics.acceptedCount}</strong>
          <small>{owner ? 'Machines live in discovery' : `${metrics.completedCount} completed seasons`}</small>
        </div>
        <div>
          <span>
            <ClipboardList size={18} />
            {owner ? 'Booked machine-days' : 'Total rented days'}
          </span>
          <strong>{metrics.bookedDaysCount}</strong>
          <small>{metrics.totalRequests} total requests</small>
        </div>
      </div>

      <div className="dashboard-tabs" role="tablist" aria-label="Dashboard sections">
        <button
          role="tab"
          aria-selected={tab === 'overview'}
          className={tab === 'overview' ? 'active' : ''}
          onClick={() => setTab('overview')}
        >
          <BarChart3 size={16} />
          {t('tabOverview')}
        </button>
        <button
          role="tab"
          aria-selected={tab === 'requests'}
          className={tab === 'requests' ? 'active' : ''}
          onClick={() => setTab('requests')}
        >
          {owner ? t('tabRequests') : t('tabMyBookings')}
          <span>{bookings.length}</span>
        </button>
        <button
          role="tab"
          aria-selected={tab === 'equipment'}
          className={tab === 'equipment' ? 'active' : ''}
          onClick={() => setTab('equipment')}
        >
          {owner ? t('tabMyEquipment') : t('tabShareMachinery')}
          {owner && <span>{owned.length}</span>}
        </button>
      </div>

      {tab === 'overview' && (
        <div className="dashboard-overview">
          <div className="overview-grid">
            <div className="panel-card">
              <div className="panel-head">
                <div>
                  <span className="eyebrow">6-MONTH ACTIVITY</span>
                  <h2>{owner ? 'Monthly rental earnings' : 'Monthly equipment spend'}</h2>
                </div>
                <strong className="panel-highlight">{money(metrics.confirmedValue)}</strong>
              </div>
              <div className="bar-chart" role="img" aria-label="Monthly rental value bar chart">
                {metrics.monthlySeries.map(bucket => {
                  const pct = Math.max(8, Math.round((bucket.amount / maxMonthlyAmount) * 100));
                  return (
                    <div className="bar-col" key={bucket.key}>
                      <span className="bar-value">{bucket.amount ? money(bucket.amount) : '—'}</span>
                      <div className="bar-track">
                        <div
                          className={`bar-fill ${bucket.amount > 0 ? 'has-value' : ''}`}
                          style={{ height: `${bucket.amount ? pct : 6}%` }}
                          title={`${bucket.label}: ${money(bucket.amount)} (${bucket.count} rentals)`}
                        />
                      </div>
                      <span className="bar-label">{bucket.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="panel-card">
              <div className="panel-head">
                <div>
                  <span className="eyebrow">PIPELINE HEALTH</span>
                  <h2>Request status mix</h2>
                </div>
                <span className="panel-sub">{metrics.totalRequests} total</span>
              </div>
              <div className="breakdown-list">
                {metrics.statusBreakdown.map(item => (
                  <div className="breakdown-row" key={item.status}>
                    <div className="breakdown-meta">
                      <span className={`status-badge status-${item.status}`}>{t(`status_${item.status}`)}</span>
                      <span>
                        {item.count} ({item.percentage}%)
                      </span>
                    </div>
                    <div className="progress-track">
                      <div className={`progress-fill status-${item.status}`} style={{ width: `${item.percentage}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="panel-card schedule-strip-card">
            <div className="panel-head">
              <div>
                <span className="eyebrow">NEXT 14 DAYS AT A GLANCE</span>
                <h2>{owner ? 'Fleet booking schedule' : 'Your upcoming field days'}</h2>
              </div>
              <div className="schedule-legend">
                <span>
                  <i className="dot-accepted" /> Accepted
                </span>
                <span>
                  <i className="dot-pending" /> Pending
                </span>
              </div>
            </div>
            <div className="schedule-strip">
              {upcomingDays.map(day => (
                <div
                  key={day.iso}
                  className={`schedule-day ${day.acceptedCount > 0 ? 'is-accepted' : day.pendingCount > 0 ? 'is-pending' : ''}`}
                >
                  <span className="schedule-weekday">{day.weekday}</span>
                  <strong>{day.dayNum}</strong>
                  <small>
                    {day.acceptedCount > 0
                      ? `${day.acceptedCount} booked`
                      : day.pendingCount > 0
                        ? `${day.pendingCount} req`
                        : 'Open'}
                  </small>
                </div>
              ))}
            </div>
          </div>

          <div className="overview-attention">
            <div className="panel-head">
              <div>
                <span className="eyebrow">ACTION & UPCOMING HANDOVERS</span>
                <h2>Needs your attention</h2>
              </div>
              <button type="button" className="text-button" onClick={() => setTab('requests')}>
                View all requests
              </button>
            </div>
            <div className="booking-list">
              {attentionQueue.length ? (
                attentionQueue.map(renderBookingCard)
              ) : (
                <EmptyState
                  title="Nothing urgent waiting."
                  text={
                    owner
                      ? 'Your active listings are ready for neighbours to discover.'
                      : 'Browse nearby machinery whenever your next field task is ready.'
                  }
                >
                  <button className="button button-outline" onClick={owner ? () => setTab('equipment') : onExplore}>
                    {owner ? 'Manage my equipment' : 'Explore equipment'}
                  </button>
                </EmptyState>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'requests' && (
        <>
          <div className="requests-toolbar">
            <div className="dashboard-search">
              <Search size={16} />
              <input
                type="search"
                aria-label="Search requests"
                value={queryText}
                onChange={e => setQueryText(e.target.value)}
                placeholder="Search by machine, farmer, or purpose…"
              />
            </div>
            <div className="status-filters">
              {(['all', 'pending', 'accepted', 'completed', 'declined', 'cancelled'] as const).map(status => (
                <button className={filter === status ? 'active' : ''} key={status} onClick={() => setFilter(status)}>
                  {status === 'all' ? 'All requests' : t(`status_${status}`)}
                </button>
              ))}
            </div>
          </div>

          <div className="booking-list">
            {filtered.length ? (
              filtered.map(renderBookingCard)
            ) : (
              <EmptyState
                title="Room for your next possibility."
                text={
                  filter === 'all' && !queryText
                    ? 'Your equipment requests will appear here.'
                    : 'No requests match your current filter or search.'
                }
              >
                <button
                  className="button button-outline"
                  onClick={() => {
                    setFilter('all');
                    setQueryText('');
                    if (!bookings.length) onExplore();
                  }}
                >
                  {bookings.length ? 'Clear filters' : 'Explore equipment'}
                </button>
              </EmptyState>
            )}
          </div>
        </>
      )}

      {tab === 'equipment' && (
        <>
          {owner ? (
            <div className="owner-listings">
              {owned.length ? (
                owned.map(listing => {
                  const machineBookings = bookings.filter(b => b.listingId === listing.id);
                  const confirmedRevenue = machineBookings
                    .filter(b => b.status === 'accepted' || b.status === 'completed')
                    .reduce((sum, b) => sum + b.total, 0);
                  const bookedDays = data.schedules[listing.id]?.blockedDays.length || 0;
                  const pendingForMachine = machineBookings.filter(b => b.status === 'pending').length;

                  return (
                    <div className="owner-listing" key={listing.id}>
                      <img src={listing.images[0]} alt={listing.title} />
                      <div className="owner-listing-info">
                        <span className="eyebrow">
                          {listing.category} · {listing.active ? 'Published' : 'Paused'}
                        </span>
                        <h3>{listing.title}</h3>
                        <p>
                          {listing.location} · {money(listing.price)} / day
                        </p>
                        <div className="owner-listing-metrics">
                          <span>{bookedDays} upcoming booked days</span>
                          <span>{money(confirmedRevenue)} confirmed</span>
                          {pendingForMachine > 0 && <span className="metric-alert">{pendingForMachine} pending</span>}
                        </div>
                      </div>
                      <div className="owner-listing-actions">
                        <button
                          type="button"
                          className="button button-outline button-small"
                          disabled={togglingId === listing.id}
                          onClick={() => togglePublished(listing)}
                        >
                          {listing.active ? <EyeOff size={15} /> : <Eye size={15} />}
                          {listing.active ? 'Pause' : 'Publish'}
                        </button>
                        <button className="button button-outline button-small" onClick={() => onEdit(listing)}>
                          <Pencil size={15} />
                          Edit listing
                        </button>
                      </div>
                    </div>
                  );
                })
              ) : (
                <EmptyState
                  title="Something useful is sitting idle."
                  text="List your first piece of equipment and help your community grow."
                >
                  <div className="empty-actions-row">
                    <button className="button button-primary" onClick={onList}>
                      List equipment
                    </button>
                    {user.email.toLowerCase() === SEED_OWNER_EMAIL && (
                      <button
                        type="button"
                        className="button button-outline"
                        disabled={seeding}
                        onClick={async () => {
                          setSeeding(true);
                          try {
                            const count = await seedStarterCatalog();
                            notify(
                              count
                                ? `Added ${count} starter equipment listings to your account.`
                                : 'Starter equipment listings are already in your account.',
                            );
                          } catch (err) {
                            notify(readableError(err));
                          } finally {
                            setSeeding(false);
                          }
                        }}
                      >
                        {seeding ? 'Importing…' : 'Load 6 starter listings'}
                      </button>
                    )}
                  </div>
                </EmptyState>
              )}
            </div>
          ) : (
            <div className="empty-state">
              <span className="empty-icon">
                <Tractor size={32} />
              </span>
              <h3>Have a tractor, pump, or implement sitting idle?</h3>
              <p>
                Switch to the Equipment Owner role to publish machines, set your own daily price, and approve which
                neighbours rent from you.
              </p>
              <button
                type="button"
                className="button button-primary"
                onClick={async () => {
                  try {
                    await updateProfile({ role: 'owner' });
                    notify('Switched to Equipment Owner role.');
                  } catch (err) {
                    notify(readableError(err));
                  }
                }}
              >
                <Plus size={18} />
                Switch to Owner & list equipment
              </button>
            </div>
          )}
        </>
      )}

      {action && (
        <Modal
          title={`${
            action.status === 'accepted'
              ? 'Accept'
              : action.status === 'declined'
                ? 'Decline'
                : action.status === 'completed'
                  ? 'Complete'
                  : 'Cancel'
          } this rental request?`}
          onClose={() => setAction(null)}
        >
          <form className="action-form" onSubmit={perform}>
            <h2>{action.booking.listingTitle}</h2>
            <p>
              {prettyDate(action.booking.start)} – {prettyDate(action.booking.end)} · {money(action.booking.total)}
            </p>
            {action.status === 'accepted' ? (
              <>
                <div className="notice">
                  These dates will be reserved. Your contact details below will be shared privately with the farmer.
                </div>
                <label>
                  Your phone number
                  <input
                    required
                    type="tel"
                    pattern="[+0-9 .\-]{7,20}"
                    maxLength={20}
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                  />
                </label>
                <label>
                  Pickup address / meeting point
                  <textarea
                    required
                    minLength={3}
                    maxLength={200}
                    value={address}
                    onChange={e => setAddress(e.target.value)}
                  />
                </label>
                <AddressCaptureControl
                  label="Detect pickup address"
                  onConfirm={captured => setAddress(captured.pickupAddress)}
                />
              </>
            ) : (
              <p>
                {action.status === 'cancelled'
                  ? 'Any reserved dates will become available again. Coordinate changes with the other party if a rental has already started.'
                  : action.status === 'declined'
                    ? 'The farmer will see that you cannot accept this request.'
                    : 'Confirm that the equipment has been returned and the rental is finished.'}
              </p>
            )}
            <ErrorNotice message={error} />
            <div className="form-footer">
              <button type="button" className="button button-outline" onClick={() => setAction(null)}>
                Go back
              </button>
              <button className="button button-primary" disabled={busy}>
                {busy ? 'Updating…' : 'Confirm'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {reviewTarget && (
        <Modal title={`Rate your rental · ${reviewTarget.listingTitle}`} onClose={() => setReviewTarget(null)}>
          <form className="action-form" onSubmit={submitReviewForm}>
            <h2>Share your experience</h2>
            <p>Your honest rating helps neighbours choose reliable machines and owners.</p>
            <div className="star-picker" role="radiogroup" aria-label="Star rating">
              {[1, 2, 3, 4, 5].map(star => (
                <button
                  key={star}
                  type="button"
                  aria-label={`${star} star${star > 1 ? 's' : ''}`}
                  aria-pressed={reviewRating === star}
                  className={star <= reviewRating ? 'active' : ''}
                  onClick={() => setReviewRating(star)}
                >
                  <Star size={24} fill={star <= reviewRating ? 'currentColor' : 'none'} />
                </button>
              ))}
            </div>
            <label>
              How did the equipment perform?
              <textarea
                required
                minLength={5}
                maxLength={600}
                rows={4}
                value={reviewComment}
                onChange={e => setReviewComment(e.target.value)}
                placeholder="Condition, fuel efficiency, handover timeliness…"
              />
            </label>
            <ErrorNotice message={error} />
            <div className="form-footer">
              <button type="button" className="button button-outline" onClick={() => setReviewTarget(null)}>
                Cancel
              </button>
              <button type="submit" className="button button-primary" disabled={busy}>
                {busy ? 'Publishing…' : 'Submit review'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {handover && (
        <Modal title="Rental handover & inspection sheet" onClose={() => setHandover(null)}>
          <div className="handover-sheet">
            <div className="handover-head">
              <div>
                <span className="eyebrow">DIRECT COMMUNITY AGREEMENT</span>
                <h2>{handover.listingTitle}</h2>
                <p>
                  {prettyDate(handover.start)} – {prettyDate(handover.end)} · {handover.days.length} day
                  {handover.days.length > 1 ? 's' : ''}
                </p>
              </div>
              <span className={`status-badge status-${handover.status}`}>{t(`status_${handover.status}`)}</span>
            </div>

            <div className="handover-grid">
              <div>
                <small>Estimated rental</small>
                <strong>{money(handover.total)}</strong>
                <span>
                  {money(handover.dailyPrice)} / day ·{' '}
                  {handover.paymentStatus === 'paid' ? `Paid (${handover.paymentId})` : 'Pay at pickup / Razorpay'}
                </span>
              </div>
              <div>
                <small>Fulfillment</small>
                <strong>{handover.fulfillment === 'delivery' ? 'Owner delivery' : 'Farmer pickup'}</strong>
                <span>Fuel & operator agreed directly</span>
              </div>
              <div>
                <small>Farmer</small>
                <strong>{handover.farmerContact.name}</strong>
                <span>
                  {handover.farmerContact.phone} · {handover.farmerContact.address}
                </span>
              </div>
              <div>
                <small>Owner</small>
                <strong>{handover.ownerContact?.name || 'Pending'}</strong>
                <span>
                  {handover.ownerContact ? `${handover.ownerContact.phone} · ${handover.ownerContact.address}` : '—'}
                </span>
              </div>
            </div>

            <div className="handover-checklist">
              <strong>
                <CheckCircle2 size={16} />
                Pre-handover walk-through checklist
              </strong>
              {HANDOVER_ITEMS.map((item, idx) => (
                <label className="check-label" key={item}>
                  <input type="checkbox" checked={Boolean(checklist[idx])} onChange={() => toggleCheckItem(idx)} />
                  <span>{item}</span>
                </label>
              ))}
            </div>

            <div className="form-footer">
              <button type="button" className="button button-outline" onClick={() => window.print()}>
                <Printer size={16} />
                Print sheet
              </button>
              <button type="button" className="button button-primary" onClick={() => setHandover(null)}>
                Done
              </button>
            </div>
          </div>
        </Modal>
      )}
    </section>
  );
}

export function Account({ onClose, notify }: { onClose: () => void; notify: (message: string) => void }) {
  const { user, updateProfile, signOut } = useStore();
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(user?.address || '');
  const [role, setRole] = useState(user?.role || 'farmer');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!user) return null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await updateProfile({ role, phone, address });
      notify('Your account is up to date.');
      onClose();
    } catch (err) {
      setError(readableError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="Your Farmly account" onClose={onClose}>
      <form className="account-form" onSubmit={submit}>
        <div className="account-identity">
          <Avatar name={user.name} photo={user.photo} />
          <div>
            <h2>{user.name}</h2>
            <p>{user.email}</p>
            <span className="eyebrow">GOOGLE ACCOUNT</span>
          </div>
        </div>
        <label>I’m here to</label>
        <div className="role-switch">
          <button type="button" className={role === 'farmer' ? 'selected' : ''} onClick={() => setRole('farmer')}>
            <Users size={22} />
            <strong>Rent equipment</strong>
            <span>Farmer</span>
          </button>
          <button type="button" className={role === 'owner' ? 'selected' : ''} onClick={() => setRole('owner')}>
            <Tractor size={22} />
            <strong>Share equipment</strong>
            <span>Equipment owner</span>
          </button>
        </div>
        <p className="fine-print">You can switch roles anytime with the same Google account.</p>
        <label>
          Phone number
          <input
            type="tel"
            pattern="[+0-9 .\-]{7,20}"
            maxLength={20}
            value={phone}
            onChange={e => setPhone(e.target.value)}
            placeholder="+91 98765 43210"
          />
        </label>
        <label>
          Village / pickup address
          <input
            maxLength={200}
            value={address}
            onChange={e => setAddress(e.target.value)}
            placeholder="Village, landmark and district"
          />
        </label>
        <AddressCaptureControl
          label="Auto-detect village / pickup address"
          onConfirm={captured => {
            setAddress(captured.pickupAddress);
            notify('Address confirmed.');
          }}
        />
        <p className="privacy-note">
          <LockKeyhole size={16} />
          These details stay private. You choose when to share them in a rental.
        </p>
        <ErrorNotice message={error} />
        <button className="button button-primary button-full" disabled={busy}>
          {busy ? 'Saving…' : 'Save account'}
        </button>
        <button
          type="button"
          className="text-button signout"
          onClick={async () => {
            try {
              await signOut();
              onClose();
              notify('You’re signed out.');
            } catch (err) {
              setError(readableError(err));
            }
          }}
        >
          Sign out
        </button>
      </form>
    </Modal>
  );
}
