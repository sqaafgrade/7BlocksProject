import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { CATEGORIES, dateAfter, readableError, today } from '../lib/domain';
import type { Category, Listing } from '../lib/domain';
import { useStore } from '../lib/Store';
import { supabaseConfigured, uploadEquipmentPhoto } from '../lib/supabase';
import { AddressCaptureControl, ErrorNotice, Modal } from './Shared';

export default function ListingEditor({
  listing,
  onClose,
  onSaved,
}: {
  listing?: Listing;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { user, saveListing } = useStore();
  const [listingId] = useState(() => listing?.id || crypto.randomUUID());
  const [form, setForm] = useState({
    title: listing?.title || '',
    category: listing?.category || ('Tractors' as Category),
    price: String(listing?.price || ''),
    location: listing?.location || '',
    latitude: String(listing?.latitude ?? ''),
    longitude: String(listing?.longitude ?? ''),
    radius: String(listing?.radius || 25),
    condition: listing?.condition || 'Excellent',
    specification: listing?.specification || '',
    description: listing?.description || '',
    availableFrom: listing?.availableFrom || today(),
    availableTo: listing?.availableTo || dateAfter(90),
    delivery: listing?.delivery || false,
    operator: listing?.operator || false,
    active: listing?.active ?? true,
  });
  const [images, setImages] = useState<string[]>(listing?.images || []);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [processing, setProcessing] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const field = (key: keyof typeof form, value: string | boolean) => setForm(f => ({ ...f, [key]: value }));

  const upload = async (files: FileList | null) => {
    if (!files || !user) return;
    setError('');
    setProcessing(true);
    try {
      if (images.length + files.length > 3) throw new Error('Add up to 3 photos per listing.');
      const results = await Promise.all(
        [...files].map(file =>
          uploadEquipmentPhoto(file, {
            uid: user.uid,
            listingId,
          }),
        ),
      );
      setImages(current => [...current, ...results.map(r => r.url)]);
    } catch (e) {
      setError(readableError(e));
    } finally {
      setProcessing(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!user) return;
    setBusy(true);
    try {
      if (!images.length) throw new Error('Add at least one equipment photo.');
      if (form.availableTo < form.availableFrom) {
        throw new Error('The availability end date must follow the start date.');
      }
      await saveListing({
        ...form,
        id: listingId,
        ownerId: user.uid,
        ownerName: user.name,
        ownerPhoto: user.photo,
        category: form.category as Category,
        condition: form.condition as Listing['condition'],
        price: Number(form.price),
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        radius: Number(form.radius),
        title: form.title.trim(),
        description: form.description.trim(),
        images,
        createdAt: listing?.createdAt || Date.now(),
      });
      onSaved();
    } catch (err) {
      setError(readableError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={listing ? 'Edit your equipment' : 'Make your equipment someone’s helping hand'} onClose={onClose} wide>
      <form className="listing-form" onSubmit={submit}>
        <div className="form-intro">
          <span className="eyebrow">GROW TOGETHER</span>
          <h2>{listing ? 'Keep the details fresh.' : 'A little idle time. A new possibility.'}</h2>
          <p>Clear photos and honest details help a neighbour find the right fit.</p>
        </div>

        <div className="editor-grid">
          <div>
            <label>
              Equipment name
              <input
                required
                minLength={3}
                maxLength={90}
                value={form.title}
                onChange={e => field('title', e.target.value)}
                placeholder="e.g. John Deere 5310"
              />
            </label>
            <div className="field-row">
              <label>
                Equipment type
                <select value={form.category} onChange={e => field('category', e.target.value)}>
                  {CATEGORIES.slice(1).map(c => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label>
                Daily rental price (₹)
                <input
                  type="number"
                  required
                  min={1}
                  max={100000}
                  step={1}
                  value={form.price}
                  onChange={e => field('price', e.target.value)}
                  placeholder="1800"
                />
              </label>
            </div>
            <div className="field-row">
              <label>
                Condition
                <select value={form.condition} onChange={e => field('condition', e.target.value)}>
                  <option>Excellent</option>
                  <option>Good</option>
                  <option>Fair</option>
                </select>
              </label>
              <label>
                Key specifications
                <input
                  required
                  minLength={3}
                  maxLength={100}
                  value={form.specification}
                  onChange={e => field('specification', e.target.value)}
                  placeholder="55 HP · 2WD · Diesel"
                />
              </label>
            </div>
            <label>
              Description & rental terms
              <textarea
                required
                minLength={30}
                maxLength={1600}
                rows={5}
                value={form.description}
                onChange={e => field('description', e.target.value)}
                placeholder="Describe the equipment, servicing, suitable work and what is included. Please clarify fuel and operator costs."
              />
            </label>
            <label>
              Photos <span className="label-hint">Up to 3 · JPG, PNG, WebP</span>
            </label>
            <div className="upload-grid">
              {images.map((image, i) => (
                <div className="upload-preview" key={i}>
                  <img src={image} alt={`Equipment photo ${i + 1}`} />
                  <button
                    type="button"
                    aria-label={`Remove photo ${i + 1}`}
                    onClick={() => setImages(images.filter((_, index) => index !== i))}
                  >
                    <X size={16} />
                  </button>
                </div>
              ))}
              {images.length < 3 && (
                <button
                  className="upload-button"
                  type="button"
                  disabled={processing}
                  onClick={() => fileInput.current?.click()}
                >
                  <ImagePlus size={27} />
                  <span>{processing ? 'Uploading…' : 'Add photos'}</span>
                </button>
              )}
            </div>
            <input
              className="sr-only"
              type="file"
              ref={fileInput}
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={e => upload(e.target.files)}
            />
            <p className="fine-print">
              {supabaseConfigured
                ? 'Photos are compressed automatically and stored in your free Supabase Storage bucket.'
                : 'Photos are compressed automatically and stored safely with your listing.'}
            </p>
          </div>

          <div>
            <label>
              Village / town, district
              <input
                required
                minLength={3}
                maxLength={100}
                value={form.location}
                onChange={e => field('location', e.target.value)}
                placeholder="Wagholi, Pune"
              />
            </label>
            <label>
              Service radius (km)
              <input
                type="number"
                required
                min={1}
                max={250}
                value={form.radius}
                onChange={e => field('radius', e.target.value)}
              />
            </label>
            <div className="coordinate-panel">
              <div>
                <strong>Approximate public location</strong>
              </div>
              <p>
                Detect your village coordinates automatically and confirm before applying. Keep your exact gate
                address private until you accept a rental.
              </p>
              <AddressCaptureControl
                label="Detect village & coordinates"
                onConfirm={captured => {
                  setForm(f => ({
                    ...f,
                    location: captured.villageLabel,
                    latitude: String(captured.latitude),
                    longitude: String(captured.longitude),
                  }));
                }}
              />
              <div className="field-row">
                <label>
                  Latitude
                  <input
                    type="number"
                    required
                    step="any"
                    min={-90}
                    max={90}
                    value={form.latitude}
                    onChange={e => field('latitude', e.target.value)}
                    placeholder="18.58"
                  />
                </label>
                <label>
                  Longitude
                  <input
                    type="number"
                    required
                    step="any"
                    min={-180}
                    max={180}
                    value={form.longitude}
                    onChange={e => field('longitude', e.target.value)}
                    placeholder="73.98"
                  />
                </label>
              </div>
            </div>
            <div className="field-row">
              <label>
                Available from
                <input
                  type="date"
                  required
                  value={form.availableFrom}
                  onChange={e => field('availableFrom', e.target.value)}
                />
              </label>
              <label>
                Available until
                <input
                  type="date"
                  required
                  min={form.availableFrom}
                  value={form.availableTo}
                  onChange={e => field('availableTo', e.target.value)}
                />
              </label>
            </div>
            <label className="check-label">
              <input
                type="checkbox"
                checked={form.delivery}
                onChange={e => field('delivery', e.target.checked)}
              />
              Delivery can be arranged
            </label>
            <label className="check-label">
              <input
                type="checkbox"
                checked={form.operator}
                onChange={e => field('operator', e.target.checked)}
              />
              Operator can be arranged
            </label>
            <label className="check-label">
              <input type="checkbox" checked={form.active} onChange={e => field('active', e.target.checked)} />
              Published and visible in discovery
            </label>
            <div className="notice">You decide which requests to accept. Dates are reserved only after acceptance.</div>
          </div>
        </div>

        <ErrorNotice message={error} />
        <div className="form-footer">
          <button type="button" className="button button-outline" onClick={onClose}>
            Cancel
          </button>
          <button className="button button-primary" disabled={busy || processing}>
            {busy ? 'Saving…' : listing ? 'Save changes' : 'Publish equipment'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
