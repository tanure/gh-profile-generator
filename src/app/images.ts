import { isEmbeddedImage } from '../core';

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

export const kb = (dataUri: string) => Math.round((dataUri.length * 3) / 4 / 1024);
