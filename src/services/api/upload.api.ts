import type { UploadFileResponse } from '@/types';
import { buildFileUrl, buildQuery, request, uploadFile as httpUploadFile } from '@/services/http';

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10MB
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB

const ALLOWED_IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp', '.avif']);
const ALLOWED_FILE_EXTS = new Set([
  ...ALLOWED_IMAGE_EXTS,
  '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.csv', '.ppt', '.pptx',
  '.txt', '.md', '.json', '.zip', '.rar', '.7z', '.tar', '.gz',
  '.mp4', '.webm', '.mov', '.ogg', '.mkv',
]);
const ALLOWED_EXCEL_EXTS = new Set(['.xlsx', '.xls']);

function getLowerExt(filename: string): string {
  const dotIdx = filename.lastIndexOf('.');
  return dotIdx >= 0 ? filename.slice(dotIdx).toLowerCase() : '';
}

export function validateUploadFile(file: File, options?: { imagesOnly?: boolean }): string | null {
  const ext = getLowerExt(file.name);
  if (options?.imagesOnly) {
    if (!ALLOWED_IMAGE_EXTS.has(ext) || (file.type && !file.type.startsWith('image/'))) {
      return 'Hanya format gambar (PNG, JPG, GIF, WEBP) yang diperbolehkan.';
    }
    if (file.size > MAX_IMAGE_BYTES) return 'Ukuran gambar maksimal 5MB.';
    return null;
  }
  if (!ext || !ALLOWED_FILE_EXTS.has(ext)) {
    return 'Format file tidak diperbolehkan. Gunakan gambar, dokumen, spreadsheet, arsip, atau video standar.';
  }
  const isImage = ALLOWED_IMAGE_EXTS.has(ext) || file.type.startsWith('image/');
  if (isImage && file.size > MAX_IMAGE_BYTES) {
    return 'Ukuran gambar maksimal 5MB.';
  }
  if (file.size > MAX_FILE_BYTES) {
    return 'Ukuran file maksimal 10MB.';
  }
  return null;
}

export function validateExcelFile(file: File): string | null {
  const ext = getLowerExt(file.name);
  if (!ALLOWED_EXCEL_EXTS.has(ext)) {
    return 'Hanya file Excel (.xlsx atau .xls) yang diperbolehkan.';
  }
  if (file.size > MAX_FILE_BYTES) {
    return 'Ukuran file maksimal 10MB.';
  }
  return null;
}

export type UploadFolder = 'tasks' | 'comments' | 'general';

export const uploadApi = {
  uploadFile: async (
    file: File,
    folder: UploadFolder = 'tasks',
    signal?: AbortSignal
  ): Promise<UploadFileResponse> => {
    const err = validateUploadFile(file);
    if (err) throw new Error(err);
    const fd = new FormData();
    fd.append('file', file);
    fd.append('folder', folder);
    return httpUploadFile<UploadFileResponse>('/uploads/file', fd, { signal });
  },

  uploadImage: async (
    file: File,
    folder: UploadFolder = 'tasks',
    signal?: AbortSignal
  ): Promise<UploadFileResponse> => {
    const err = validateUploadFile(file, { imagesOnly: true });
    if (err) throw new Error(err);
    const fd = new FormData();
    fd.append('image', file);
    fd.append('folder', folder);
    return httpUploadFile<UploadFileResponse>('/uploads/image', fd, { signal });
  },

  deleteFile: async (objectPath: string): Promise<null> => {
    if (!objectPath) return null;
    return request<null>(`/uploads/file${buildQuery({ path: objectPath })}`, {
      method: 'DELETE',
    });
  },

  deleteImage: async (objectPath: string): Promise<null> => {
    if (!objectPath) return null;
    return request<null>(`/uploads/image${buildQuery({ path: objectPath })}`, {
      method: 'DELETE',
    });
  },

  publicUploadFile: async (
    file: File,
    folder: UploadFolder = 'general',
    signal?: AbortSignal
  ): Promise<UploadFileResponse> => {
    const err = validateUploadFile(file);
    if (err) throw new Error(err);
    const fd = new FormData();
    fd.append('file', file);
    fd.append('folder', folder);
    return httpUploadFile<UploadFileResponse>('/public/uploads/file', fd, {
      skipAuth: true,
      signal,
    });
  },

  publicDeleteFile: async (objectPath: string): Promise<null> => {
    if (!objectPath) return null;
    return request<null>(`/public/uploads/file${buildQuery({ path: objectPath })}`, {
      method: 'DELETE',
      skipAuth: true,
    });
  },

  getPreviewUrl: (pathOrUrl: string): string => buildFileUrl(pathOrUrl),
};
