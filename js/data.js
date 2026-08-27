/**
 * data.js - Quản lý dữ liệu qua Supabase (+ Storage cho ảnh)
 * Không seed đại lý mẫu — người dùng tự nhập.
 */

import { DEFAULT_DISTRICTS, IMAGE_CONFIG } from './config.js';
import { sbGet, sbInsert, sbUpsert, sbDelete, sbUploadImage } from './supabase.js';

export const state = {
    districts: [...DEFAULT_DISTRICTS],
    agents: [],
    currentDistrict: 'Huyện Gò Quao',
    activeAgentId: null,
    activeMonthForDaily: 1,
    isTotalTonnesVisible: false,
    isMonthTonnesVisible: false,
    loading: false,
    error: null
};

function normalizeAgents(list) {
    list.forEach((a) => {
        if (!a.dailySales) a.dailySales = {};
        if (!a.farmers) a.farmers = [];
        if (a.image === undefined) a.image = '';
        if (!a.district) a.district = state.currentDistrict;
    });
}

function rowToAgent(row) {
    return {
        id: row.id,
        district: row.district || '',
        name: row.name || '',
        owner: row.owner || '',
        phone: row.phone || '',
        address: row.address || '',
        mapQuery: row.map_query || '',
        note: row.note || '',
        targetSales: Number(row.target_sales) || 0,
        dailySales: row.daily_sales || {},
        image: row.image || '',
        farmers: Array.isArray(row.farmers) ? row.farmers : [],
        createdAt: row.created_at || new Date().toISOString()
    };
}

function agentToRow(agent) {
    return {
        id: String(agent.id),
        district: agent.district || '',
        name: agent.name || '',
        owner: agent.owner || '',
        phone: agent.phone || '',
        address: agent.address || '',
        map_query: agent.mapQuery || '',
        note: agent.note || '',
        target_sales: Number(agent.targetSales) || 0,
        daily_sales: agent.dailySales || {},
        image: agent.image || '',
        farmers: agent.farmers || [],
        created_at: agent.createdAt || new Date().toISOString(),
        updated_at: new Date().toISOString()
    };
}

export async function loadAll() {
    state.loading = true;
    state.error = null;
    try {
        const [districtRows, agentRows] = await Promise.all([
            sbGet('districts', 'select=name,sort_order&order=sort_order.asc'),
            sbGet('agents', 'select=*&order=created_at.desc')
        ]);

        if (Array.isArray(districtRows) && districtRows.length > 0) {
            state.districts = districtRows.map((d) => d.name);
        } else {
            // Chỉ seed danh sách huyện Kiên Giang (không seed đại lý)
            state.districts = [...DEFAULT_DISTRICTS];
            await sbInsert(
                'districts',
                DEFAULT_DISTRICTS.map((name, i) => ({ name, sort_order: i }))
            );
        }

        state.agents = Array.isArray(agentRows) ? agentRows.map(rowToAgent) : [];
        normalizeAgents(state.agents);

        if (!state.districts.includes(state.currentDistrict) && state.districts.length) {
            state.currentDistrict = state.districts[0];
        }
    } catch (e) {
        console.error(e);
        state.error = e.message || 'Không kết nối được Supabase';
        state.agents = [];
        throw e;
    } finally {
        state.loading = false;
    }
}

export async function loadDistricts() {}
export async function loadAgents() {}

export async function saveDistricts() {
    try {
        const existing = await sbGet('districts', 'select=id,name');
        const keep = new Set(state.districts);
        for (const row of existing) {
            if (!keep.has(row.name)) {
                await sbDelete('districts', `id=eq.${row.id}`);
            }
        }
        const names = new Set((existing || []).map((r) => r.name));
        const toAdd = state.districts
            .map((name, i) => ({ name, sort_order: i }))
            .filter((d) => !names.has(d.name));
        if (toAdd.length) await sbInsert('districts', toAdd);
    } catch (e) {
        console.error('saveDistricts', e);
        throw e;
    }
}

export async function saveAgents() {
    if (!state.agents.length) return;
    await sbUpsert('agents', state.agents.map(agentToRow));
}

export async function persistAgent(agent) {
    if (!agent) return;
    await sbUpsert('agents', [agentToRow(agent)]);
}

export async function saveToLocalStorage(onStatsUpdate) {
    try {
        if (state.activeAgentId) {
            const agent = findAgent(state.activeAgentId);
            if (agent) await persistAgent(agent);
        } else {
            await saveAgents();
        }
    } catch (e) {
        console.error(e);
        throw e;
    }
    if (typeof onStatsUpdate === 'function') onStatsUpdate();
}

export function getAgentTotalTonnes(agent) {
    let total = 0;
    const dailySales = agent.dailySales || {};
    for (let m = 1; m <= 12; m++) {
        const daysObj = dailySales[m] || dailySales[String(m)] || {};
        for (const d in daysObj) total += Number(daysObj[d]) || 0;
    }
    return total;
}

export function getMonthTotalTonnes(agent, month) {
    let total = 0;
    const daysObj = (agent.dailySales || {})[month] || (agent.dailySales || {})[String(month)] || {};
    for (const d in daysObj) total += Number(daysObj[d]) || 0;
    return total;
}

export function getDaysInMonth(month, year = new Date().getFullYear()) {
    return new Date(year, month, 0).getDate();
}

export function formatTon(amount) {
    return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(amount);
}

export function findAgent(id) {
    return state.agents.find((a) => a.id === id);
}

export function addAgent(data) {
    const newAgent = {
        id: Date.now().toString(),
        targetSales: 50,
        dailySales: {},
        image: '',
        farmers: [],
        createdAt: new Date().toISOString(),
        ...data
    };
    state.agents.unshift(newAgent);
    persistAgent(newAgent).catch(console.error);
    return newAgent;
}

export function updateAgent(id, data) {
    const index = state.agents.findIndex((a) => a.id === id);
    if (index === -1) return null;
    state.agents[index] = { ...state.agents[index], ...data };
    persistAgent(state.agents[index]).catch(console.error);
    return state.agents[index];
}

export function deleteAgent(id) {
    state.agents = state.agents.filter((a) => a.id !== id);
    sbDelete('agents', `id=eq.${encodeURIComponent(id)}`).catch(console.error);
}

export function addFarmer(agentId, farmerData) {
    const agent = findAgent(agentId);
    if (!agent) return null;
    if (!agent.farmers) agent.farmers = [];
    const farmer = { id: Date.now().toString(), ...farmerData };
    agent.farmers.unshift(farmer);
    return farmer;
}

export function updateFarmer(agentId, farmerId, data) {
    const agent = findAgent(agentId);
    if (!agent || !agent.farmers) return null;
    const idx = agent.farmers.findIndex((f) => f.id === farmerId);
    if (idx === -1) return null;
    agent.farmers[idx] = { ...agent.farmers[idx], ...data };
    return agent.farmers[idx];
}

export function deleteFarmer(agentId, farmerId) {
    const agent = findAgent(agentId);
    if (!agent || !agent.farmers) return;
    agent.farmers = agent.farmers.filter((f) => f.id !== farmerId);
}

export function addDistrict(name) {
    if (state.districts.includes(name)) return false;
    state.districts.push(name);
    state.currentDistrict = name;
    return true;
}

export function renameDistrict(oldName, newName) {
    const idx = state.districts.indexOf(oldName);
    if (idx === -1) return false;
    state.districts[idx] = newName;
    state.agents.forEach((a) => {
        if (a.district === oldName) a.district = newName;
    });
    if (state.currentDistrict === oldName) state.currentDistrict = newName;
    return true;
}

export function canDeleteDistrict(name) {
    const count = state.agents.filter((a) => a.district === name).length;
    if (count > 0) return { success: false, count };
    return { success: true };
}

export function removeDistrict(name) {
    state.districts = state.districts.filter((d) => d !== name);
    if (state.currentDistrict === name && state.districts.length > 0) {
        state.currentDistrict = state.districts[0];
    }
}

/** Nén ảnh trên canvas rồi upload Storage → trả về public URL */
export async function processAndUploadImage(file, folder = 'misc') {
    const blob = await compressImageToBlob(file);
    const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
    return sbUploadImage(path, blob, 'image/jpeg');
}

/** @deprecated dùng processAndUploadImage */
export function processImageToBase64(file) {
    return processAndUploadImage(file, 'legacy');
}

function compressImageToBlob(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');
                const { WIDTH, HEIGHT, QUALITY, ASPECT } = IMAGE_CONFIG;
                let renderWidth, renderHeight, offsetX = 0, offsetY = 0;
                if (img.width / img.height > ASPECT) {
                    renderHeight = img.height;
                    renderWidth = img.height * ASPECT;
                    offsetX = (img.width - renderWidth) / 2;
                } else {
                    renderWidth = img.width;
                    renderHeight = img.width / ASPECT;
                    offsetY = (img.height - renderHeight) / 2;
                }
                canvas.width = WIDTH;
                canvas.height = HEIGHT;
                ctx.drawImage(img, offsetX, offsetY, renderWidth, renderHeight, 0, 0, WIDTH, HEIGHT);
                canvas.toBlob(
                    (blob) => {
                        if (!blob) reject(new Error('Không tạo được ảnh'));
                        else resolve(blob);
                    },
                    'image/jpeg',
                    QUALITY
                );
            };
            img.onerror = reject;
            img.src = e.target.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}
