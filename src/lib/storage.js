import { normalizeData, sampleData } from "./calculations.js";

export const STORAGE_KEY = "fpe-data";
const LEGACY_KEY = "fpe-v1"; // versión 1.0

export function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_KEY);
    if (!raw) return sampleData();
    return normalizeData(JSON.parse(raw));
  } catch {
    return sampleData();
  }
}

/** Devuelve true si se pudo guardar (puede fallar en navegación privada o sin espacio). */
export function saveData(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    localStorage.removeItem(LEGACY_KEY);
    return true;
  } catch {
    return false;
  }
}

export function clearData() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(LEGACY_KEY);
  } catch {
    /* sin acceso a almacenamiento */
  }
}
