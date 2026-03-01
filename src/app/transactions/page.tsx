"use client";

import { useEffect, useState, useCallback } from "react";
import { fetchReservations, updateReservationStatus } from "@/lib/transactions";
import type { Reservation, StatusFilter, Slot } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
    Search,
    X,
    Clock,
    Phone,
    CheckCircle,
    XCircle,
    ReceiptText,
    RefreshCw,
    PhilippinePeso,
} from "lucide-react";
import { format, parseISO } from "date-fns";
import { cn } from "@/lib/utils";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatTime(raw: string): string {
    try {
        const s = raw.trim();
        // HH:MM (24-hour)
        if (/^\d{1,2}:\d{2}$/.test(s)) {
            const [h, m] = s.split(":").map(Number);
            const d = new Date(0, 0, 0, h, m);
            return format(d, "h:mm a");
        }
        // already 12-hour
        const d = new Date(`1970-01-01 ${s}`);
        if (!isNaN(d.getTime())) return format(d, "h:mm a");
        return s;
    } catch {
        return raw;
    }
}

function groupSlotsByDate(slots: Slot[]): Record<string, Slot[]> {
    const groups: Record<string, Slot[]> = {};
    for (const slot of slots) {
        groups[slot.date] = groups[slot.date] ?? [];
        groups[slot.date].push(slot);
    }
    return groups;
}

function statusBadge(isApproved: boolean | null) {
    if (isApproved === true)
        return <Badge className="bg-emerald-500/15 text-emerald-400 border-emerald-500/30 border hover:bg-emerald-500/20">Approved</Badge>;
    if (isApproved === false)
        return <Badge className="bg-red-500/15 text-red-400 border-red-500/30 border hover:bg-red-500/20">Rejected</Badge>;
    return <Badge className="bg-amber-500/15 text-amber-400 border-amber-500/30 border hover:bg-amber-500/20">Pending</Badge>;
}

// ─── Reservation Card ─────────────────────────────────────────────────────────

function ReservationCard({
    tx,
    onApprove,
    onReject,
    loading,
}: {
    tx: Reservation;
    onApprove: () => void;
    onReject: () => void;
    loading: boolean;
}) {
    const isPending = tx.isApproved === null;
    const grouped = groupSlotsByDate(tx.slots);
    const sortedDates = Object.keys(grouped).sort();

    let formattedDate = "";
    try {
        formattedDate = format(parseISO(tx.createdAt), "MMM dd, yyyy · hh:mm a");
    } catch {
        formattedDate = tx.createdAt;
    }

    return (
        <Card className="border-border/60 bg-card/60 backdrop-blur-sm transition-all hover:border-border">
            <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2 flex-wrap">
                    <div>
                        <p className="text-base font-semibold leading-tight">
                            {tx.lastName}, {tx.firstName}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">{formattedDate}</p>
                    </div>
                    {statusBadge(tx.isApproved)}
                </div>
            </CardHeader>

            <CardContent className="space-y-4">
                {/* Amount + GCash */}
                <div className="flex flex-wrap gap-4">
                    <div className="flex items-center gap-1.5 text-sm text-emerald-400 font-semibold">
                        <PhilippinePeso className="w-4 h-4" />
                        {Number(tx.amount).toLocaleString()}
                    </div>
                    <div className="flex items-center gap-1.5 text-sm text-blue-400 font-semibold">
                        <Phone className="w-4 h-4" />
                        {tx.gcashNumber}
                    </div>
                </div>

                {/* Slots grouped by date */}
                {tx.slots.length > 0 && (
                    <div className="space-y-3">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Booked Slots
                        </p>
                        {sortedDates.map((date) => {
                            let label = date;
                            try { label = format(parseISO(date), "MMM d, yyyy"); } catch { }
                            return (
                                <div key={date} className="space-y-1.5">
                                    <p className="text-sm font-semibold text-foreground">{label}</p>
                                    <div className="h-px w-20 bg-border" />
                                    {grouped[date].map((slot, i) => (
                                        <div key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                                            <Clock className="w-3.5 h-3.5 shrink-0" />
                                            <span>{formatTime(slot.startTime)} – {formatTime(slot.endTime)}</span>
                                        </div>
                                    ))}
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Approve / Reject buttons */}
                {isPending && (
                    <div className="flex gap-2 pt-1">
                        {/* Reject */}
                        <Button
                            variant="outline"
                            size="sm"
                            className="flex-1 border-red-500/30 text-red-400 hover:bg-red-500/10 hover:text-red-300"
                            onClick={onReject}
                            disabled={loading}
                        >
                            <XCircle className="w-4 h-4 mr-1.5" />
                            Reject
                        </Button>

                        {/* Approve — with confirmation dialog */}
                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button
                                    size="sm"
                                    className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white"
                                    disabled={loading}
                                >
                                    <CheckCircle className="w-4 h-4 mr-1.5" />
                                    Approve
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Approve this reservation?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        This will lock the time slots permanently. This action cannot be undone.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction
                                        className="bg-emerald-600 hover:bg-emerald-500"
                                        onClick={onApprove}
                                    >
                                        Yes, Approve
                                    </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

// ─── Status Filter Tabs ───────────────────────────────────────────────────────

const TABS: { label: string; value: StatusFilter; color: string }[] = [
    { label: "All", value: "all", color: "text-foreground" },
    { label: "Approved", value: "approved", color: "text-emerald-400" },
    { label: "Pending", value: "pending", color: "text-amber-400" },
    { label: "Rejected", value: "rejected", color: "text-red-400" },
];

function StatusTabs({
    selected,
    onChange,
    counts,
}: {
    selected: StatusFilter;
    onChange: (v: StatusFilter) => void;
    counts: Record<StatusFilter, number>;
}) {
    return (
        <div className="flex gap-1 p-1 bg-muted/40 rounded-xl border border-border/50 w-full">
            {TABS.map((tab) => (
                <button
                    key={tab.value}
                    onClick={() => onChange(tab.value)}
                    className={cn(
                        "flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all",
                        selected === tab.value
                            ? "bg-background shadow-sm text-foreground"
                            : "text-muted-foreground hover:text-foreground"
                    )}
                >
                    <span className={selected === tab.value ? tab.color : ""}>{tab.label}</span>
                    <span
                        className={cn(
                            "text-xs px-1.5 py-0.5 rounded-full font-semibold tabular-nums",
                            selected === tab.value ? "bg-muted text-foreground" : "text-muted-foreground"
                        )}
                    >
                        {counts[tab.value]}
                    </span>
                </button>
            ))}
        </div>
    );
}

// ─── Toast-style notification ─────────────────────────────────────────────────

function Toast({ message, type }: { message: string; type: "success" | "error" | "warning" }) {
    const styles = {
        success: "bg-emerald-500/15 border-emerald-500/30 text-emerald-400",
        error: "bg-red-500/15 border-red-500/30 text-red-400",
        warning: "bg-amber-500/15 border-amber-500/30 text-amber-400",
    };
    return (
        <div className={cn("fixed bottom-6 right-6 z-50 border px-4 py-3 rounded-xl text-sm font-medium shadow-lg backdrop-blur-sm", styles[type])}>
            {message}
        </div>
    );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function TransactionsPage() {
    const [reservations, setReservations] = useState<Reservation[]>([]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState<string | null>(null);
    const [status, setStatus] = useState<StatusFilter>("all");
    const [search, setSearch] = useState("");
    const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "warning" } | null>(null);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const data = await fetchReservations();
            setReservations(data);
        } catch {
            showToast("Failed to load reservations.", "error");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    function showToast(message: string, type: "success" | "error" | "warning") {
        setToast({ message, type });
        setTimeout(() => setToast(null), 4000);
    }

    async function handleAction(id: string, action: boolean) {
        setActionLoading(id);
        try {
            const res = await updateReservationStatus(id, action);
            if (res.code === 200) {
                showToast(action ? "✅ Reservation approved!" : "Reservation rejected.", action ? "success" : "error");
                load();
            } else if (res.code === 409) {
                showToast(res.message ?? "Time slot conflict detected.", "warning");
            } else {
                showToast(res.error ?? "Failed to update reservation.", "error");
            }
        } catch {
            showToast("Network error. Please try again.", "error");
        } finally {
            setActionLoading(null);
        }
    }

    // Counts for tab badges
    const counts: Record<StatusFilter, number> = {
        all: reservations.length,
        approved: reservations.filter((r) => r.isApproved === true).length,
        pending: reservations.filter((r) => r.isApproved === null).length,
        rejected: reservations.filter((r) => r.isApproved === false).length,
    };

    // Filtered list — mirrors Flutter's filteredReservations getter
    const filtered = reservations.filter((r) => {
        const matchesStatus =
            status === "all" ||
            (status === "approved" && r.isApproved === true) ||
            (status === "rejected" && r.isApproved === false) ||
            (status === "pending" && r.isApproved === null);

        const q = search.toLowerCase();
        const matchesSearch =
            !q ||
            `${r.firstName} ${r.lastName}`.toLowerCase().includes(q) ||
            r.gcashNumber.toLowerCase().includes(q) ||
            r.id.toLowerCase().includes(q);

        return matchesStatus && matchesSearch;
    });

    return (
        <div className="p-4 md:p-8 max-w-5xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Transactions</h2>
                    <p className="text-muted-foreground text-sm mt-1">
                        Manage booking requests and approve or reject reservations.
                    </p>
                </div>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={load}
                    disabled={loading}
                    className="gap-1.5"
                >
                    <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
                    Refresh
                </Button>
            </div>

            {/* Search bar */}
            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <Input
                    className="pl-9 pr-9"
                    placeholder="Search by name, GCash number or booking ID…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
                {search && (
                    <button
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        onClick={() => setSearch("")}
                    >
                        <X className="w-4 h-4" />
                    </button>
                )}
            </div>

            {/* Status filter tabs */}
            <StatusTabs selected={status} onChange={setStatus} counts={counts} />

            {/* Content */}
            {loading ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <Card key={i} className="h-52 animate-pulse bg-muted/40 border-border/40" />
                    ))}
                </div>
            ) : filtered.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-center gap-3">
                    <ReceiptText className="w-14 h-14 text-muted-foreground/40" />
                    <p className="text-base font-medium text-muted-foreground">
                        {reservations.length === 0
                            ? "No transactions found in the system."
                            : `No ${status === "all" ? "" : status + " "}transactions match your search.`}
                    </p>
                    {status !== "all" && (
                        <p className="text-sm text-muted-foreground/70">Try switching to another filter.</p>
                    )}
                </div>
            ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {filtered.map((tx) => (
                        <ReservationCard
                            key={tx.id}
                            tx={tx}
                            loading={actionLoading === tx.id}
                            onApprove={() => handleAction(tx.id, true)}
                            onReject={() => handleAction(tx.id, false)}
                        />
                    ))}
                </div>
            )}

            {/* Toast notification */}
            {toast && <Toast message={toast.message} type={toast.type} />}
        </div>
    );
}
