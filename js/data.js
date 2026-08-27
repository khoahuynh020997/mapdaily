/**
 * data.js - Quản lý dữ liệu qua localStorage (không dùng Supabase)
 * Ảnh được nén rồi lưu dạng data URL ngay trên máy.
 */

import { DEFAULT_DISTRICTS, IMAGE_CONFIG, STORAGE_KEYS, SEED_AGENTS } from './config.js';

export const state = {
    districts: [...DEFAULT_DISTRICTS],
    agents: [],
    currentDistrict: 'Huyện Hòn Đất',
    activeAgentId: null,
    activeMonthForDaily: 1,
    isTotalTonnesVisible: false,
    isMonthTonnesVisible: false,
    loading: false,
    error: null
};

function readJson(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        if (raw == null || raw === '') return fallback;
        return JSON.parse(raw);
    } catch {
        return fallback;
    }
}

function writeJson(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}

function persistAgents() {
    writeJson(STORAGE_KEYS.AGENTS, state.agents);
}

function persistDistricts() {
    writeJson(STORAGE_KEYS.DISTRICTS, state.districts);
}

function persistCurrentDistrict() {
    localStorage.setItem(STORAGE_KEYS.CURRENT_DISTRICT, state.currentDistrict);
}

function normalizeAgents(list) {
    list.forEach((a) => {
        if (!a.dailySales) a.dailySales = {};
        if (!a.farmers) a.farmers = [];
        if (a.image === undefined) a.image = '';
        if (!a.district) a.district = state.currentDistrict;
        if (!a.id) a.id = Date.now().toString();
        if (!a.createdAt) a.createdAt = new Date().toISOString();
        a.targetSales = Number(a.targetSales) || 0;
        if (a.map_query && !a.mapQuery) a.mapQuery = a.map_query;
        if (a.target_sales != null && !a.targetSales) a.targetSales = Number(a.target_sales) || 0;
        if (a.daily_sales && !Object.keys(a.dailySales || {}).length) a.dailySales = a.daily_sales;
    });
}

export async function loadAll() {
    state.loading = true;
    state.error = null;
    try {
        let districts = readJson(STORAGE_KEYS.DISTRICTS, null);
        if (!Array.isArray(districts) || districts.length === 0) {
            districts = readJson(STORAGE_KEYS.LEGACY_DISTRICTS, null);
        }
        if (!Array.isArray(districts) || districts.length === 0) {
            districts = [...DEFAULT_DISTRICTS];
        }

        let agents = readJson(STORAGE_KEYS.AGENTS, null);
        if (!Array.isArray(agents)) {
            agents = readJson(STORAGE_KEYS.LEGACY_AGENTS, null);
        }
        if (!Array.isArray(agents)) {
            agents = SEED_AGENTS.map((a) => ({ ...a, farmers: a.farmers ? a.farmers.map((f) => ({ ...f })) : [], dailySales: { ...(a.dailySales || {}) } }));
        }

        state.districts = districts;
        state.agents = agents;
        normalizeAgents(state.agents);

        const savedDistrict = localStorage.getItem(STORAGE_KEYS.CURRENT_DISTRICT);
        if (savedDistrict && state.districts.includes(savedDistrict)) {
            state.currentDistrict = savedDistrict;
        } else if (state.agents.length && state.districts.includes(state.agents[0].district)) {
            state.currentDistrict = state.agents[0].district;
        } else if (!state.districts.includes(state.currentDistrict) && state.districts.length) {
            state.currentDistrict = state.districts[0];
        }

        persistDistricts();
        persistAgents();
        persistCurrentDistrict();
    } catch (e) {
        console.error(e);
        state.error = e.message || 'Không đọc được dữ liệu localStorage';
        state.agents = [];
        throw e;
    } finally {
        state.loading = false;
    }
}

export async function loadDistricts() {}
export async function loadAgents() {}

export async function saveDistricts() {
    persistDistricts();
    persistAgents();
    persistCurrentDistrict();
}

export async function saveAgents() {
    persistAgents();
}

export async function persistAgent(agent) {
    if (!agent) return;
    const idx = state.agents.findIndex((a) => a.id === agent.id);
    if (idx >= 0) state.agents[idx] = agent;
    persistAgents();
}

export async function saveToLocalStorage(onStatsUpdate) {
    persistAgents();
    persistDistricts();
    persistCurrentDistrict();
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
    persistAgent(newAgent);
    return newAgent;
}

export function updateAgent(id, data) {
    const index = state.agents.findIndex((a) => a.id === id);
    if (index === -1) return null;
    state.agents[index] = { ...state.agents[index], ...data };
    persistAgent(state.agents[index]);
    return state.agents[index];
}

export function deleteAgent(id) {
    state.agents = state.agents.filter((a) => a.id !== id);
    persistAgents();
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
    persistCurrentDistrict();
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
    persistCurrentDistrict();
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
        persistCurrentDistrict();
    }
}

/** Nén ảnh trên canvas rồi trả về data URL (lưu localStorage) */
export function processImageToBase64(file) {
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
                resolve(canvas.toDataURL('image/jpeg', QUALITY));
            };
            img.onerror = reject;
            img.src = e.target.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}
