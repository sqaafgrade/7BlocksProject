// ============================================================
// src/components/Owner/OwnerListingForm.tsx
// Accessible form for owners to publish new or edit existing machinery listings
// ============================================================

import { memo, useEffect, useState, type FormEvent } from 'react';
import type { ListingFormInput } from '@/context/types';
import { VILLAGE_HUBS } from '@/lib/constants';
import { DeliveryMode, EquipmentCondition, EquipmentType, type EquipmentListing } from '@/types';

interface OwnerListingFormProps {
  editingListing: EquipmentListing | null;
  onSave: (input: ListingFormInput) => void;
  onCancelEdit: () => void;
}

export const OwnerListingForm = memo(function OwnerListingForm({
  editingListing, onSave, onCancelEdit,
}: OwnerListingFormProps) {
  const [title, setTitle] = useState('');
  const [type, setType] = useState<EquipmentType>(EquipmentType.Tractor);
  const [condition, setCondition] = useState<EquipmentCondition>(EquipmentCondition.Excellent);
  const [pricePerDay, setPricePerDay] = useState(1500);
  const [pricePerHour, setPricePerHour] = useState(250);
  const [village, setVillage] = useState(VILLAGE_HUBS[0].name);
  const [serviceRadiusKm, setServiceRadiusKm] = useState(20);
  const [deliveryMode, setDeliveryMode] = useState<DeliveryMode>(DeliveryMode.Both);
  const [availableFrom, setAvailableFrom] = useState('2026-12-10');
  const [availableTo, setAvailableTo] = useState('2027-01-31');
  const [blockedStart, setBlockedStart] = useState('');
  const [blockedEnd, setBlockedEnd] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (editingListing) {
      setTitle(editingListing.title);
      setType(editingListing.type);
      setCondition(editingListing.condition);
      setPricePerDay(editingListing.pricePerDay);
      setPricePerHour(editingListing.pricePerHour);
      setVillage(editingListing.village);
      setServiceRadiusKm(editingListing.serviceRadiusKm);
      setDeliveryMode(editingListing.deliveryMode);
      setAvailableFrom(editingListing.availableFrom);
      setAvailableTo(editingListing.availableTo);
      setBlockedStart(editingListing.blockedDates[0]?.startDate ?? '');
      setBlockedEnd(editingListing.blockedDates[0]?.endDate ?? '');
      setDescription(editingListing.description);
    } else {
      setTitle('');
      setDescription('');
      setBlockedStart('');
      setBlockedEnd('');
    }
  }, [editingListing]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onSave({
      id: editingListing?.id, title, type, condition, pricePerDay, pricePerHour,
      village, serviceRadiusKm, deliveryMode, deliveryFeePerKm: 20,
      availableFrom, availableTo, blockedStart: blockedStart || undefined,
      blockedEnd: blockedEnd || undefined, description,
    });
    if (!editingListing) {
      setTitle('');
      setDescription('');
    } else {
      onCancelEdit();
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-4 flex flex-col gap-3">
      <fieldset className="flex flex-col gap-3">
        <legend className="text-sm font-bold text-emerald-400">
          {editingListing ? `Edit Listing: ${editingListing.title}` : 'Publish New Equipment Listing'}
        </legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <div className="flex flex-col gap-1">
            <label htmlFor="own-title" className="text-slate-400">Equipment Title</label>
            <input id="own-title" type="text" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., John Deere 5050D Tractor" className="bg-slate-800 border border-slate-600 rounded-lg px-2.5 py-2 text-white" />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="own-type" className="text-slate-400">Equipment Type</label>
            <select id="own-type" value={type} onChange={(e) => setType(e.target.value as EquipmentType)} className="bg-slate-800 border border-slate-600 rounded-lg px-2.5 py-2 text-white">
              {Object.values(EquipmentType).map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="own-cond" className="text-slate-400">Condition</label>
            <select id="own-cond" value={condition} onChange={(e) => setCondition(e.target.value as EquipmentCondition)} className="bg-slate-800 border border-slate-600 rounded-lg px-2.5 py-2 text-white">
              {Object.values(EquipmentCondition).map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="own-price-day" className="text-slate-400">Price / Day (INR)</label>
            <input id="own-price-day" type="number" min={100} max={50000} required value={pricePerDay} onChange={(e) => setPricePerDay(Number(e.target.value))} className="bg-slate-800 border border-slate-600 rounded-lg px-2.5 py-2 text-white" />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="own-price-hr" className="text-slate-400">Price / Hour (INR)</label>
            <input id="own-price-hr" type="number" min={50} max={10000} required value={pricePerHour} onChange={(e) => setPricePerHour(Number(e.target.value))} className="bg-slate-800 border border-slate-600 rounded-lg px-2.5 py-2 text-white" />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="own-village" className="text-slate-400">Service Village</label>
            <select id="own-village" value={village} onChange={(e) => setVillage(e.target.value)} className="bg-slate-800 border border-slate-600 rounded-lg px-2.5 py-2 text-white">
              {VILLAGE_HUBS.map((v) => <option key={v.id} value={v.name}>{v.name}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="own-radius" className="text-slate-400">Service Radius (km)</label>
            <input id="own-radius" type="number" min={5} max={100} value={serviceRadiusKm} onChange={(e) => setServiceRadiusKm(Number(e.target.value))} className="bg-slate-800 border border-slate-600 rounded-lg px-2.5 py-2 text-white" />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="own-delivery" className="text-slate-400">Pickup / Delivery</label>
            <select id="own-delivery" value={deliveryMode} onChange={(e) => setDeliveryMode(e.target.value as DeliveryMode)} className="bg-slate-800 border border-slate-600 rounded-lg px-2.5 py-2 text-white">
              {Object.values(DeliveryMode).map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="own-avail-from" className="text-slate-400">Available From</label>
            <input id="own-avail-from" type="date" value={availableFrom} onChange={(e) => setAvailableFrom(e.target.value)} className="bg-slate-800 border border-slate-600 rounded-lg px-2.5 py-2 text-white" />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="own-avail-to" className="text-slate-400">Available To</label>
            <input id="own-avail-to" type="date" value={availableTo} onChange={(e) => setAvailableTo(e.target.value)} className="bg-slate-800 border border-slate-600 rounded-lg px-2.5 py-2 text-white" />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="own-blk-start" className="text-slate-400">Blocked Start (Optional)</label>
            <input id="own-blk-start" type="date" value={blockedStart} onChange={(e) => setBlockedStart(e.target.value)} className="bg-slate-800 border border-slate-600 rounded-lg px-2.5 py-2 text-white" />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="own-blk-end" className="text-slate-400">Blocked End (Optional)</label>
            <input id="own-blk-end" type="date" value={blockedEnd} onChange={(e) => setBlockedEnd(e.target.value)} className="bg-slate-800 border border-slate-600 rounded-lg px-2.5 py-2 text-white" />
          </div>
        </div>
        <div className="flex flex-col gap-1 text-xs">
          <label htmlFor="own-desc" className="text-slate-400">Machine Specs & Operator Notes</label>
          <input id="own-desc" type="text" required value={description} onChange={(e) => setDescription(e.target.value)} placeholder="HP, attachments included, fuel policy..." className="bg-slate-800 border border-slate-600 rounded-lg px-2.5 py-2 text-white" />
        </div>
      </fieldset>
      <div className="flex gap-2">
        <button type="submit" className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold min-h-[44px]">
          {editingListing ? 'Save Changes' : '+ Publish Listing'}
        </button>
        {editingListing && (
          <button type="button" onClick={onCancelEdit} className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold min-h-[44px]">
            Cancel Edit
          </button>
        )}
      </div>
    </form>
  );
});
