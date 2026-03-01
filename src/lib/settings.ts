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

export interface ManagerProfile {
    username: string;
    firstName: string;
    lastName: string;
    fullName: string;
    phoneNumber: string;
}

export async function fetchProfile(): Promise<ManagerProfile> {
    const res = await fetch(`${BACKEND_URL}/api/manager/manage_account/`, {
        headers: authHeaders(),
        cache: "no-store",
    });
    if (!res.ok) throw new Error("Failed to fetch profile");
    return res.json();
}

export async function updateProfile(payload: Partial<ManagerProfile>): Promise<void> {
    const res = await fetch(`${BACKEND_URL}/api/manager/manage_account/`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error("Failed to update profile");
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<{ success?: boolean; error?: string }> {
    const res = await fetch(`${BACKEND_URL}/api/manager/settings/change-pass/`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
            current_password: currentPassword.trim(),
            new_password: newPassword.trim(),
        }),
    });
    const data = await res.json();
    if (!res.ok) return { error: data.error || "Failed to change password" };
    return { success: true };
}

export async function fetchQRCode(): Promise<string | null> {
    const res = await fetch(`${BACKEND_URL}/api/manager/account/qrcode/`, {
        headers: authHeaders(),
        cache: "no-store",
    });
    const data = await res.json();
    return data.qrCode;
}

export async function updateQRCode(qrCodeUrl: string): Promise<void> {
    const res = await fetch(`${BACKEND_URL}/api/manager/account/qrcode/`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({ qrCode: qrCodeUrl }),
    });
    if (!res.ok) throw new Error("Failed to update QR code");
}
