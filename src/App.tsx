import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  BadgeCheck,
  Bell,
  CalendarDays,
  Check,
  ChevronDown,
  CircleHelp,
  ClipboardList,
  Heart,
  LayoutGrid,
  Leaf,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Menu,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sprout,
  Tractor,
  Truck,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { StoreProvider, useStore } from './lib/Store';
import { useI18n } from './lib/i18n';
import { CATEGORIES, dayNumber, distanceKm, listingRatingSummary, money, readableError } from './lib/domain';
import type { Listing } from './lib/domain';
import { Avatar, CookieConsent, EmptyState, EquipmentCard, LanguageMenu, Logo, Modal } from './components/Shared';
import Auth from './components/Auth';
import EquipmentDetails from './components/EquipmentDetails';
import ListingEditor from './components/ListingEditor';
import { Account, Dashboard } from './components/Dashboard';
import {
  CommunityStories,
  CompareModal,
  CompareTray,
  FaqSection,
  LocalRadarMap,
} from './components/LandingSections';

type Page = 'explore' | 'saved' | 'bookings';
type ViewMode = 'grid' | 'map';

const categoryIcons: LucideIcon[] = [Sprout, Tractor, Tractor, Leaf, Truck, SlidersHorizontal];

const pageFromHash = (): Page =>
  location.hash === '#saved' ? 'saved' : location.hash === '#bookings' ? 'bookings' : 'explore';

function Farmly() {
  const {
    data,
    user,
    loading,
    error,
    notifications,
    clearError,
    updateProfile,
    markAllNotificationsRead,
    clearNotifications,
  } = useStore();
  const { t, categoryLabel } = useI18n();

  const [page, setPage] = useState<Page>(pageFromHash);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [authOpen, setAuthOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [details, setDetails] = useState<Listing | null>(null);
  const [editor, setEditor] = useState<Listing | 'new' | null>(null);
  const [info, setInfo] = useState<'trust' | 'privacy' | 'terms' | 'help' | 'credits' | null>(null);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [toast, setToast] = useState('');
  const [online, setOnline] = useState(navigator.onLine);
  const [category, setCategory] = useState<string>('All equipment');
  const [area, setArea] = useState('');
  const [searchDate, setSearchDate] = useState('');
  const [term, setTerm] = useState('');
  const [sort, setSort] = useState('recommended');
  const [radius, setRadius] = useState('any');
  const [deliveryOnly, setDeliveryOnly] = useState(false);
  const [operatorOnly, setOperatorOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState<'any' | '1000' | '2000'>('any');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [coords, setCoords] = useState<[number, number] | null>(null);
  const [lowData, setLowData] = useState(() => localStorage.getItem('farmly-low-data') === 'true');
  const [saved, setSaved] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('farmly-saved') || '[]');
    } catch {
      return [];
    }
  });
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 5500);
  }, []);

  const closeDetails = useCallback(() => setDetails(null), []);
  const closeAuth = useCallback(() => setAuthOpen(false), []);
  const closeAccount = useCallback(() => setAccountOpen(false), []);
  const closeEditor = useCallback(() => setEditor(null), []);
  const closeCompare = useCallback(() => setCompareOpen(false), []);
  const closeNotif = useCallback(() => setNotifOpen(false), []);

  const navigate = (next: Page, anchor?: string) => {
    setPage(next);
    setMobileMenu(false);
    location.hash = anchor || (next === 'explore' ? 'equipment' : next);
    requestAnimationFrame(() => {
      if (next === 'bookings' || next === 'saved') {
        window.scrollTo({ top: 0, behavior: 'auto' });
        return;
      }
      document
        .getElementById(anchor || 'equipment')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  useEffect(() => {
    const handler = () => setPage(pageFromHash());
    window.addEventListener('hashchange', handler);
    return () => window.removeEventListener('hashchange', handler);
  }, []);

  useEffect(() => {
    const handler = () => setOnline(navigator.onLine);
    window.addEventListener('online', handler);
    window.addEventListener('offline', handler);
    return () => {
      window.removeEventListener('online', handler);
      window.removeEventListener('offline', handler);
    };
  }, []);

  useEffect(() => {
    if (!mobileMenu) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileMenu(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mobileMenu]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      entries =>
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        }),
      { threshold: 0.08 },
    );
    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, [page, category, loading, data.listings.length]);

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    [],
  );

  const toggleSave = (id: string) => {
    const next = saved.includes(id) ? saved.filter(s => s !== id) : [...saved, id];
    localStorage.setItem('farmly-saved', JSON.stringify(next));
    setSaved(next);
    notify(next.includes(id) ? 'Saved for your next season.' : 'Equipment removed from saved.');
  };

  const toggleCompare = (id: string) => {
    if (compareIds.includes(id)) {
      setCompareIds(compareIds.filter(item => item !== id));
      return;
    }
    if (compareIds.length >= 3) {
      notify('You can compare up to 3 machines side by side.');
      return;
    }
    setCompareIds([...compareIds, id]);
  };

  const listEquipment = async () => {
    if (!user) {
      setAuthOpen(true);
      return;
    }
    if (user.role !== 'owner') {
      try {
        await updateProfile({ role: 'owner' });
      } catch (e) {
        notify(readableError(e));
        return;
      }
    }
    setEditor('new');
  };

  const locate = () => {
    if (!navigator.geolocation) {
      notify('This browser doesn’t support location. Search by village or district instead.');
      return;
    }
    notify('Finding equipment near you…');
    navigator.geolocation.getCurrentPosition(
      pos => {
        setCoords([pos.coords.latitude, pos.coords.longitude]);
        setArea('');
        if (radius === 'any') setRadius('50');
        notify('Location updated. Distances are approximate straight-line estimates.');
      },
      () => notify('Location was unavailable. You can search by village or district.'),
      { timeout: 12000, maximumAge: 300000 },
    );
  };

  const search = (e: FormEvent) => {
    e.preventDefault();
    navigate('explore');
  };

  const listings = useMemo(
    () =>
      data.listings
        .filter(l => l.active && (page !== 'saved' || saved.includes(l.id)))
        .filter(l => category === 'All equipment' || l.category === category)
        .filter(
          l =>
            !term ||
            `${l.title} ${l.category} ${l.specification} ${l.location}`.toLowerCase().includes(term.toLowerCase()),
        )
        .filter(l => !area || l.location.toLowerCase().includes(area.split(',')[0].trim().toLowerCase()))
        .filter(l => !deliveryOnly || l.delivery)
        .filter(l => !operatorOnly || l.operator)
        .filter(l => maxPrice === 'any' || l.price <= Number(maxPrice))
        .filter(
          l =>
            radius === 'any' ||
            !coords ||
            distanceKm(coords, [l.latitude, l.longitude]) <= Number(radius),
        )
        .filter(
          l =>
            !searchDate ||
            (searchDate >= l.availableFrom &&
              searchDate <= l.availableTo &&
              !(data.schedules[l.id]?.blockedDays || []).includes(dayNumber(searchDate))),
        )
        .sort((a, b) =>
          sort === 'price-low'
            ? a.price - b.price
            : sort === 'price-high'
              ? b.price - a.price
              : sort === 'nearest' && coords
                ? distanceKm(coords, [a.latitude, a.longitude]) - distanceKm(coords, [b.latitude, b.longitude])
                : 0,
        ),
    [
      area,
      category,
      coords,
      data.listings,
      data.schedules,
      deliveryOnly,
      maxPrice,
      operatorOnly,
      page,
      radius,
      saved,
      searchDate,
      sort,
      term,
    ],
  );

  const compareItems = useMemo(
    () => data.listings.filter(l => compareIds.includes(l.id)),
    [compareIds, data.listings],
  );

  const activeListings = useMemo(() => data.listings.filter(l => l.active), [data.listings]);
  const avgDailyRate = useMemo(() => {
    if (!activeListings.length) return 0;
    return Math.round(activeListings.reduce((sum, l) => sum + l.price, 0) / activeListings.length);
  }, [activeListings]);

  const reset = () => {
    setCategory('All equipment');
    setArea('');
    setSearchDate('');
    setTerm('');
    setRadius('any');
    setDeliveryOnly(false);
    setOperatorOnly(false);
    setMaxPrice('any');
  };

  const pendingCount = user
    ? data.bookings.filter(
        b => b.status === 'pending' && (user.role === 'owner' ? b.ownerId === user.uid : b.farmerId === user.uid),
      ).length
    : 0;

  const unreadNotifCount = notifications.filter(n => !n.read).length;

  const activeFilterCount =
    (deliveryOnly ? 1 : 0) +
    (operatorOnly ? 1 : 0) +
    (maxPrice !== 'any' ? 1 : 0) +
    (radius !== 'any' ? 1 : 0) +
    (term ? 1 : 0);

  return (
    <div className={lowData ? 'app low-data' : 'app'}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <div className="topbar">
        <div className="container">
          <span>
            <Leaf size={13} /> {t('tagline')}
          </span>
          <div className="topbar-right">
            <button onClick={() => setInfo('trust')}>
              {t('liveBanner')}
              <span className="topbar-pill">GROW LOCAL</span>
            </button>
          </div>
        </div>
      </div>

      <header className="header">
        {mobileMenu && (
          <div className="mobile-nav-backdrop" aria-hidden="true" onClick={() => setMobileMenu(false)} />
        )}
        <div className="container header-inner">
          <a
            href="#"
            aria-label="Farmly home"
            onClick={() => {
              setPage('explore');
              setMobileMenu(false);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <Logo />
          </a>

          <nav className={mobileMenu ? 'desktop-nav mobile-open' : 'desktop-nav'} aria-label="Main navigation">
            <button className={page === 'explore' ? 'active' : ''} onClick={() => navigate('explore')}>
              {t('navFind')}
            </button>
            <button onClick={() => navigate('explore', 'how-it-works')}>{t('navHow')}</button>
            <button className={page === 'saved' ? 'active' : ''} onClick={() => navigate('saved')}>
              {t('navSaved')}
              {saved.length > 0 && <span className="nav-count">{saved.length}</span>}
            </button>
            <button
              className={page === 'bookings' ? 'active' : ''}
              onClick={() => {
                if (!user) setAuthOpen(true);
                else navigate('bookings');
              }}
            >
              {user?.role === 'owner' ? t('navDashboard') : t('navBookings')}
              {pendingCount > 0 && <span className="nav-count">{pendingCount}</span>}
            </button>
          </nav>

          <div className="header-actions">
            <LanguageMenu onChange={label => notify(`Language set to ${label}`)} />

            <button
              type="button"
              className="icon-button notif-button"
              aria-label={t('notifications')}
              onClick={() => {
                setNotifOpen(true);
                markAllNotificationsRead();
              }}
            >
              <Bell size={18} />
              {unreadNotifCount > 0 && <span className="notif-dot">{unreadNotifCount}</span>}
            </button>

            <button className="button button-outline list-nav" onClick={listEquipment}>
              <Plus size={17} />
              {t('listEquipment')}
            </button>

            {user ? (
              <button className="user-button" aria-label="Open account" onClick={() => setAccountOpen(true)}>
                <Avatar name={user.name} photo={user.photo} small />
                <span>{user.name.split(' ')[0]}</span>
                <ChevronDown size={14} />
              </button>
            ) : (
              <button className="button button-primary sign-in" onClick={() => setAuthOpen(true)}>
                {t('signIn')} <Users size={16} />
              </button>
            )}

            <button
              className="icon-button mobile-menu-toggle"
              aria-expanded={mobileMenu}
              aria-label="Toggle menu"
              onClick={() => setMobileMenu(!mobileMenu)}
            >
              {mobileMenu ? <X size={23} /> : <Menu size={23} />}
            </button>
          </div>
        </div>
      </header>

      {!online && (
        <div className="offline-banner" role="status">
          <WifiOff size={16} />
          You’re offline. You can browse loaded equipment; reconnect to save or book.
        </div>
      )}

      {error && (
        <div className="global-error container" role="alert">
          <span>{error}</span>
          <button className="icon-button" onClick={clearError} aria-label="Dismiss error">
            <X size={18} />
          </button>
        </div>
      )}

      <main id="main">
        {page === 'explore' && (
          <>
            <section className="hero">
              <div className="hero-photo" />
              <div className="hero-grain" />
              <div className="hero-inner container">
                <div className="hero-copy">
                  <span className="hero-eyebrow">
                    <span className="eyebrow-dot" />
                    {t('heroEyebrow')}
                  </span>
                  <h1>
                    {t('heroTitle1')}
                    <br />
                    <span>{t('heroTitle2')}</span>
                    <svg className="hero-underline" viewBox="0 0 450 20" aria-hidden="true">
                      <path d="M4 13C107 0 286-2 445 10M44 19C188 5 317 8 391 15" />
                    </svg>
                  </h1>
                  <p>{t('heroSubtitle')}</p>
                  <div className="hero-bottom">
                    <button className="button button-yellow" onClick={() => navigate('explore')}>
                      <Search size={18} />
                      {t('heroCta')}
                    </button>
                    <span>
                      <ShieldCheck size={18} />
                      {t('heroTrust').split('\n')[0]}
                      <br />
                      {t('heroTrust').split('\n')[1] || 'Shared trust.'}
                    </span>
                  </div>
                </div>
                <div className="hero-seal">
                  <Sprout size={35} />
                  <span>BETTER TOGETHER</span>
                  <strong>
                    From our farms,
                    <br />
                    for our farmers.
                  </strong>
                </div>
                <div className="hero-note">
                  <span className="hero-note-icon">
                    <Tractor size={24} />
                  </span>
                  <div>
                    Big plans. Small commitments.
                    <strong>Rent for a day. Grow for a season.</strong>
                  </div>
                </div>
                <span className="hero-caption">GOOD EQUIPMENT. GREAT NEIGHBOURS.</span>
              </div>
            </section>

            <div className="search-wrap container">
              <form className="hero-search" onSubmit={search}>
                <label>
                  <span>
                    <Tractor size={16} />
                    {t('searchNeed')}
                  </span>
                  <select value={category} onChange={e => setCategory(e.target.value)} aria-label="Equipment type">
                    {CATEGORIES.map(c => (
                      <option key={c} value={c}>
                        {categoryLabel(c)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>
                    <MapPin size={16} />
                    {t('searchWhere')}
                  </span>
                  <div className="location-input">
                    <input
                      value={area}
                      onChange={e => setArea(e.target.value)}
                      placeholder="Village or district, e.g. Pune"
                      aria-label="Village or district"
                    />
                    <button
                      className="icon-button"
                      type="button"
                      aria-label="Use my location"
                      title="Use my location"
                      onClick={locate}
                    >
                      <LocateFixed size={18} />
                    </button>
                  </div>
                </label>
                <label>
                  <span>
                    <CalendarDays size={16} />
                    {t('searchWhen')}
                  </span>
                  <input
                    type="date"
                    value={searchDate}
                    aria-label="Filter by available date"
                    onChange={e => setSearchDate(e.target.value)}
                  />
                </label>
                <button className="button button-primary search-button">
                  <Search size={19} />
                  {t('searchBtn')}
                </button>
              </form>

              <div className="search-footnote">
                <span>
                  <BadgeCheck size={14} />
                  No buying. No middlemen. Just neighbours.
                </span>
                <span>
                  <Leaf size={14} />
                  Better use of what we already have.
                </span>
              </div>
            </div>

            <section className="impact-bar container reveal" aria-label="Community marketplace highlights">
              <div>
                <strong>{activeListings.length}</strong>
                <span>Active local machines</span>
              </div>
              <div>
                <strong>{avgDailyRate ? money(avgDailyRate) : '—'}</strong>
                <span>Avg. daily estimate</span>
              </div>
              <div>
                <strong>0%</strong>
                <span>Platform commission</span>
              </div>
              <div>
                <strong>9 languages</strong>
                <span>Regional Indian access</span>
              </div>
            </section>
          </>
        )}

        {page !== 'bookings' && (
          <section className={`discovery container ${page === 'saved' ? 'saved-discovery' : ''}`} id="equipment">
            <div className="section-heading reveal">
              <div>
                <span className="eyebrow">
                  {page === 'saved' ? 'KEPT FOR A GOOD SEASON' : t('discoveryEyebrow')}
                </span>
                <h2>
                  {page === 'saved' ? (
                    t('savedTitle')
                  ) : (
                    <>
                      {t('discoveryTitle1')} <span>{t('discoveryTitle2')}</span>
                    </>
                  )}
                </h2>
                <p>{page === 'saved' ? t('savedSub') : t('discoverySub')}</p>
              </div>
              <span className="local-marker">
                <MapPin size={16} />
                {area || 'Your farming community'}
                <span className="marker-dot" />
              </span>
            </div>

            <div className="category-tabs" aria-label="Equipment categories">
              {CATEGORIES.map((c, i) => {
                const Icon = categoryIcons[i];
                return (
                  <button
                    key={c}
                    className={category === c ? 'active' : ''}
                    aria-pressed={category === c}
                    onClick={() => setCategory(c)}
                  >
                    <Icon size={19} />
                    {categoryLabel(c)}
                  </button>
                );
              })}
            </div>

            {page === 'explore' && (
              <div className="quick-chips" aria-label="Quick filters">
                <button
                  type="button"
                  className={`quick-chip ${maxPrice === '1000' ? 'active' : ''}`}
                  onClick={() => setMaxPrice(maxPrice === '1000' ? 'any' : '1000')}
                >
                  Under ₹1,000/day
                </button>
                <button
                  type="button"
                  className={`quick-chip ${operatorOnly ? 'active' : ''}`}
                  onClick={() => setOperatorOnly(!operatorOnly)}
                >
                  With operator
                </button>
                <button
                  type="button"
                  className={`quick-chip ${deliveryOnly ? 'active' : ''}`}
                  onClick={() => setDeliveryOnly(!deliveryOnly)}
                >
                  Delivery available
                </button>
                {activeFilterCount > 0 && (
                  <button type="button" className="quick-chip clear" onClick={reset}>
                    {t('clearAll')}
                  </button>
                )}
              </div>
            )}

            <div className="equipment-toolbar">
              <div>
                <span className="result-count">
                  <strong>{loading ? '…' : listings.length}</strong> machine
                  {listings.length === 1 ? '' : 's'} to put to work
                </span>
              </div>

              <div className="toolbar-controls">
                <div className="view-switch" role="group" aria-label="Display mode">
                  <button
                    type="button"
                    className={viewMode === 'grid' ? 'active' : ''}
                    aria-pressed={viewMode === 'grid'}
                    onClick={() => setViewMode('grid')}
                  >
                    <LayoutGrid size={15} />
                    {t('viewGrid')}
                  </button>
                  <button
                    type="button"
                    className={viewMode === 'map' ? 'active' : ''}
                    aria-pressed={viewMode === 'map'}
                    onClick={() => {
                      if (!coords) setCoords([18.5204, 73.8567]);
                      setViewMode('map');
                    }}
                  >
                    <MapIcon size={15} />
                    {t('viewMap')}
                  </button>
                </div>

                <button
                  className={`filter-button ${filtersOpen ? 'active' : ''}`}
                  aria-expanded={filtersOpen}
                  onClick={() => setFiltersOpen(!filtersOpen)}
                >
                  <SlidersHorizontal size={16} />
                  {t('filters')}
                  {activeFilterCount > 0 && <span className="filter-count">({activeFilterCount})</span>}
                </button>

                <select aria-label="Sort equipment" value={sort} onChange={e => setSort(e.target.value)}>
                  <option value="recommended">Recommended</option>
                  <option value="price-low">Price: low to high</option>
                  <option value="price-high">Price: high to low</option>
                  {coords && <option value="nearest">Nearest first</option>}
                </select>
              </div>
            </div>

            {filtersOpen && (
              <div className="filter-panel">
                <label>
                  Search name or specification
                  <input
                    value={term}
                    onChange={e => setTerm(e.target.value)}
                    placeholder="e.g. John Deere, 55 HP"
                  />
                </label>
                <label>
                  Distance {coords && <small>from your location</small>}
                  <select
                    value={radius}
                    onChange={e => {
                      setRadius(e.target.value);
                      if (!coords && e.target.value !== 'any') locate();
                    }}
                  >
                    <option value="any">Any distance</option>
                    {[5, 10, 25, 50, 100].map(n => (
                      <option key={n} value={n}>
                        Within {n} km
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Max daily budget
                  <select value={maxPrice} onChange={e => setMaxPrice(e.target.value as 'any' | '1000' | '2000')}>
                    <option value="any">Any budget</option>
                    <option value="1000">Up to ₹1,000 / day</option>
                    <option value="2000">Up to ₹2,000 / day</option>
                  </select>
                </label>
                <div className="filter-checks">
                  <label className="check-label">
                    <input
                      type="checkbox"
                      checked={deliveryOnly}
                      onChange={e => setDeliveryOnly(e.target.checked)}
                    />
                    Delivery available
                  </label>
                  <label className="check-label">
                    <input
                      type="checkbox"
                      checked={operatorOnly}
                      onChange={e => setOperatorOnly(e.target.checked)}
                    />
                    Operator available
                  </label>
                </div>
                <button className="text-button" onClick={reset}>
                  Clear filters
                </button>
              </div>
            )}

            {loading ? (
              <div className="equipment-grid">
                {[1, 2, 3].map(i => (
                  <div key={i} className="skeleton-card">
                    <span />
                    <span />
                    <span />
                  </div>
                ))}
              </div>
            ) : listings.length ? (
              viewMode === 'map' && coords ? (
                <LocalRadarMap
                  listings={listings}
                  center={coords}
                  lowData={lowData}
                  onSelectListing={setDetails}
                />
              ) : (
                <div className="equipment-grid">
                  {listings.map(l => (
                    <EquipmentCard
                      key={l.id}
                      listing={l}
                      saved={saved.includes(l.id)}
                      onSave={() => toggleSave(l.id)}
                      onOpen={() => setDetails(l)}
                      distance={coords ? distanceKm(coords, [l.latitude, l.longitude]) : undefined}
                      lowData={lowData}
                      compared={compareIds.includes(l.id)}
                      onCompare={() => toggleCompare(l.id)}
                      rating={listingRatingSummary(data.reviews, l.id)}
                    />
                  ))}
                </div>
              )
            ) : (
              <EmptyState
                title={page === 'saved' ? 'Keep something good for later.' : 'Let’s find a better fit.'}
                text={
                  page === 'saved'
                    ? 'Tap the heart on equipment you like. Your saved machines will be here.'
                    : data.listings.length
                      ? 'Try a nearby village, a wider distance or different dates.'
                      : 'Sign in with Google and list the first piece of equipment in your community.'
                }
              >
                <button
                  className="button button-primary"
                  onClick={() => {
                    reset();
                    if (page === 'saved') navigate('explore');
                    else if (!data.listings.length) void listEquipment();
                  }}
                >
                  {page === 'saved'
                    ? 'Explore equipment'
                    : data.listings.length
                      ? 'Clear filters'
                      : 'List your equipment'}
                </button>
              </EmptyState>
            )}

            <div className="discovery-bottom">
              <span>
                <ShieldCheck size={17} />
                Clear prices. Real availability. Verified reviews.
              </span>
              <button className="text-button" onClick={() => setInfo('trust')}>
                A little more about trust <CircleHelp size={16} />
              </button>
            </div>
          </section>
        )}

        {page === 'bookings' &&
          (user ? (
            <Dashboard
              onList={() => void listEquipment()}
              onEdit={setEditor}
              onExplore={() => navigate('explore')}
              notify={notify}
            />
          ) : (
            <div className="container">
              <EmptyState
                title="Your farming circle is waiting."
                text="Sign in to see your rental requests and equipment."
              >
                <button className="button button-primary" onClick={() => setAuthOpen(true)}>
                  {t('signIn')}
                </button>
              </EmptyState>
            </div>
          ))}

        {page === 'explore' && (
          <>
            <section className="how-section" id="how-it-works">
              <div className="container">
                <div className="section-heading reveal">
                  <div>
                    <span className="eyebrow">LESS HASSLE. MORE HARVEST.</span>
                    <h2>
                      A good neighbour is <span>all it takes.</span>
                    </h2>
                    <p>From finding your machine to getting out in the field.</p>
                  </div>
                  <span className="handwritten">
                    Simple as sow, grow, harvest.
                    <Sprout size={24} />
                  </span>
                </div>
                <div className="how-grid">
                  {[
                    {
                      Icon: Search,
                      title: 'Find your right fit',
                      body: 'Explore equipment in your area. Compare daily prices, verified reviews and available dates.',
                      tag: 'LOCAL DISCOVERY',
                    },
                    {
                      Icon: CalendarDays,
                      title: 'Pick your days',
                      body: 'Tell the owner when you need it and what’s on your to-do list. Send a request in a few taps.',
                      tag: 'FLEXIBLE RENTALS',
                    },
                    {
                      Icon: Tractor,
                      title: 'Get growing',
                      body: 'Once accepted, pay via Razorpay or at pickup, inspect via handover sheet, and start working.',
                      tag: 'DIRECT CONNECTIONS',
                    },
                  ].map(({ Icon, title, body, tag }) => (
                    <article className="how-card reveal" key={title}>
                      <span className="how-icon">
                        <Icon size={29} strokeWidth={1.5} />
                      </span>
                      <span className="how-tag">{tag}</span>
                      <h3>{title}</h3>
                      <p>{body}</p>
                    </article>
                  ))}
                </div>
              </div>
            </section>

            <CommunityStories
              lowData={lowData}
              onExplore={() => navigate('explore')}
              onList={() => void listEquipment()}
            />

            <section className="owner-cta container reveal">
              <div className="cta-pattern" />
              <div className="cta-icon">
                <Tractor size={66} strokeWidth={1.1} />
                <Sprout size={35} />
              </div>
              <div className="cta-copy">
                <span className="eyebrow">YOUR EQUIPMENT CAN DO MORE.</span>
                <h2>
                  Let it work.
                  <br />
                  Let your community grow.
                </h2>
                <p>
                  Turn the days your equipment sits idle into something useful.
                  <br className="desktop-break" /> Share it with a neighbour. Make a little extra along the way.
                </p>
                <div className="cta-checks">
                  <span>
                    <Check size={15} />
                    Free to list
                  </span>
                  <span>
                    <Check size={15} />
                    Your price, your terms
                  </span>
                  <span>
                    <Check size={15} />
                    You choose who rents
                  </span>
                </div>
              </div>
              <div className="cta-action">
                <button className="button button-yellow" onClick={listEquipment}>
                  <Plus size={18} />
                  List your equipment
                </button>
                <span>A good day to grow together.</span>
              </div>
            </section>

            <FaqSection />

            <section className="trust-strip container reveal">
              <div>
                <ShieldCheck size={26} />
                <span>
                  <strong>Trust, with transparency</strong>
                  <small>Google Sign-In only. Verified rental reviews.</small>
                </span>
              </div>
              <div>
                <Users size={26} />
                <span>
                  <strong>Neighbours, connected</strong>
                  <small>Direct WhatsApp & phone handover after acceptance.</small>
                </span>
              </div>
              <div>
                <Leaf size={26} />
                <span>
                  <strong>Built for Bharat</strong>
                  <small>Razorpay ready & available in 9 Indian languages.</small>
                </span>
              </div>
            </section>
          </>
        )}
      </main>

      <footer className="footer">
        <div className="container footer-main">
          <div>
            <a href="#" onClick={() => setPage('explore')} aria-label="Farmly home">
              <Logo light />
            </a>
            <p>
              Good equipment. Great neighbours.
              <br />A better season, together.
            </p>
            <span className="made-with">
              <Sprout size={14} />
              Made for the people who grow our world.
            </span>
          </div>
          <div>
            <strong>Find your way</strong>
            <button onClick={() => navigate('explore')}>{t('navFind')}</button>
            <button onClick={listEquipment}>{t('listEquipment')}</button>
            <button onClick={() => navigate('explore', 'how-it-works')}>{t('navHow')}</button>
          </div>
          <div>
            <strong>A little peace of mind</strong>
            <button onClick={() => setInfo('trust')}>{t('trust')}</button>
            <button onClick={() => setInfo('help')}>{t('help')}</button>
            <button onClick={() => setInfo('terms')}>{t('terms')}</button>
            <button onClick={() => setInfo('privacy')}>{t('privacy')}</button>
          </div>
          <div className="footer-note">
            <Leaf size={28} />
            <strong>
              Rooted in local.
              <br />
              Growing together.
            </strong>
            <button
              className="low-data-toggle"
              aria-pressed={lowData}
              onClick={() => {
                localStorage.setItem('farmly-low-data', String(!lowData));
                setLowData(!lowData);
                notify(!lowData ? 'Data saver is on. Listing and hero images are hidden.' : 'Data saver is off.');
              }}
            >
              {lowData ? <WifiOff size={15} /> : <Wifi size={15} />}
              {t('dataSaver')} {lowData ? 'on' : 'off'}
            </button>
          </div>
        </div>
        <div className="container footer-bottom">
          <span>© {new Date().getFullYear()} Farmly. A little sharing. A lot of growing.</span>
          <div>
            <button onClick={() => setInfo('credits')}>{t('photoCredits')}</button>
            <span>
              Built with care <Leaf size={12} />
            </span>
          </div>
        </div>
      </footer>

      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        <button className={page === 'explore' ? 'active' : ''} onClick={() => navigate('explore')}>
          <Search size={21} />
          <span>Explore</span>
        </button>
        <button className={page === 'saved' ? 'active' : ''} onClick={() => navigate('saved')}>
          <Heart size={21} />
          <span>{t('navSaved')}</span>
        </button>
        <button onClick={listEquipment}>
          <span className="mobile-add">
            <Plus size={22} />
          </span>
          <span>List</span>
        </button>
        <button
          className={page === 'bookings' ? 'active' : ''}
          onClick={() => (user ? navigate('bookings') : setAuthOpen(true))}
        >
          <ClipboardList size={21} />
          <span>Bookings</span>
        </button>
        <button onClick={() => (user ? setAccountOpen(true) : setAuthOpen(true))}>
          <Users size={21} />
          <span>{user ? 'Account' : t('signIn')}</span>
        </button>
      </nav>

      {page !== 'bookings' && (
        <CompareTray
          items={compareItems}
          onClear={() => setCompareIds([])}
          onCompare={() => setCompareOpen(true)}
        />
      )}

      <CookieConsent onPrivacy={() => setInfo('privacy')} />

      {toast && (
        <div className="toast" role="status">
          <Check size={17} />
          <span>{toast}</span>
          <button onClick={() => setToast('')} aria-label="Dismiss notification">
            <X size={16} />
          </button>
        </div>
      )}

      {authOpen && <Auth onClose={closeAuth} />}
      {accountOpen && <Account onClose={closeAccount} notify={notify} />}

      {notifOpen && (
        <Modal title={t('notifications')} onClose={closeNotif}>
          <div className="notif-panel">
            {notifications.length ? (
              <>
                <div className="notif-list">
                  {notifications.map(item => (
                    <div className="notif-item" key={item.id}>
                      <strong>{item.title}</strong>
                      <p>{item.body}</p>
                      <small>
                        {new Date(item.createdAt).toLocaleTimeString('en-IN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </small>
                    </div>
                  ))}
                </div>
                <div className="form-footer">
                  <button type="button" className="button button-outline" onClick={clearNotifications}>
                    {t('clearAll')}
                  </button>
                  <button type="button" className="button button-primary" onClick={closeNotif}>
                    Done
                  </button>
                </div>
              </>
            ) : (
              <EmptyState title={t('notifications')} text={t('noNotifications')} />
            )}
          </div>
        </Modal>
      )}

      {compareOpen && compareItems.length > 0 && (
        <CompareModal
          items={compareItems}
          center={coords}
          onRemove={id => {
            const next = compareIds.filter(item => item !== id);
            setCompareIds(next);
            if (!next.length) setCompareOpen(false);
          }}
          onOpenListing={setDetails}
          onClose={closeCompare}
        />
      )}

      {details && (
        <EquipmentDetails
          key={details.id}
          listing={data.listings.find(l => l.id === details.id) || details}
          saved={saved.includes(details.id)}
          onToggleSave={() => toggleSave(details.id)}
          onClose={closeDetails}
          onSignIn={() => {
            setDetails(null);
            setAuthOpen(true);
          }}
          onRequests={() => {
            setDetails(null);
            navigate('bookings');
          }}
        />
      )}

      {editor && (
        <ListingEditor
          listing={editor === 'new' ? undefined : editor}
          onClose={closeEditor}
          onSaved={() => {
            setEditor(null);
            navigate('bookings');
            notify('Equipment saved. A new possibility for your community.');
          }}
        />
      )}

      {info && (
        <Modal
          title={
            info === 'trust'
              ? 'A community built on clear expectations'
              : info === 'privacy'
                ? 'Your privacy, in plain language'
                : info === 'terms'
                  ? 'Terms of service & cancellation policy'
                  : info === 'credits'
                    ? 'The people behind our photographs'
                    : 'A little help for your next rental'
          }
          onClose={() => setInfo(null)}
        >
          <div className="info-content">
            {info === 'trust' ? (
              <>
                <ShieldCheck size={38} />
                <h2>Trust grows with transparency.</h2>
                <p>
                  Live members sign in exclusively with Google. Only farmers with completed rentals can publish a
                  verified rating and review on an equipment listing.
                </p>
                <h3>Meet, check, then get growing.</h3>
                <p>
                  Inspect the equipment together using the built-in Handover Sheet before pickup. Agree on fuel,
                  operator fees, delivery, damage responsibility and return time directly with the owner.
                </p>
                <h3>Contact details stay private.</h3>
                <p>
                  Only you and the owner can read your rental request. The owner’s phone number and pickup address
                  unlock when the owner accepts.
                </p>
              </>
            ) : info === 'terms' ? (
              <>
                <h2>Fair terms for farmers and owners.</h2>
                <h3>1. Booking & Availability</h3>
                <p>
                  Sending a request does not lock equipment dates. Dates are reserved only after the owner accepts the
                  request. Rentals are between 1 and 14 consecutive days.
                </p>
                <h3>2. Cancellation & Schedule Release</h3>
                <p>
                  Pending requests can be cancelled freely by either party at any time. Cancelling an accepted rental
                  immediately frees the reserved dates on the calendar; coordinate any advance Razorpay refund directly
                  with the owner or operator support.
                </p>
                <h3>3. Payments & Fuel</h3>
                <p>
                  Farmers may choose Razorpay online payment after acceptance or direct Cash/UPI at pickup. Fuel,
                  operator charges, and transport beyond the agreed service radius are settled directly unless noted.
                </p>
                <h3>4. Equipment Care & Handover</h3>
                <p>
                  Both parties must complete the pre-handover walk-through checklist at pickup and return the machine in
                  the agreed condition. Farmly acts as a discovery and coordination platform and does not directly own or
                  insure machinery.
                </p>
              </>
            ) : info === 'privacy' ? (
              <>
                <h2>Only what helps you connect.</h2>
                <p>
                  With Google Sign-In, Farmly stores your name, email, account photo and selected role in Firebase
                  Firestore. Listing names, equipment photos, village and approximate map coordinates are public.
                </p>
                <p>
                  Listing photos are compressed in your browser and stored in Supabase Storage (free public bucket) when
                  configured. Avoid including private documents or exact home addresses in public photos.
                </p>
                <p>
                  Online payments are processed via Razorpay Checkout; Farmly stores only the Razorpay Payment ID,
                  method, and timestamp on the booking record—never card numbers or UPI PINs.
                </p>
                <p>
                  Language preference, saved equipment and data saver settings are stored locally in your browser.
                </p>
              </>
            ) : info === 'help' ? (
              <>
                <h2>From first hello to the field.</h2>
                <h3>Can I pay online with Razorpay?</h3>
                <p>
                  Yes. Once an owner accepts your booking request, a “Pay with Razorpay” button unlocks in your
                  dashboard so you never pay for declined requests.
                </p>
                <h3>What happens if dates overlap?</h3>
                <p>
                  Once a request is accepted, the dates are reserved. Other requests for those days cannot be accepted.
                  Cancelling an accepted rental releases those dates.
                </p>
                <h3>How do I leave a review?</h3>
                <p>
                  After a rental is marked completed, open My bookings in your dashboard and click “Rate & review” to
                  share a 1–5 star review.
                </p>
                <h3>Can I be both a farmer and an owner?</h3>
                <p>
                  Yes. Open your Farmly account anytime to switch between Farmer and Equipment Owner roles using the
                  same Google account.
                </p>
              </>
            ) : (
              <>
                <h2>A view of the work we share.</h2>
                <p>Equipment photos on listings are uploaded and maintained by their respective owners.</p>
                <p>
                  Photography from{' '}
                  <a href="https://www.pexels.com" target="_blank" rel="noreferrer">
                    Pexels
                  </a>
                  , including David Brown, Andreas Berget, Alex Rusin and Ayşe İpek.
                </p>
                <p>
                  Seed drill photograph by{' '}
                  <a
                    href="https://commons.wikimedia.org/wiki/File:Vaderstad_Rapid_RDA400_Seed_Drill.jpg"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Vauxford
                  </a>
                  ; pump photograph by{' '}
                  <a
                    href="https://commons.wikimedia.org/wiki/File:Water_pumping_machine.jpg"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Anniwinner
                  </a>
                  . Licensed under{' '}
                  <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">
                    CC BY-SA 4.0
                  </a>
                  ; displayed cropped to fit cards.
                </p>
              </>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Farmly />
    </StoreProvider>
  );
}
