const googleMapsKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();

export interface CapturedLocation {
  latitude: number;
  longitude: number;
  villageLabel: string;
  pickupAddress: string;
  accuracyMeters?: number;
  provider: 'google-maps' | 'openstreetmap';
}

interface GoogleAddressComponent {
  long_name: string;
  types: string[];
}

interface GoogleGeocodeResponse {
  status: string;
  error_message?: string;
  results?: Array<{
    formatted_address: string;
    address_components: GoogleAddressComponent[];
  }>;
}

function pickGoogleComponent(components: GoogleAddressComponent[], types: string[]): string {
  for (const type of types) {
    const match = components.find(c => c.types.includes(type));
    if (match?.long_name) return match.long_name;
  }
  return '';
}

async function reverseWithGoogleMaps(lat: number, lng: number): Promise<{ villageLabel: string; pickupAddress: string }> {
  const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${encodeURIComponent(`${lat},${lng}`)}&key=${encodeURIComponent(googleMapsKey)}&language=en`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Google Maps geocoding failed (${response.status}).`);
  const data = (await response.json()) as GoogleGeocodeResponse;
  if (data.status !== 'OK' || !data.results?.length) {
    throw new Error(data.error_message || `Google Maps returned status: ${data.status}`);
  }

  const best = data.results[0];
  const comps = best.address_components || [];
  const village = pickGoogleComponent(comps, [
    'sublocality_level_1',
    'sublocality',
    'locality',
    'administrative_area_level_3',
  ]);
  const district = pickGoogleComponent(comps, ['administrative_area_level_2', 'administrative_area_level_1']);
  const villageLabel = [village, district].filter(Boolean).join(', ') || best.formatted_address.slice(0, 90);

  return {
    villageLabel: villageLabel.slice(0, 100),
    pickupAddress: best.formatted_address.slice(0, 200),
  };
}

async function reverseWithNominatim(lat: number, lng: number): Promise<{ villageLabel: string; pickupAddress: string }> {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&addressdetails=1&accept-language=en`;
  const response = await fetch(url);
  if (!response.ok) throw new Error('Reverse geocoding service unavailable. Enter your village manually.');
  const data = (await response.json()) as {
    display_name?: string;
    address?: Record<string, string | undefined>;
  };
  const addr = data.address || {};
  const village =
    addr.village || addr.hamlet || addr.suburb || addr.town || addr.city_district || addr.city || '';
  const district = addr.state_district || addr.county || addr.state || '';
  const villageLabel = [village, district].filter(Boolean).join(', ') || (data.display_name || '').slice(0, 90);
  const pickupAddress = (data.display_name || villageLabel).slice(0, 200);

  if (!villageLabel) throw new Error('Could not resolve village name for your coordinates.');
  return {
    villageLabel: villageLabel.slice(0, 100),
    pickupAddress,
  };
}

export async function captureAccurateLocation(): Promise<CapturedLocation> {
  if (!navigator.geolocation) {
    throw new Error('Location detection is not supported in this browser.');
  }

  const position = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0,
    });
  }).catch((err: GeolocationPositionError) => {
    if (err?.code === 1) throw new Error('Location permission was denied. Please allow location access and retry.');
    if (err?.code === 3) throw new Error('GPS timed out. Move to an open area or enter your village manually.');
    throw new Error('Could not read GPS location. Enter your village or pickup address manually.');
  });

  const latitude = Number(position.coords.latitude.toFixed(5));
  const longitude = Number(position.coords.longitude.toFixed(5));
  const accuracyMeters = Number.isFinite(position.coords.accuracy) ? Math.round(position.coords.accuracy) : undefined;

  if (googleMapsKey) {
    const resolved = await reverseWithGoogleMaps(latitude, longitude);
    return {
      latitude,
      longitude,
      accuracyMeters,
      provider: 'google-maps',
      ...resolved,
    };
  }

  const resolved = await reverseWithNominatim(latitude, longitude);
  return {
    latitude,
    longitude,
    accuracyMeters,
    provider: 'openstreetmap',
    ...resolved,
  };
}
