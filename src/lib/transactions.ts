import { getAccessToken } from "@/lib/auth";
import type { Reservation } from "@/lib/types";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

function authHeaders() {
    const token = getAccessToken();
    return {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "application/json",
    };
}

/** Fetch all reservations for the logged-in manager */
export async function fetchReservations(): Promise<Reservation[]> {
    const res = await fetch(`${BACKEND_URL}/api/manager/reservations/all/`, {
        headers: authHeaders(),
        cache: "no-store",
    });

    if (!res.ok) throw new Error("Failed to fetch reservations");
    return res.json();
}

/** Approve or reject a reservation — mirrors Flutter's _updateStatus() */
export async function updateReservationStatus(
    id: string,
    action: boolean
): Promise<{ status?: string; error?: string; message?: string; code?: number }> {
    const res = await fetch(
        `${BACKEND_URL}/api/manager/reservationApproval/${id}/`,
        {
            method: "POST",
            headers: authHeaders(),
            body: JSON.stringify({ action }),
        }
    );

    const data = await res.json();
    return { ...data, code: res.status };
}
