// ============================================================
// src/test/dom.test.tsx
// Tier 4: User Event & DOM interaction tests across Farmer & Owner flows
// ============================================================

import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import App from '@/App';

describe('End-to-End Farmer & Owner DOM Interactions', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('filters equipment by type and opens calendar booking drawer', () => {
    render(<App />);
    const typeSelect = screen.getByLabelText(/Equipment Type/i);
    fireEvent.change(typeSelect, { target: { value: 'Rotavator' } });
    expect(screen.getAllByText(/6-Foot Heavy Duty Rotavator/i).length).toBeGreaterThan(0);
    expect(screen.queryByText(/Mahindra 575 DI/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Calendar & Book/i }));
    expect(screen.getByText(/14-Day Availability Calendar/i)).toBeInTheDocument();
    expect(screen.getByText(/Owner phone & WhatsApp unlock once request is accepted/i)).toBeInTheDocument();
  });

  it('switches to Compare tab and Rental Requests tab cleanly', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('tab', { name: /Compare/i }));
    expect(screen.getByText(/Side-by-Side Equipment Comparison/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Rental Requests/i }));
    expect(screen.getAllByText(/Verified Owner Contact Unlocked/i).length).toBeGreaterThan(0);
  });

  it('switches to Equipment Owner role and publishes a new listing', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Equipment Owner/i }));
    expect(screen.getByText(/Publish New Equipment Listing/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Equipment Title/i), { target: { value: 'Kubota L4508 Tractor' } });
    fireEvent.change(screen.getByLabelText(/Machine Specs/i), { target: { value: '45HP 4WD wet-land tractor' } });
    fireEvent.click(screen.getByRole('button', { name: /\+ Publish Listing/i }));

    expect(screen.getAllByText(/Kubota L4508 Tractor/i).length).toBeGreaterThan(0);
  });
});
