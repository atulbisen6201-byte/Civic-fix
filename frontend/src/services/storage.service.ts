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

    // Progress simulation hook
    if (onProgress) onProgress(20);

    if (isSupabaseConfigured) {
      try {
        const fileExt = file.name.split('.').pop() || 'jpg';
        const cleanName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
        const timestamp = Date.now();
        const userPrefix = userId || 'anonymous';
        const storagePath = `${subfolder}/${userPrefix}/${timestamp}_${cleanName}`;

        if (onProgress) onProgress(50);

        const { data, error } = await supabase.storage
          .from(this.BUCKET_NAME)
          .upload(storagePath, file, {
            cacheControl: '3600',
            upsert: false,
            contentType: file.type,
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
          fileSize: file.size,
          mimeType: file.type,
          name: file.name,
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
          storagePath: `local-demo/${Date.now()}_${file.name}`,
          fileSize: file.size,
          mimeType: file.type,
          name: file.name,
        });
      };
      reader.readAsDataURL(file);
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
