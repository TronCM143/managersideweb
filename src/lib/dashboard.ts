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

export interface DashboardSummary {
    areas: number;
    courts: number;
}

export async function fetchDashboardSummary(): Promise<DashboardSummary> {
    const res = await fetch(`${BACKEND_URL}/api/manager/dashboard-summary/`, {
        headers: authHeaders(),
        cache: "no-store",
    });
    if (!res.ok) throw new Error("Failed to fetch dashboard summary");
    return res.json();
}

export interface MonthlySales {
    totalSales: number;
}

export async function fetchMonthlySales(): Promise<MonthlySales> {
    // The backend endpoint requires the manager_uid, which is in local storage. 
    // Usually NextJS fetch should happen client-side if it needs localStorage,
    // or we extract the UID from the token on the server.
    // To make it easy, this will be called from a Client Component that reads localStorage.
    const managerUid = typeof window !== "undefined" ? localStorage.getItem("manager_uid") : "";

    if (!managerUid) return { totalSales: 0 };

    const res = await fetch(`${BACKEND_URL}/api/manager/transaction/monthly_sales/?manager_uid=${managerUid}`, {
        headers: authHeaders(),
        cache: "no-store",
    });
    if (!res.ok) throw new Error("Failed to fetch monthly sales");
    return res.json();
}

export interface ActivityDataPoint {
    date: string;
    transactions: number;
    reservationMinutes: number;
}

export async function fetchActivityChart(range: "1m" | "3m" | "6m" = "6m"): Promise<ActivityDataPoint[]> {
    const res = await fetch(`${BACKEND_URL}/api/manager/activity-chart/?range=${range}`, {
        headers: authHeaders(),
        cache: "no-store",
    });
    if (!res.ok) throw new Error("Failed to fetch activity chart");
    return res.json();
}

export interface OccupiedCourt {
    court_id: string;
    court_name: string;
    start_time: string;
    end_time: string;
    customer: string;
    minutes_remaining: number;
}

export interface OccupiedArea {
    area_id: string;
    area_name: string;
    occupied_courts: OccupiedCourt[];
}

export interface CurrentlyOccupiedResponse {
    success: boolean;
    count: number;
    timestamp: string;
    occupied_areas: OccupiedArea[];
}

export async function fetchCurrentlyOccupied(): Promise<CurrentlyOccupiedResponse> {
    const res = await fetch(`${BACKEND_URL}/api/manager/currently-occupied/`, {
        headers: authHeaders(),
        cache: "no-store",
    });
    if (!res.ok) throw new Error("Failed to fetch currently occupied courts");
    return res.json();
}

export interface RevenueMonth {
    label: string;
    year: number;
    month: number;
    total: number;
}

export interface Last6MonthsRevenueResponse {
    range: string;
    months: RevenueMonth[];
    totalReservationsScanned: number;
    totalUsedInPeriod: number;
}

export async function fetchLast6MonthsRevenue(): Promise<Last6MonthsRevenueResponse> {
    const managerUid = typeof window !== "undefined" ? localStorage.getItem("manager_uid") : "";
    if (!managerUid) throw new Error("No manager UID found");

    const res = await fetch(`${BACKEND_URL}/api/manager/transaction/last_six_month_revenue/?manager_uid=${managerUid}`, {
        headers: authHeaders(),
        cache: "no-store",
    });
    if (!res.ok) throw new Error("Failed to fetch 6-month revenue");
    return res.json();
}

export interface CalendarDensityPoint {
    date: string;
    percentage: number;
}

export async function fetchCalendarDensity(): Promise<CalendarDensityPoint[]> {
    const res = await fetch(`${BACKEND_URL}/api/manager/calendar-density/`, {
        headers: authHeaders(),
        cache: "no-store",
    });
    if (!res.ok) throw new Error("Failed to fetch calendar density");
    return res.json();
}
