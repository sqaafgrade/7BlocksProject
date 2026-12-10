const rawSupabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '')
  .trim()
  .replace(/\/rest\/v1\/?$/i, '')
  .replace(/\/+$/, '');
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();
const supabaseBucket = (import.meta.env.VITE_SUPABASE_BUCKET || 'equipment-images').trim();

export const supabaseConfigured = Boolean(rawSupabaseUrl && supabaseAnonKey);

async function compressBitmapSource(source: Blob): Promise<{ blob: Blob; dataUrl: string }> {
  const bitmap = await createImageBitmap(source);
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);

  const context = canvas.getContext('2d');
  if (!context) throw new Error('Photo processing is unavailable in this browser.');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  let quality = 0.78;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  while (dataUrl.length > 140000 && quality > 0.18) {
    quality -= 0.1;
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }
  if (dataUrl.length > 140000) {
    throw new Error('This photo is too detailed. Try a smaller photo.');
  }

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      result => (result ? resolve(result) : reject(new Error('Failed to encode photo.'))),
      'image/jpeg',
      quality,
    );
  });

  return { blob, dataUrl };
}

export async function compressToBlob(file: File): Promise<{ blob: Blob; dataUrl: string }> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Use JPG, PNG or WebP photos.');
  }
  if (file.size > 12_000_000) {
    throw new Error('Each original photo must be smaller than 12 MB.');
  }
  return compressBitmapSource(file);
}

async function uploadBlobToSupabase(
  blob: Blob,
  objectPath: string,
): Promise<string> {
  const endpoint = `${rawSupabaseUrl}/storage/v1/object/${encodeURIComponent(supabaseBucket)}/${objectPath}`;
  const headers: Record<string, string> = {
    apikey: supabaseAnonKey,
    'Content-Type': 'image/jpeg',
    'x-upsert': 'true',
  };
  if (supabaseAnonKey.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${supabaseAnonKey}`;
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: blob,
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(
      `Supabase image upload failed (${response.status}). Check that public bucket "${supabaseBucket}" exists and allows uploads. ${detail}`,
    );
  }

  return `${rawSupabaseUrl}/storage/v1/object/public/${encodeURIComponent(supabaseBucket)}/${objectPath}`;
}

export async function uploadEquipmentPhoto(
  file: File,
  options: { uid: string; listingId: string },
): Promise<{ url: string; storage: 'supabase' | 'inline' }> {
  const { blob, dataUrl } = await compressToBlob(file);

  if (!supabaseConfigured) {
    return { url: dataUrl, storage: 'inline' };
  }

  const objectPath = `${options.uid}/${options.listingId}/${crypto.randomUUID()}.jpg`;
  const url = await uploadBlobToSupabase(blob, objectPath);
  return { url, storage: 'supabase' };
}

export async function prepareStarterImage(
  imagePath: string,
  options: { uid: string; listingId: string },
): Promise<string> {
  const res = await fetch(imagePath);
  if (!res.ok) throw new Error(`Could not load asset ${imagePath}`);
  const rawBlob = await res.blob();
  const { blob, dataUrl } = await compressBitmapSource(rawBlob);

  if (!supabaseConfigured) return dataUrl;

  try {
    const objectPath = `${options.uid}/${options.listingId}/starter.jpg`;
    return await uploadBlobToSupabase(blob, objectPath);
  } catch {
    // Fallback to valid inline JPEG if Supabase bucket policy hasn't been created yet.
    return dataUrl;
  }
}
