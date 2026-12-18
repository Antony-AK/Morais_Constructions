import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL ? import.meta.env.VITE_API_URL.replace(/\/$/, '') : '';

export const api = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function getApiError(err, fallback = 'Something went wrong. Please try again.') {
  return (
    err?.response?.data?.message ||
    err?.message ||
    fallback
  );
}

export async function uploadImageFile(file, folder = 'general') {
  const form = new FormData();
  form.append('file', file);
  form.append('folder', folder);
  const { data } = await api.post('/api/admin/uploads/image', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.file;
}

export async function uploadMultipleImageFiles(files, folder = 'projects/gallery') {
  const form = new FormData();
  Array.from(files).forEach((f) => form.append('files', f));
  form.append('folder', folder);
  const { data } = await api.post('/api/admin/uploads/images', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.files;
}

export async function uploadPdfFile(file, folder = 'catalogues/pdfs') {
  const form = new FormData();
  form.append('file', file);
  form.append('folder', folder);
  const { data } = await api.post('/api/admin/uploads/pdf', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.file;
}
