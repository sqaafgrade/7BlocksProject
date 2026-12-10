import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Cookie,
  GitCompareArrows,
  Globe,
  Heart,
  LocateFixed,
  MapPin,
  ShieldCheck,
  Sprout,
  Star,
  Truck,
  X,
} from 'lucide-react';
import { dayNumber, initials, isoDate, money, readableError, today } from '../lib/domain';
import type { Listing } from '../lib/domain';
import { captureAccurateLocation } from '../lib/geocode';
import type { CapturedLocation } from '../lib/geocode';
import { LANGUAGES, useI18n } from '../lib/i18n';
import type { LangCode } from '../lib/i18n';

export function LanguageMenu({ onChange }: { onChange?: (nativeLabel: string) => void }) {
  const { lang, setLang } = useI18n();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const current = LANGUAGES.find(item => item.code === lang) || LANGUAGES[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div className="lang-dropdown" ref={wrapRef}>
      <button
        type="button"
        className={`lang-trigger ${open ? 'open' : ''}`}
        aria-label="Language"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(v => !v)}
      >
        <Globe size={15} className="lang-globe" />
        <span className="lang-current">{current.nativeLabel}</span>
        <ChevronDown size={14} className="lang-chevron" />
      </button>

      {open && (
        <div className="lang-menu" role="menu" aria-label="Choose language">
          <div className="lang-menu-head">
            <span className="eyebrow">CHOOSE LANGUAGE · 9 LANGUAGES</span>
          </div>
          <div className="lang-menu-list">
            {LANGUAGES.map(item => {
              const active = item.code === lang;
              return (
                <button
                  key={item.code}
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  className={`lang-option ${active ? 'active' : ''}`}
                  onClick={() => {
                    setLang(item.code as LangCode);
                    setOpen(false);
                    onChange?.(item.nativeLabel);
                  }}
                >
                  <span className="lang-option-text">
                    <strong>{item.nativeLabel}</strong>
                    <small>{item.label}</small>
                  </span>
                  {active && (
                    <span className="lang-check">
                      <Check size={14} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function AddressCaptureControl({
  onConfirm,
  label = 'Detect village / pickup address',
}: {
  onConfirm: (location: CapturedLocation) => void;
  label?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState<CapturedLocation | null>(null);

  const detect = async () => {
    setError('');
    setBusy(true);
    try {
      const captured = await captureAccurateLocation();
      setPending(captured);
    } catch (err) {
      setError(readableError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="address-capture">
      <button type="button" className="text-button detect-location-btn" disabled={busy} onClick={() => void detect()}>
        <LocateFixed size={15} />
        {busy ? 'Capturing accurate GPS address…' : label}
      </button>

      {error && <p className="capture-error">{error}</p>}

      {pending && (
        <div className="capture-confirm-card" role="region" aria-label="Confirm detected pickup address">
          <div className="capture-confirm-head">
            <span className="eyebrow">
              {pending.provider === 'google-maps' ? 'GOOGLE MAPS GEOCODED' : 'GPS + MAP DETECTED'}
            </span>
            {pending.accuracyMeters !== undefined && <small>±{pending.accuracyMeters}m</small>}
          </div>
          <p className="capture-village">
            <MapPin size={14} />
            <strong>{pending.villageLabel}</strong>
          </p>
          <p className="capture-full">{pending.pickupAddress}</p>
          <p className="capture-coords">
            Coordinates: {pending.latitude}, {pending.longitude}
          </p>
          <div className="capture-actions">
            <button
              type="button"
              className="button button-primary button-small"
              onClick={() => {
                onConfirm(pending);
                setPending(null);
              }}
            >
              <Check size={14} />
              Confirm address
            </button>
            <button type="button" className="button button-outline button-small" onClick={() => setPending(null)}>
              Discard
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const COOKIE_KEY = 'farmly-cookie-consent';

export function CookieConsent({ onPrivacy }: { onPrivacy: () => void }) {
  const [visible, setVisible] = useState(() => {
    try {
      return !localStorage.getItem(COOKIE_KEY);
    } catch {
      return false;
    }
  });

  if (!visible) return null;

  const choose = (choice: 'all' | 'essential') => {
    try {
      localStorage.setItem(COOKIE_KEY, JSON.stringify({ choice, acceptedAt: Date.now() }));
    } catch {
      /* Ignore storage quota issues. */
    }
    setVisible(false);
  };

  return (
    <aside className="cookie-banner" role="dialog" aria-label="Cookie and local storage consent">
      <div className="cookie-icon">
        <Cookie size={20} />
      </div>
      <div className="cookie-copy">
        <strong>Cookies & local storage on Farmly</strong>
        <p>
          We use essential storage for Google Sign-In, saved machines, and your chosen language.{' '}
          <button type="button" className="cookie-link" onClick={onPrivacy}>
            Read privacy policy
          </button>
        </p>
        <div className="cookie-actions">
          <button type="button" className="button button-primary button-small" onClick={() => choose('all')}>
            Accept all
          </button>
          <button type="button" className="button button-outline button-small" onClick={() => choose('essential')}>
            Essential only
          </button>
        </div>
      </div>
    </aside>
  );
}

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className={`logo ${light ? 'logo-light' : ''}`}>
      <span className="logo-icon">
        <Sprout strokeWidth={1.8} />
      </span>
      farmly<span className="logo-period">.</span>
    </span>
  );
}

export function Avatar({ name, photo, small = false }: { name: string; photo?: string; small?: boolean }) {
  return photo ? (
    <img className={`avatar ${small ? 'avatar-small' : ''}`} src={photo} alt={name} referrerPolicy="no-referrer" />
  ) : (
    <span className={`avatar ${small ? 'avatar-small' : ''}`}>{initials(name)}</span>
  );
}

export function Modal({
  title,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    const previous = document.activeElement as HTMLElement;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const panel = ref.current!;
    panel.focus();
    const keydown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key !== 'Tab') return;
      const items = [
        ...panel.querySelectorAll<HTMLElement>(
          'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]',
        ),
      ].filter(el => el.getClientRects().length);
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && (document.activeElement === last || document.activeElement === panel)) {
        e.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener('keydown', keydown);
    return () => {
      document.body.style.overflow = oldOverflow;
      document.removeEventListener('keydown', keydown);
      previous?.focus();
    };
  }, [onClose]);

  return (
    <div
      className="modal-backdrop"
      onMouseDown={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        tabIndex={-1}
        className={`modal ${wide ? 'modal-wide' : ''}`}
      >
        <div className="modal-top">
          <span id={id}>{title}</span>
          <button className="icon-button" aria-label="Close dialog" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ErrorNotice({ message }: { message: string }) {
  return message ? (
    <div className="form-error" role="alert">
      {message}
    </div>
  ) : null;
}

export function EmptyState({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <Sprout size={32} />
      </span>
      <h3>{title}</h3>
      <p>{text}</p>
      {children}
    </div>
  );
}

export function EquipmentCard({
  listing,
  saved,
  onSave,
  onOpen,
  distance,
  lowData,
  compared = false,
  onCompare,
  rating,
}: {
  listing: Listing;
  saved: boolean;
  onSave: () => void;
  onOpen: () => void;
  distance?: number;
  lowData: boolean;
  compared?: boolean;
  onCompare?: () => void;
  rating?: { average: number; count: number };
}) {
  const { t, categoryLabel } = useI18n();

  return (
    <article className="equipment-card">
      <div className="equipment-image">
        <button className="image-link" onClick={onOpen} aria-label={`View ${listing.title}`}>
          {lowData ? (
            <span className="low-data-art">
              <Sprout size={48} />
              {categoryLabel(listing.category)}
            </span>
          ) : (
            <img
              src={listing.images[0]}
              alt={listing.title}
              loading="lazy"
              decoding="async"
              onError={e => {
                e.currentTarget.src = '/images/tractor.webp';
              }}
            />
          )}
        </button>
        <span className="equipment-tag">
          <span /> {t('availableBadge')}
        </span>
        <button
          className={`save-button ${saved ? 'saved' : ''}`}
          aria-label={`${saved ? 'Unsave' : 'Save'} ${listing.title}`}
          aria-pressed={saved}
          onClick={onSave}
        >
          <Heart size={19} fill={saved ? 'currentColor' : 'none'} />
        </button>
        <span className="image-category">{categoryLabel(listing.category)}</span>
      </div>

      <div className="equipment-body">
        <div className="equipment-location-row">
          <div className="equipment-location">
            <MapPin size={14} />
            {listing.location}
            {distance !== undefined && <span>· {distance} km</span>}
          </div>
          {rating && rating.count > 0 && (
            <span className="rating-pill" title={`${rating.average} out of 5`}>
              <Star size={12} fill="currentColor" />
              {rating.average.toFixed(1)} ({rating.count})
            </span>
          )}
        </div>
        <button className="card-title" onClick={onOpen}>
          <h3>{listing.title}</h3>
        </button>
        <p className="equipment-spec">{listing.specification}</p>
        <div className="equipment-features">
          <span>
            <ShieldCheck size={14} />
            {listing.condition}
          </span>
          {listing.delivery && (
            <span>
              <Truck size={14} />
              {t('delivery')}
            </span>
          )}
          {listing.operator && (
            <span>
              <Check size={14} />
              {t('operator')}
            </span>
          )}
        </div>
        <div className="card-price">
          <div>
            <strong>{money(listing.price)}</strong>
            <span> {t('perDay')}</span>
          </div>
          <div className="card-actions">
            {onCompare && (
              <button
                type="button"
                className={`compare-chip ${compared ? 'active' : ''}`}
                aria-pressed={compared}
                aria-label={`${compared ? 'Remove' : 'Add'} ${listing.title} ${compared ? 'from' : 'to'} comparison`}
                onClick={onCompare}
              >
                <GitCompareArrows size={14} />
                {compared ? t('added') : t('compare')}
              </button>
            )}
            <button className="button button-outline button-small" onClick={onOpen}>
              {t('viewDetails')}
            </button>
          </div>
        </div>
        <div className="card-owner">
          <Avatar small name={listing.ownerName} photo={listing.ownerPhoto} />
          <span>{listing.ownerName}</span>
          <span className="owner-badge" title="Owner signed in with Google">
            Google verified
            <ShieldCheck size={13} />
          </span>
        </div>
      </div>
    </article>
  );
}

export function AvailabilityCalendar({
  blockedDays,
  availableFrom,
  availableTo,
  start,
  end,
  onSelect,
}: {
  blockedDays: number[];
  availableFrom: string;
  availableTo: string;
  start: string;
  end: string;
  onSelect: (date: string) => void;
}) {
  const [month, setMonth] = useState(() => new Date(`${start || today()}T12:00:00`));
  const year = month.getFullYear();
  const m = month.getMonth();
  const length = new Date(year, m + 1, 0).getDate();
  const offset = (new Date(year, m, 1).getDay() + 6) % 7;

  return (
    <div className="calendar">
      <div className="calendar-header">
        <strong>{month.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</strong>
        <div>
          <button
            type="button"
            className="icon-button"
            aria-label="Previous month"
            onClick={() => setMonth(new Date(year, m - 1, 1))}
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            className="icon-button"
            aria-label="Next month"
            onClick={() => setMonth(new Date(year, m + 1, 1))}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
      <div className="calendar-grid">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
          <span key={`day-${i}`} className="calendar-weekday">
            {d}
          </span>
        ))}
        {Array.from({ length: offset }, (_, i) => (
          <span key={`blank-${i}`} />
        ))}
        {Array.from({ length }, (_, i) => {
          const date = isoDate(new Date(year, m, i + 1));
          const booked = blockedDays.includes(dayNumber(date));
          const disabled = booked || date < today() || date < availableFrom || date > availableTo;
          const selected = date === start || date === end;
          const between = start && end && date > start && date < end;
          return (
            <button
              key={date}
              type="button"
              disabled={disabled}
              className={`${selected ? 'selected' : ''} ${between ? 'between' : ''} ${booked ? 'booked' : ''}`}
              aria-label={`${date}${booked ? ', booked' : ''}`}
              aria-pressed={selected}
              onClick={() => onSelect(date)}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
      <div className="calendar-legend">
        <span>
          <i />
          Available
        </span>
        <span>
          <i className="legend-booked" />
          Booked / unavailable
        </span>
      </div>
    </div>
  );
}
