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

export interface Client {
    id: string;
    name: string;
    profileImageUrl: string;
    lastTransactionDate: string | null;
    lastTransactionAmount: number;
}

export interface ClientsResponse {
    count: number;
    clients: Client[];
}

export async function fetchClients(): Promise<ClientsResponse> {
    const res = await fetch(`${BACKEND_URL}/api/manager/clients/`, {
        headers: authHeaders(),
        cache: "no-store",
    });

    if (!res.ok) throw new Error("Failed to fetch clients");
    return res.json();
}
