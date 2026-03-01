const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

export interface LoginResponse {
    success: boolean;
    message?: string;
    user?: {
        username: string;
        is_superuser: boolean;
    };
    access?: string;
    refresh?: string;
    managerUid?: string;
}

export interface CreateAccountResponse {
    success: boolean;
    message?: string;
    managerId?: string;
}

/**
 * Login as a manager — mirrors Flutter's login() function.
 * On success, stores the JWT tokens in localStorage.
 */
export async function loginManager(
    username: string,
    password: string
): Promise<LoginResponse> {
    if (!username || !password) {
        return { success: false, message: "Username and password are required." };
    }

    try {
        const res = await fetch(`${BACKEND_URL}/api/manager/login/`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Accept: "application/json",
            },
            body: JSON.stringify({
                username: username.trim(),
                password: password.trim(),
            }),
        });

        const data = await res.json();

        if (res.ok) {
            // Persist session — mirrors Flutter SharedPreferences
            localStorage.setItem("manager_uid", data.managerUid ?? "");
            localStorage.setItem("admin_access", data.access ?? "");
            localStorage.setItem("admin_refresh", data.refresh ?? "");
            localStorage.setItem("admin_username", data.user?.username ?? "");
            localStorage.setItem(
                "is_superuser",
                String(data.user?.is_superuser ?? false)
            );

            // Also set a cookie so Next.js middleware can read it server-side
            const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toUTCString();
            document.cookie = `admin_access=${data.access ?? ""}; path=/; expires=${expires}; SameSite=Lax`;

            return { success: true, user: data.user };
        } else {
            return {
                success: false,
                message: data.error ?? "Login failed. Please check your credentials.",
            };
        }
    } catch (e) {
        return { success: false, message: "Server error. Please try again." };
    }
}


export async function createManagerAccount(payload: {
    username: string;
    password: string;
    firstName: string;
    lastName: string;
    phoneNumber: string;
}): Promise<CreateAccountResponse> {
    try {
        const res = await fetch(`${BACKEND_URL}/api/manager/create-account/`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Accept: "application/json",
            },
            body: JSON.stringify({
                username: payload.username.trim(),
                password: payload.password.trim(),
                first_name: payload.firstName.trim(),
                last_name: payload.lastName.trim(),
                phoneNumber: payload.phoneNumber.trim(),
            }),
        });

        const data = await res.json();

        if (res.status === 200 || res.status === 201) {
            return { success: true, managerId: data.manager_id };
        } else {
            return {
                success: false,
                message: data.error ?? "Account creation failed.",
            };
        }
    } catch (e) {
        return { success: false, message: "Server error. Please try again." };
    }
}

/** Returns the stored access token or null */
export function getAccessToken(): string | null {
    if (typeof window === "undefined") return null;
    return localStorage.getItem("admin_access");
}

/** Clears all session data — logout */
export function clearSession() {
    localStorage.removeItem("manager_uid");
    localStorage.removeItem("admin_access");
    localStorage.removeItem("admin_refresh");
    localStorage.removeItem("admin_username");
    localStorage.removeItem("is_superuser");
    // Clear the cookie used by middleware
    document.cookie = "admin_access=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
}

/** Simple check: has the user logged in? */
export function isLoggedIn(): boolean {
    if (typeof window === "undefined") return false;
    return !!localStorage.getItem("admin_access");
}
