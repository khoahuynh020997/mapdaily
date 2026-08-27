/**
 * supabase.js - Kết nối Supabase REST + Storage
 */

export const SUPABASE_URL = 'https://itwsbfhacdfayrlbbaqt.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_8V4mCtdK_T1OCI3vhZ2TXg_AABktjar';
export const STORAGE_BUCKET = 'images';

const headers = {
  apikey: SUPABASE_KEY,
  Authorization: `Bearer ${SUPABASE_KEY}`,
  'Content-Type': 'application/json',
  Prefer: 'return=representation'
};

export async function sbGet(table, query = '') {
  const url = `${SUPABASE_URL}/rest/v1/${table}${query ? `?${query}` : ''}`;
  const res = await fetch(url, { headers });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(body || `GET ${table} failed (${res.status})`);
  }
  return res.json();
}

export async function sbInsert(table, rows) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(rows)
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(body || `INSERT ${table} failed (${res.status})`);
  }
  return res.json();
}

export async function sbUpsert(table, rows, onConflict = 'id') {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?on_conflict=${onConflict}`, {
    method: 'POST',
    headers: {
      ...headers,
      Prefer: 'resolution=merge-duplicates,return=representation'
    },
    body: JSON.stringify(rows)
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(body || `UPSERT ${table} failed (${res.status})`);
  }
  return res.json();
}

export async function sbUpdate(table, matchQuery, patch) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${matchQuery}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify(patch)
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(body || `UPDATE ${table} failed (${res.status})`);
  }
  return res.json();
}

export async function sbDelete(table, matchQuery) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${matchQuery}`, {
    method: 'DELETE',
    headers
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(body || `DELETE ${table} failed (${res.status})`);
  }
}

/** Upload blob/file lên Storage, trả về public URL */
export async function sbUploadImage(path, blob, contentType = 'image/jpeg') {
  const url = `${SUPABASE_URL}/storage/v1/object/${STORAGE_BUCKET}/${path}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      'Content-Type': contentType,
      'x-upsert': 'true'
    },
    body: blob
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(body || `Upload failed (${res.status})`);
  }
  return publicImageUrl(path);
}

export function publicImageUrl(path) {
  return `${SUPABASE_URL}/storage/v1/object/public/${STORAGE_BUCKET}/${path}`;
}
