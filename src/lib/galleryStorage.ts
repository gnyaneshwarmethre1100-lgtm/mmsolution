import { db, safeFirestoreWrite, isQuotaExceeded } from './firebase';
import { collection, doc, setDoc, deleteDoc, getDocs, serverTimestamp, query, orderBy } from 'firebase/firestore';
import { OurWorkPhoto } from '../types';
import { idbSaveItem, idbGetAll, idbDeleteItem } from './idbStorage';
import { safeLocalStorageGet, safeLocalStorageSet } from './safeStorage';

const LOCAL_GALLERY_KEY = 'mm_our_work_photos_v1';

export function getLocalGalleryPhotos(): OurWorkPhoto[] {
  try {
    const data = safeLocalStorageGet(LOCAL_GALLERY_KEY);
    if (!data) return [];
    const parsed: OurWorkPhoto[] = JSON.parse(data);
    if (!Array.isArray(parsed)) return [];
    const uniqueMap = new Map<string, OurWorkPhoto>();
    parsed.forEach((p) => {
      if (p && p.id) {
        uniqueMap.set(p.id, p);
      }
    });
    return Array.from(uniqueMap.values());
  } catch (err) {
    console.error('Failed to read local gallery photos:', err);
    return [];
  }
}

export function saveLocalGalleryPhoto(photo: OurWorkPhoto): void {
  try {
    const existing = getLocalGalleryPhotos().filter((p) => p.id !== photo.id);
    const photos = [photo, ...existing];
    safeLocalStorageSet(LOCAL_GALLERY_KEY, JSON.stringify(photos));

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('mm_gallery_updated', { detail: { photos } }));
    }

    idbSaveItem('gallery', photo).catch((err) => console.warn('IDB gallery save notice:', err));
  } catch (err) {
    console.error('Failed to save local gallery photo:', err);
  }
}

export function deleteLocalGalleryPhoto(id: string): void {
  try {
    const photos = getLocalGalleryPhotos().filter((p) => p.id !== id);
    safeLocalStorageSet(LOCAL_GALLERY_KEY, JSON.stringify(photos));

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('mm_gallery_updated', { detail: { photos } }));
    }

    idbDeleteItem('gallery', id).catch((err) => console.warn('IDB gallery delete notice:', err));
  } catch (err) {
    console.error('Failed to delete local gallery photo:', err);
  }
}

export async function hydrateGalleryPhotos(): Promise<OurWorkPhoto[]> {
  // 1. First get from IndexedDB
  const idbPhotos = await idbGetAll<OurWorkPhoto>('gallery');
  const localMap = new Map<string, OurWorkPhoto>();

  getLocalGalleryPhotos().forEach((p) => {
    if (p.id) localMap.set(p.id, p);
  });

  idbPhotos.forEach((p) => {
    if (p.id && !localMap.has(p.id)) {
      localMap.set(p.id, p);
    }
  });

  // 2. Query Firestore if online & quota available
  if (!isQuotaExceeded() && typeof navigator !== 'undefined' && navigator.onLine) {
    try {
      const q = collection(db, 'our_work_photos');
      const snap = await getDocs(q);
      snap.forEach((docSnap) => {
        const data = docSnap.data();
        let createdIso = new Date().toISOString();
        if (data.created_at_iso && typeof data.created_at_iso === 'string') {
          createdIso = data.created_at_iso;
        } else if (data.created_at) {
          if (typeof data.created_at === 'string') {
            createdIso = data.created_at;
          } else if (typeof data.created_at.toDate === 'function') {
            createdIso = data.created_at.toDate().toISOString();
          } else if (typeof data.created_at.seconds === 'number') {
            createdIso = new Date(data.created_at.seconds * 1000).toISOString();
          }
        }
        const photo: OurWorkPhoto = {
          id: docSnap.id,
          url: data.url,
          title: data.title,
          type: data.type || 'Custom Work',
          bottles: data.bottles || 'Custom Bottles',
          location: data.location || '',
          description: data.description || '',
          created_at: createdIso,
          created_by: data.created_by || 'admin'
        };
        localMap.set(docSnap.id, photo);
        idbSaveItem('gallery', photo).catch(() => {});
      });
    } catch (err) {
      console.warn('Notice loading cloud gallery photos (using local fallback):', err);
    }
  }

  const result = Array.from(localMap.values());
  result.sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());

  try {
    safeLocalStorageSet(LOCAL_GALLERY_KEY, JSON.stringify(result));
  } catch (e) {}

  return result;
}

export async function saveGalleryPhotoWithFallback(
  photo: Omit<OurWorkPhoto, 'id' | 'created_at'> & { id?: string }
): Promise<{ success: boolean; photo: OurWorkPhoto }> {
  const photoId = photo.id || `photo_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const fullPhoto: OurWorkPhoto = {
    ...photo,
    id: photoId,
    created_at: new Date().toISOString(),
    created_by: photo.created_by || 'admin'
  };

  // Immediate local write
  saveLocalGalleryPhoto(fullPhoto);

  // Background Cloud Firestore write
  if (!isQuotaExceeded() && typeof navigator !== 'undefined' && navigator.onLine) {
    safeFirestoreWrite(async () => {
      await setDoc(doc(db, 'our_work_photos', photoId), {
        url: fullPhoto.url,
        title: fullPhoto.title,
        type: fullPhoto.type,
        bottles: fullPhoto.bottles,
        location: fullPhoto.location || '',
        description: fullPhoto.description || '',
        created_at: serverTimestamp(),
        created_at_iso: fullPhoto.created_at,
        created_by: fullPhoto.created_by
      });
    }).catch((err) => {
      console.warn('Cloud gallery write notice (saved locally):', err);
    });
  }

  return { success: true, photo: fullPhoto };
}

export async function deleteGalleryPhotoWithFallback(id: string): Promise<{ success: boolean }> {
  deleteLocalGalleryPhoto(id);

  if (!isQuotaExceeded() && typeof navigator !== 'undefined' && navigator.onLine) {
    safeFirestoreWrite(async () => {
      await deleteDoc(doc(db, 'our_work_photos', id));
    }).catch((err) => {
      console.warn('Cloud gallery delete notice (removed locally):', err);
    });
  }

  return { success: true };
}

/**
 * Compresses an uploaded image file into a high-performance, optimized base64 data URL
 * to ensure rapid loading, instant offline caching, and zero cloud storage bucket dependency.
 */
export function compressImageFile(file: File, maxWidth: number = 1200, quality: number = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (readerEvent) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(readerEvent.target?.result as string);
          return;
        }

        // Draw with high quality smoothing
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.onerror = () => {
        reject(new Error('Failed to load image file for compression'));
      };
      img.src = readerEvent.target?.result as string;
    };
    reader.onerror = () => {
      reject(new Error('Failed to read image file'));
    };
    reader.readAsDataURL(file);
  });
}
