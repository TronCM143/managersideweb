import { getAccessToken } from "@/lib/auth";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

function authHeaders() {
    const token = getAccessToken();
    return {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "application/json",
    };
}

export interface Equipment {
    id: string; // The equipment's document ID
    name: string;
    itemCount: number;
    price: number;
    description?: string;
}

export async function fetchAreaEquipments(areaId: string): Promise<Equipment[]> {
    const res = await fetch(`${BACKEND_URL}/api/manager/areas/${areaId}/equipments/`, {
        headers: authHeaders(),
        cache: "no-store",
    });
    if (!res.ok) throw new Error("Failed to fetch area equipments");
    return res.json();
}

export async function addOrUpdateEquipment(
    areaId: string,
    payload: { id?: string; name: string; itemCount: number; price: number; description?: string }
): Promise<void> {
    const res = await fetch(`${BACKEND_URL}/api/manager/areas/${areaId}/equipments/add/`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error("Failed to add or update equipment");
}

export async function deleteEquipment(areaId: string, equipmentId: string): Promise<void> {
    const res = await fetch(`${BACKEND_URL}/api/manager/areas/${areaId}/equipments/${equipmentId}/delete/`, {
        method: "POST", // Django view uses POST for this
        headers: authHeaders(),
    });
    if (!res.ok) throw new Error("Failed to delete equipment");
}
