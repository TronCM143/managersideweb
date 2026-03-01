// PSGC API service — mirrors Flutter's PSGCService
// Uses https://psgc.gitlab.io/api/

const PSGC_BASE = "https://psgc.gitlab.io/api";

export interface PSGCItem {
    code: string;
    name: string;
}

export async function getRegions(): Promise<PSGCItem[]> {
    const res = await fetch(`${PSGC_BASE}/regions/`);
    return res.json();
}

export async function getProvinces(regionCode: string): Promise<PSGCItem[]> {
    const res = await fetch(`${PSGC_BASE}/regions/${regionCode}/provinces/`);
    return res.json();
}

export async function getCitiesMunicipalities(provinceCode: string): Promise<PSGCItem[]> {
    const res = await fetch(
        `${PSGC_BASE}/provinces/${provinceCode}/cities-municipalities/`
    );
    return res.json();
}

export async function getBarangays(cityCode: string): Promise<PSGCItem[]> {
    const res = await fetch(
        `${PSGC_BASE}/cities-municipalities/${cityCode}/barangays/`
    );
    return res.json();
}
