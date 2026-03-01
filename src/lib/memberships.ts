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

export interface Membership {
    id: string;
    managerId: string;
    areaId: string | null;
    courtId: string | null;
    name: string;
    price: number;
    durationType: "weekly" | "monthly" | string;
    durationValue: number;
    inclusions: string[];
    createdAt: string;
}

export async function fetchMemberships(): Promise<Membership[]> {
    const res = await fetch(`${BACKEND_URL}/api/manager/membership/list/`, {
        headers: authHeaders(),
        cache: "no-store",
    });
    if (!res.ok) throw new Error("Failed to fetch memberships");
    return res.json();
}

export async function createMembership(payload: any): Promise<void> {
    const res = await fetch(`${BACKEND_URL}/api/manager/membership/add/`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error("Failed to create membership");
}

export async function deleteMembership(membershipId: string): Promise<void> {
    const res = await fetch(`${BACKEND_URL}/api/manager/membership/delete/${membershipId}/`, {
        method: "POST", // Backend uses POST for delete here
        headers: authHeaders(),
    });
    if (!res.ok) throw new Error("Failed to delete membership");
}
