import { supabase, isSupabaseConfigured } from '../lib/supabase';

export interface UploadResult {
  url: string;
  storagePath: string;
  fileSize: number;
  mimeType: string;
  name: string;
}

export class StorageService {
  private static readonly BUCKET_NAME = 'issue-evidence';
  private static readonly MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB
  private static readonly ALLOWED_MIME_TYPES = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
  ];

  /**
   * Validate file size and MIME type
   */
  static validateImageFile(file: File): { isValid: boolean; error?: string } {
    if (!this.ALLOWED_MIME_TYPES.includes(file.type)) {
      return {
        isValid: false,
        error: `Invalid file format "${file.type}". Allowed formats: JPEG, PNG, WEBP.`,
      };
    }

    if (file.size > this.MAX_FILE_SIZE_BYTES) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
      return {
        isValid: false,
        error: `File size exceeds 10MB limit (Selected file: ${sizeMb}MB).`,
      };
    }

    return { isValid: true };
  }

  /**
   * Safely compress an image using HTML5 Canvas.
   * - Preserves PNG alpha transparency.
   * - Proportionally downscales images exceeding maxDimension.
   * - Does not promise a fixed size; returns original file if compressed blob is not smaller.
   * - Automatically revokes object URLs to prevent memory leaks.
   * - Gracefully falls back to the original file if any error occurs.
   */
  static async compressImageSafely(file: File, maxDimension = 1280): Promise<File> {
    // If not in browser environment or file is not an image, pass through
    if (typeof window === 'undefined' || !file || !file.type || !file.type.startsWith('image/')) {
      return file;
    }

    let objectUrl: string | null = null;
    try {
      objectUrl = URL.createObjectURL(file);
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = (e) => reject(new Error('Failed to decode image for compression'));
        image.src = objectUrl!;
      });

      let width = img.naturalWidth || img.width;
      let height = img.naturalHeight || img.height;

      if (!width || !height) {
        return file;
      }

      // Proportional downscale if exceeding maximum dimension
      if (width > maxDimension || height > maxDimension) {
        if (width > height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      } else if (file.size < 200 * 1024) {
        // Image is already compact and within dimensions; keep original
        return file;
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        return file;
      }

      ctx.drawImage(img, 0, 0, width, height);

      // Preserve format: PNG keeps full RGBA transparency
      const isPng = file.type === 'image/png';
      const isWebp = file.type === 'image/webp';
      const targetMime = isPng ? 'image/png' : isWebp ? 'image/webp' : 'image/jpeg';
      const targetQuality = isPng ? undefined : 0.8;

      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, targetMime, targetQuality);
      });

      // Safety check: Only adopt compressed file if it is actually smaller than original
      if (blob && blob.size < file.size) {
        return new File([blob], file.name, {
          type: targetMime,
          lastModified: Date.now(),
        });
      }

      return file;
    } catch (err) {
      console.warn('[StorageService] Image compression failed or unsupported, preserving original file:', err);
      return file;
    } finally {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    }
  }

  /**
   * Upload an issue image to the 'issue-evidence' bucket
   */
  static async uploadIssueImage(
    file: File,
    userId?: string,
    subfolder: 'issues' | 'resolutions' = 'issues',
    onProgress?: (progress: number) => void
  ): Promise<UploadResult> {
    const validation = this.validateImageFile(file);
    if (!validation.isValid) {
      throw new Error(validation.error);
    }

    // Safely compress image before uploading or converting to base64
    const fileToUpload = await this.compressImageSafely(file);

    // Progress simulation hook
    if (onProgress) onProgress(20);

    if (isSupabaseConfigured) {
      try {
        const cleanName = fileToUpload.name.replace(/[^a-zA-Z0-9.-]/g, '_');
        const timestamp = Date.now();
        const userPrefix = userId || 'anonymous';
        const storagePath = `${subfolder}/${userPrefix}/${timestamp}_${cleanName}`;

        if (onProgress) onProgress(50);

        const { data, error } = await supabase.storage
          .from(this.BUCKET_NAME)
          .upload(storagePath, fileToUpload, {
            cacheControl: '3600',
            upsert: false,
            contentType: fileToUpload.type,
          });

        if (error) throw error;
        if (onProgress) onProgress(90);

        const { data: publicUrlData } = supabase.storage
          .from(this.BUCKET_NAME)
          .getPublicUrl(data.path);

        if (onProgress) onProgress(100);

        return {
          url: publicUrlData.publicUrl,
          storagePath: data.path,
          fileSize: fileToUpload.size,
          mimeType: fileToUpload.type,
          name: fileToUpload.name,
        };
      } catch (err: any) {
        console.warn('Supabase storage upload failed, falling back to local object URL:', err);
      }
    }

    // Local / Demo Mode Fallback: Use object URL or base64 reader
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (onProgress) onProgress(100);
        resolve({
          url: reader.result as string,
          storagePath: `local-demo/${Date.now()}_${fileToUpload.name}`,
          fileSize: fileToUpload.size,
          mimeType: fileToUpload.type,
          name: fileToUpload.name,
        });
      };
      reader.readAsDataURL(fileToUpload);
    });
  }

  /**
   * Upload multiple photos sequentially with aggregated progress tracking
   */
  static async uploadMultipleImages(
    files: File[],
    userId?: string,
    subfolder: 'issues' | 'resolutions' = 'issues',
    onTotalProgress?: (progress: number) => void
  ): Promise<UploadResult[]> {
    const results: UploadResult[] = [];
    const totalFiles = files.length;

    for (let i = 0; i < totalFiles; i++) {
      const file = files[i];
      const result = await this.uploadIssueImage(
        file,
        userId,
        subfolder,
        (fileProgress) => {
          if (onTotalProgress) {
            const overall = Math.round(((i + fileProgress / 100) / totalFiles) * 100);
            onTotalProgress(overall);
          }
        }
      );
      results.push(result);
    }

    if (onTotalProgress) onTotalProgress(100);
    return results;
  }
}
