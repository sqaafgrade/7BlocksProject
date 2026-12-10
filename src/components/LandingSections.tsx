import { useState } from 'react';
import {
  BadgeCheck,
  Check,
  ChevronDown,
  GitCompareArrows,
  Leaf,
  MapPin,
  Quote,
  ShieldCheck,
  Sprout,
  Tractor,
  Truck,
  X,
} from 'lucide-react';
import { distanceKm, money, prettyDate } from '../lib/domain';
import type { Listing } from '../lib/domain';
import { Modal } from './Shared';

export function LocalRadarMap({
  listings,
  center,
  lowData,
  onSelectListing,
}: {
  listings: Listing[];
  center: [number, number];
  lowData: boolean;
  onSelectListing: (listing: Listing) => void;
}) {
  const [selectedId, setSelectedId] = useState<string>(listings[0]?.id || '');

  const withDistance = listings.map(item => ({
    item,
    km: distanceKm(center, [item.latitude, item.longitude]),
  }));

  const maxKm = Math.max(30, ...withDistance.map(d => d.km * 1.15));
  const selected = withDistance.find(d => d.item.id === selectedId) || withDistance[0];

  // Project lat/lng offsets into SVG coordinates (viewBox 0 0 420 320, center 210, 160)
  const plotPoint = (lat: number, lng: number) => {
    const dLat = (lat - center[0]) * 111;
    const dLng = (lng - center[1]) * 111 * Math.cos((center[0] * Math.PI) / 180);
    const radiusPx = 128;
    const scale = radiusPx / maxKm;
    const x = Math.max(28, Math.min(392, 210 + dLng * scale));
    const y = Math.max(28, Math.min(292, 160 - dLat * scale));
    return { x, y };
  };

  return (
    <div className="radar-panel" aria-label="Interactive local area equipment map">
      <div className="radar-canvas-wrap">
        <div className="radar-head">
          <div>
            <span className="eyebrow">LOCAL AREA PROXIMITY RADAR</span>
            <h3>
              {listings.length} machine{listings.length === 1 ? '' : 's'} within reach
            </h3>
          </div>
          <span className="radar-center-pill">
            <MapPin size={14} />
            Your area
          </span>
        </div>

        <svg className="radar-svg" viewBox="0 0 420 320" role="img" aria-label="Equipment proximity map">
          <defs>
            <radialGradient id="radarGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#6f9458" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#6f9458" stopOpacity="0.02" />
            </radialGradient>
          </defs>
          <circle cx="210" cy="160" r="128" fill="url(#radarGlow)" stroke="#d3dec7" strokeDasharray="4 4" />
          <circle cx="210" cy="160" r="85" fill="none" stroke="#dce5d2" strokeDasharray="3 4" />
          <circle cx="210" cy="160" r="42" fill="none" stroke="#e4ebdc" />
          <line x1="210" y1="24" x2="210" y2="296" stroke="#e8eee0" />
          <line x1="74" y1="160" x2="346" y2="160" stroke="#e8eee0" />

          <text x="215" y="122" className="radar-ring-label">
            {Math.round(maxKm * 0.33)} km
          </text>
          <text x="215" y="79" className="radar-ring-label">
            {Math.round(maxKm * 0.66)} km
          </text>
          <text x="215" y="37" className="radar-ring-label">
            {Math.round(maxKm)} km
          </text>

          {/* Center Pin */}
          <circle cx="210" cy="160" r="8" fill="#234b35" stroke="#fff" strokeWidth="2.5" />
          <text x="210" y="179" textAnchor="middle" className="radar-you-label">
            You
          </text>

          {withDistance.map(({ item }) => {
            const { x, y } = plotPoint(item.latitude, item.longitude);
            const active = selected?.item.id === item.id;
            return (
              <g key={item.id} className="radar-pin-group">
                {active && (
                  <>
                    <line x1="210" y1="160" x2={x} y2={y} stroke="#4e7942" strokeWidth="1.5" strokeDasharray="3 3" />
                    <circle cx={x} cy={y} r="14" fill="#f3d873" fillOpacity="0.45" />
                  </>
                )}
                <circle
                  cx={x}
                  cy={y}
                  r={active ? 8 : 6}
                  fill={active ? '#173c29' : '#5f8648'}
                  stroke="#fff"
                  strokeWidth="2"
                  tabIndex={0}
                  role="button"
                  aria-label={`Select ${item.title} in ${item.location}`}
                  onClick={() => setSelectedId(item.id)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedId(item.id);
                    }
                  }}
                />
                <text x={x} y={y - 11} textAnchor="middle" className={`radar-pin-label ${active ? 'active' : ''}`}>
                  {item.title.split(' ').slice(0, 2).join(' ')}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {selected && (
        <div className="radar-detail-card">
          <div className="radar-detail-media">
            {lowData ? (
              <span className="low-data-art">
                <Sprout size={36} />
                {selected.item.category}
              </span>
            ) : (
              <img src={selected.item.images[0]} alt={selected.item.title} />
            )}
            <span className="image-category">{selected.item.category}</span>
          </div>
          <div className="radar-detail-body">
            <div className="equipment-location">
              <MapPin size={14} />
              {selected.item.location} <span>· {selected.km} km away</span>
            </div>
            <h3>{selected.item.title}</h3>
            <p className="equipment-spec">{selected.item.specification}</p>
            <div className="equipment-features">
              <span>
                <ShieldCheck size={14} />
                {selected.item.condition}
              </span>
              {selected.item.delivery && (
                <span>
                  <Truck size={14} />
                  Delivery
                </span>
              )}
              {selected.item.operator && (
                <span>
                  <Check size={14} />
                  Operator
                </span>
              )}
            </div>
            <div className="radar-detail-footer">
              <div>
                <strong>{money(selected.item.price)}</strong>
                <span> / day</span>
              </div>
              <button className="button button-primary button-small" onClick={() => onSelectListing(selected.item)}>
                Inspect & request
              </button>
            </div>
          </div>

          <div className="radar-quick-list" aria-label="Nearby equipment list">
            {withDistance.map(({ item, km }) => (
              <button
                key={item.id}
                type="button"
                className={selected.item.id === item.id ? 'active' : ''}
                onClick={() => setSelectedId(item.id)}
              >
                <span>{item.title}</span>
                <small>
                  {km} km · {money(item.price)}
                </small>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function CompareModal({
  items,
  center,
  onRemove,
  onOpenListing,
  onClose,
}: {
  items: Listing[];
  center: [number, number] | null;
  onRemove: (id: string) => void;
  onOpenListing: (listing: Listing) => void;
  onClose: () => void;
}) {
  return (
    <Modal title="Compare equipment side by side" onClose={onClose} wide>
      <div className="compare-modal-body">
        <div className="compare-table-wrap">
          <table className="compare-table">
            <thead>
              <tr>
                <th>Specification</th>
                {items.map(item => (
                  <th key={item.id}>
                    <div className="compare-col-head">
                      <img src={item.images[0]} alt={item.title} />
                      <div>
                        <span className="eyebrow">{item.category}</span>
                        <strong>{item.title}</strong>
                      </div>
                      <button
                        type="button"
                        className="icon-button"
                        aria-label={`Remove ${item.title}`}
                        onClick={() => onRemove(item.id)}
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Daily rate</td>
                {items.map(item => (
                  <td key={item.id}>
                    <strong className="compare-price">{money(item.price)}</strong> / day
                  </td>
                ))}
              </tr>
              <tr>
                <td>Specifications</td>
                {items.map(item => (
                  <td key={item.id}>{item.specification}</td>
                ))}
              </tr>
              <tr>
                <td>Condition</td>
                {items.map(item => (
                  <td key={item.id}>{item.condition}</td>
                ))}
              </tr>
              <tr>
                <td>Location & distance</td>
                {items.map(item => (
                  <td key={item.id}>
                    {item.location}
                    {center && ` (${distanceKm(center, [item.latitude, item.longitude])} km)`}
                  </td>
                ))}
              </tr>
              <tr>
                <td>Delivery</td>
                {items.map(item => (
                  <td key={item.id}>{item.delivery ? 'Available on request' : 'Farmer pickup only'}</td>
                ))}
              </tr>
              <tr>
                <td>Operator</td>
                {items.map(item => (
                  <td key={item.id}>{item.operator ? 'Can be arranged' : 'Self-operated'}</td>
                ))}
              </tr>
              <tr>
                <td>Availability window</td>
                {items.map(item => (
                  <td key={item.id}>
                    {prettyDate(item.availableFrom)} – {prettyDate(item.availableTo)}
                  </td>
                ))}
              </tr>
              <tr>
                <td>Owner</td>
                {items.map(item => (
                  <td key={item.id}>{item.ownerName}</td>
                ))}
              </tr>
              <tr>
                <td />
                {items.map(item => (
                  <td key={item.id}>
                    <button
                      type="button"
                      className="button button-primary button-small"
                      onClick={() => {
                        onClose();
                        onOpenListing(item);
                      }}
                    >
                      Request this machine
                    </button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </Modal>
  );
}

export function CommunityStories({
  lowData,
  onExplore,
  onList,
}: {
  lowData: boolean;
  onExplore: () => void;
  onList: () => void;
}) {
  const stories = [
    {
      quote:
        'Hiring a 55 HP tractor for three sowing days cost less than one month of loan interest—and Suresh walked me through every lever before we left the gate.',
      name: 'Aarav Patil',
      role: 'Soybean & onion grower · Wagholi',
      stat: 'Saved 78% vs buying',
    },
    {
      quote:
        'My rotavator used to sit parked for 260 days a year. Sharing it with four neighbouring farms paid for annual servicing twice over.',
      name: 'Suresh Jadhav',
      role: 'Tractor & implement owner · Pune district',
      stat: '14 seasonal days shared',
    },
  ];

  return (
    <section className="community-section container reveal">
      <div className="community-grid">
        <div className="community-media">
          {lowData ? (
            <div className="low-data-art community-low-data">
              <Sprout size={54} />
              <span>Local community farmers working together</span>
            </div>
          ) : (
            <img src="/images/community.webp" alt="Local farmers collaborating in the field" loading="lazy" />
          )}
          <div className="community-badge">
            <Leaf size={18} />
            <div>
              <strong>Built for real village circles</strong>
              <span>Zero platform commission · Direct phone handover</span>
            </div>
          </div>
        </div>

        <div className="community-copy">
          <span className="eyebrow">STORIES FROM THE FIELD</span>
          <h2>
            When one machine serves five farms, <span>everyone wins.</span>
          </h2>
          <p>
            Most farm equipment works only a few weeks per season. Farmly connects neighbours directly so idle days
            turn into timely sowing, lower debt, and stronger harvests.
          </p>

          <div className="story-cards">
            {stories.map(story => (
              <blockquote className="story-card" key={story.name}>
                <Quote size={18} className="story-quote-icon" />
                <p>“{story.quote}”</p>
                <footer>
                  <div>
                    <strong>{story.name}</strong>
                    <span>{story.role}</span>
                  </div>
                  <span className="story-stat">{story.stat}</span>
                </footer>
              </blockquote>
            ))}
          </div>

          <div className="community-actions">
            <button type="button" className="button button-primary" onClick={onExplore}>
              <Tractor size={17} />
              Browse nearby machines
            </button>
            <button type="button" className="button button-outline" onClick={onList}>
              Share idle equipment
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

const FAQS = [
  {
    q: 'Are there any platform fees or middleman commissions?',
    a: 'No. Farmly charges 0% platform fees. The daily rate shown on each listing goes 100% toward your direct arrangement with the owner, and fuel, operator, or delivery costs are agreed clearly upfront.',
  },
  {
    q: 'When are my phone number and farm address shared?',
    a: 'Your contact details are never posted publicly. When you send a request, only that equipment owner can see your contact info. The owner’s phone number and pickup point unlock for you only after they accept.',
  },
  {
    q: 'What happens if two farmers request the same dates?',
    a: 'Pending requests do not lock dates. The first request an owner accepts reserves those days on the calendar, preventing overlapping bookings from being accepted.',
  },
  {
    q: 'Can I both rent equipment and list my own machinery?',
    a: 'Yes. Open your Farmly account anytime to switch between the Farmer and Equipment Owner roles with the same Google account or demo profile.',
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="faq-section container reveal" aria-labelledby="faq-heading">
      <div className="section-heading">
        <div>
          <span className="eyebrow">PLAIN ANSWERS BEFORE YOU BOOK</span>
          <h2 id="faq-heading">
            Questions from <span>neighbours like you.</span>
          </h2>
        </div>
        <span className="local-marker">
          <BadgeCheck size={16} />
          Transparent terms
        </span>
      </div>

      <div className="faq-list">
        {FAQS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div className={`faq-item ${isOpen ? 'open' : ''}`} key={item.q}>
              <button
                type="button"
                className="faq-trigger"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? null : idx)}
              >
                <span>{item.q}</span>
                <ChevronDown size={18} />
              </button>
              {isOpen && <p className="faq-answer">{item.a}</p>}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function CompareTray({
  items,
  onClear,
  onCompare,
}: {
  items: Listing[];
  onClear: () => void;
  onCompare: () => void;
}) {
  if (!items.length) return null;
  return (
    <div className="compare-tray" role="region" aria-label="Equipment comparison tray">
      <div className="compare-tray-info">
        <GitCompareArrows size={18} />
        <div>
          <strong>
            {items.length} machine{items.length > 1 ? 's' : ''} selected
          </strong>
          <span>{items.map(i => i.title.split(' ').slice(0, 2).join(' ')).join(' · ')}</span>
        </div>
      </div>
      <div className="compare-tray-actions">
        <button type="button" className="text-button" onClick={onClear}>
          Clear
        </button>
        <button type="button" className="button button-yellow button-small" onClick={onCompare}>
          Compare ({items.length})
        </button>
      </div>
    </div>
  );
}
