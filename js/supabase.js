/**
 * Tương thích ngược — KHÔNG gọi mạng.
 * File cũ import sbGet/sbInsert/sbUpsert/sbDelete/sbUploadImage từ đây.
 * Mọi thao tác đều localStorage.getItem / localStorage.setItem.
 */

import { STORAGE_KEYS } from './config.js';

const TABLE_KEYS = {
    districts: STORAGE_KEYS.DISTRICTS,
    agents: STORAGE_KEYS.AGENTS
};

function readTable(table) {
    const key = TABLE_KEYS[table];
    if (!key) return [];
    try {
        const raw = localStorage.getItem(key);
        if (raw == null || raw === '') return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function writeTable(table, rows) {
    const key = TABLE_KEYS[table];
    if (!key) return;
    localStorage.setItem(key, JSON.stringify(rows));
}

/** @deprecated dùng data.js — giữ để bản cache cũ không fetch mạng */
export async function sbGet(table) {
    const rows = readTable(table);
    if (table === 'districts') {
        return rows.map((name, i) =>
            typeof name === 'string' ? { id: String(i), name, sort_order: i } : name
        );
    }
    return rows;
}

export async function sbInsert(table, rows) {
    const list = readTable(table);
    const incoming = Array.isArray(rows) ? rows : [rows];
    if (table === 'districts') {
        const names = list.map((d) => (typeof d === 'string' ? d : d.name));
        incoming.forEach((row) => {
            const name = typeof row === 'string' ? row : row.name;
            if (name && !names.includes(name)) names.push(name);
        });
        writeTable(table, names);
        return names.map((name, i) => ({ id: String(i), name, sort_order: i }));
    }
    incoming.forEach((row) => {
        const idx = list.findIndex((r) => r && r.id === row.id);
        if (idx >= 0) list[idx] = { ...list[idx], ...row };
        else list.unshift(row);
    });
    writeTable(table, list);
    return incoming;
}

export async function sbUpsert(table, rows) {
    return sbInsert(table, rows);
}

export async function sbUpdate(table, matchQuery, patch) {
    const list = readTable(table);
    const idMatch = String(matchQuery || '').match(/id=eq\.(.+)/);
    const id = idMatch ? decodeURIComponent(idMatch[1]) : null;
    if (id) {
        const idx = list.findIndex((r) => r && String(r.id) === String(id));
        if (idx >= 0) list[idx] = { ...list[idx], ...patch };
    }
    writeTable(table, list);
    return list;
}

export async function sbDelete(table, matchQuery) {
    const list = readTable(table);
    const idMatch = String(matchQuery || '').match(/id=eq\.(.+)/);
    const id = idMatch ? decodeURIComponent(idMatch[1]) : null;
    if (table === 'districts' && id) {
        const names = list.filter((_, i) => String(i) !== String(id) && (typeof list[i] === 'string' ? true : String(list[i].id) !== String(id)));
        writeTable(table, names);
        return;
    }
    if (id) writeTable(table, list.filter((r) => r && String(r.id) !== String(id)));
}

/** Không upload — trả data URL nếu nhận blob, không fetch Storage */
export async function sbUploadImage(_path, blob) {
    if (typeof blob === 'string') return blob;
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
}

export function publicImageUrl(path) {
    return path || '';
}

export const SUPABASE_URL = '';
export const SUPABASE_KEY = '';
export const STORAGE_BUCKET = '';
