// Types mirroring Flutter's variables.dart

export interface Slot {
    date: string;       // e.g. "2025-02-14"
    startTime: string;  // e.g. "14:00" or "2:00 PM"
    endTime: string;    // e.g. "16:00" or "4:00 PM"
}

export interface Reservation {
    id: string;
    firstName: string;
    lastName: string;
    gcashNumber: string;
    amount: number;
    isApproved: boolean | null;
    createdAt: string;  // ISO string from backend (already +08:00)
    slots: Slot[];
    courtName?: string;
    areaName?: string;
    email?: string;
}

export type StatusFilter = "all" | "pending" | "approved" | "rejected";

export interface Court {
    id: string;
    name: string;
    status: "available" | "unavailable" | string;
    rate: number;
    imageUrl?: string;
}

export interface Area {
    id: string;
    name: string;
    latitude: number;
    longitude: number;
    openingTime: string;
    closingTime: string;
    areaImageUrl?: string;
    status: string;
    courts: Court[];
    address: string[]; // [region, province, city, barangay, street]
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

export interface MembershipDraft {
    name: string;
    price: number;
    areaId: string | null;
    areaName?: string;
    courtId: string | null;
    courtName?: string;
    durationType: "weekly" | "monthly" | string;
    durationValue: number;
    inclusions: { name: string; quantity: number }[];
}
