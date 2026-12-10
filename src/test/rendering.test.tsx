// ============================================================
// src/test/rendering.test.tsx
// Tier 3: Component layout, landmark structure, and WCAG 2.2 AA accessibility tests
// ============================================================

import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from '@/App';
import { LocalAreaMap } from '@/components/Discover/LocalAreaMap';
import { AvailabilityCalendar } from '@/components/Discover/AvailabilityCalendar';
import { DEFAULT_LISTINGS, DEFAULT_REQUESTS, VILLAGE_HUBS } from '@/lib/constants';
import { filterAndRankEquipment } from '@/lib/equipmentCompute';

describe('WCAG 2.2 AA Layout & Twin Representation Rendering', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders semantic HTML5 landmarks and main tablist', () => {
    render(<App />);
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: /Main navigation tabs/i })).toBeInTheDocument();
    expect(screen.getByRole('tablist')).toBeInTheDocument();
    expect(screen.getByRole('tabpanel')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
  });

  it('renders sr-only twin list for LocalAreaMap SVG visualization', () => {
    const results = filterAndRankEquipment(
      DEFAULT_LISTINGS,
      { query: '', type: 'All', village: 'All', maxDistanceKm: 50, maxPricePerDay: 6000, condition: 'All', startDate: '2026-12-12', endDate: '2026-12-13', deliveryOnly: false },
      VILLAGE_HUBS[0].coordinates,
      DEFAULT_REQUESTS
    );
    render(<LocalAreaMap farmerCoords={VILLAGE_HUBS[0].coordinates} results={results} lowBandwidth={false} onSelect={() => {}} />);
    const srList = screen.getByLabelText(/Equipment locations and distances list/i);
    expect(srList).toHaveClass('sr-only');
  });

  it('renders sr-only twin list for AvailabilityCalendar grid', () => {
    render(<AvailabilityCalendar listing={DEFAULT_LISTINGS[0]} requests={DEFAULT_REQUESTS} />);
    const srCal = screen.getByLabelText(/Availability calendar for Mahindra 575 DI/i);
    expect(srCal).toHaveClass('sr-only');
  });
});
