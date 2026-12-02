import { isEmbeddedImage, type Profile } from '../core';

/**
 * GitHub shows README images through a proxy, and an SVG shown as an image may
 * not load anything from the network. So a picture used inside a banner or a
 * card has to travel inside the SVG. We shrink it and store it as a data URI.
 */
export async function blobToDataUri(blob: Blob, maxSide: number): Promise<string> {
  if (!blob.type.startsWith('image/')) throw new Error('That file is not an image.');
  const bitmap = await createImageBitmap(blob).catch(() => {
    throw new Error('This image format could not be read. Try a PNG, JPEG or WebP file.');
  });
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  // Photos compress best as JPEG; anything that may have transparency stays lossless-ish.
  const uri = blob.type === 'image/jpeg' ? canvas.toDataURL('image/jpeg', 0.86) : canvas.toDataURL('image/webp', 0.9);
  if (!isEmbeddedImage(uri)) throw new Error('The browser could not convert this image.');
  return uri;
}

export async function urlToDataUri(url: string, maxSide: number): Promise<string> {
  if (!/^https:\/\//i.test(url.trim())) throw new Error('Use a direct https:// link to an image file.');
  let res: Response;
  try {
    res = await fetch(url.trim(), { mode: 'cors', credentials: 'omit' });
  } catch {
    throw new Error('Could not load that link. Many sites block their images from being loaded by other pages: download the picture and use Upload instead.');
  }
  if (!res.ok) throw new Error(`The link answered with an error (${res.status}).`);
  return blobToDataUri(await res.blob(), maxSide);
}

export const kb = (dataUri: string) => Math.round((dataUri.length * 3) / 4 / 1024);

/**
 * After an import, https image links (typically written by an agent) are
 * fetched and embedded. Returns how many could not be loaded.
 */
export async function embedRemoteImages(profile: Profile): Promise<{ profile: Profile; failed: number; embedded: number }> {
  let failed = 0;
  let embedded = 0;
  const resolve = async (v: string | undefined, max: number) => {
    if (!v || isEmbeddedImage(v)) return v;
    try {
      const uri = await urlToDataUri(v, max);
      embedded++;
      return uri;
    } catch {
      failed++;
      return v;
    }
  };
  const blocks = await Promise.all(
    profile.blocks.map(async (b) => {
      if (b.type === 'banner') return { ...b, image: await resolve(b.image, 1400) };
      if (b.type === 'cards') return { ...b, items: await Promise.all(b.items.map(async (it) => ({ ...it, image: await resolve(it.image, 900) }))) };
      return b;
    }),
  );
  return { profile: { ...profile, blocks }, failed, embedded };
}
