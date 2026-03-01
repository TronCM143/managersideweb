import { getAccessToken } from "@/lib/auth";
import type { Area, Court } from "@/lib/types";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

function authHeaders(contentType = "application/json") {
    const token = getAccessToken();
    return {
        Authorization: `Bearer ${token}`,
        "Content-Type": contentType,
        Accept: "application/json",
    };
}

export async function fetchAreas(): Promise<Area[]> {
    const res = await fetch(`${BACKEND_URL}/api/manager/areas/`, {
        headers: authHeaders(),
        cache: "no-store",
    });
    if (!res.ok) throw new Error("Failed to fetch areas");
    return res.json();
}

export async function fetchCourts(areaId: string): Promise<Court[]> {
    const res = await fetch(
        `${BACKEND_URL}/api/manager/courts/?areaId=${areaId}`,
        { headers: authHeaders(), cache: "no-store" }
    );
    if (!res.ok) throw new Error("Failed to fetch courts");
    return res.json();
}

export interface CreateAreaPayload {
    name: string;
    latitude: number;
    longitude: number;
    openingTime: string;
    closingTime: string;
    areaImageUrl: string;
    managerUid: string;
    status: string;
    address: string[];
}

export async function createArea(payload: CreateAreaPayload): Promise<string> {
    const token = getAccessToken();
    const body = new FormData();
    Object.entries(payload).forEach(([k, v]) => {
        if (k === "address") {
            body.append(k, JSON.stringify(v));
        } else {
            body.append(k, String(v));
        }
    });

    const res = await fetch(`${BACKEND_URL}/api/manager/areas/create/`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body,
    });
    if (!res.ok) throw new Error(await res.text());
    const data = await res.json();
    return data.areaId;
}

export async function updateArea(
    id: string,
    payload: Partial<CreateAreaPayload>
): Promise<void> {
    const res = await fetch(`${BACKEND_URL}/api/manager/areas/${id}/`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(await res.text());
}

export async function toggleCourtStatus(
    courtId: string,
    status: "available" | "unavailable"
): Promise<void> {
    const res = await fetch(
        `${BACKEND_URL}/api/manager/courts/${courtId}/status/`,
        {
            method: "PATCH",
            headers: authHeaders(),
            body: JSON.stringify({ status }),
        }
    );
    if (!res.ok) throw new Error("Failed to update court status");
}

export async function deleteCourt(courtId: string): Promise<void> {
    const res = await fetch(
        `${BACKEND_URL}/api/manager/courts/${courtId}/`,
        {
            method: "DELETE",
            headers: authHeaders(),
        }
    );
    if (!res.ok && res.status !== 204) throw new Error("Failed to delete court");
}

export interface CreateCourtPayload {
    name: string;
    areaId: string;
    rate: number;
    managerUid: string;
    imageUrl?: string;
}

export async function createCourt(payload: CreateCourtPayload): Promise<void> {
    const res = await fetch(`${BACKEND_URL}/api/manager/courts/create/`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(await res.text());
}

export interface UpdateCourtPayload {
    name?: string;
    rate?: number;
    imageUrl?: string;
}

export async function updateCourt(courtId: string, payload: UpdateCourtPayload): Promise<void> {
    const res = await fetch(`${BACKEND_URL}/api/manager/courts/${courtId}/`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(await res.text());
}
