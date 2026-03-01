"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { fetchCurrentlyOccupied, CurrentlyOccupiedResponse } from "@/lib/dashboard";
import { fetchReservations, updateReservationStatus } from "@/lib/transactions";
import type { Reservation } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Check, X, Clock, User, Hash, ArrowRight } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { format } from "date-fns";

export default function AppointmentsTab() {
    const [occupied, setOccupied] = useState<CurrentlyOccupiedResponse | null>(null);
    const [reservations, setReservations] = useState<Reservation[]>([]);
    const [loading, setLoading] = useState(true);

    const loadData = async () => {
        try {
            const [occ, res] = await Promise.all([
                fetchCurrentlyOccupied(),
                fetchReservations(),
            ]);
            setOccupied(occ);
            setReservations(res.filter(r => r.isApproved === null).slice(0, 5)); // Only show top 5 pending
        } catch (error) {
            console.error("Failed to load appointments data:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    const handleAction = async (id: string, action: boolean) => {
        const result = await updateReservationStatus(id, action);
        if (result.code === 200 || result.code === 201) {
            toast.success(action ? "Approved" : "Rejected", {
                description: `Reservation ${id} has been processed.`,
            });
            loadData();
        } else {
            toast.error("Error", {
                description: result.error || "Failed to update status",
            });
        }
    };

    if (loading) return <div className="p-4 text-muted-foreground animate-pulse">Synchronizing schedules...</div>;

    return (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
            {/* Scheduled Games (Today's Occupied Courts) */}
            <Card className="col-span-4 border-none bg-slate-900/50">
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="text-xl">Today's Schedule</CardTitle>
                    <Badge variant="outline" className="text-emerald-500 border-emerald-500/20">
                        {occupied?.count ?? 0} Areas Active
                    </Badge>
                </CardHeader>
                <CardContent>
                    <div className="space-y-6">
                        {occupied?.occupied_areas.length === 0 ? (
                            <div className="text-center py-10 text-muted-foreground">No courts currently occupied.</div>
                        ) : (
                            occupied?.occupied_areas.map((area) => (
                                <div key={area.area_id} className="space-y-3">
                                    <h4 className="text-sm font-semibold text-muted-foreground flex items-center gap-2">
                                        <Hash className="h-4 w-4" /> {area.area_name}
                                    </h4>
                                    <div className="grid gap-3">
                                        {area.occupied_courts.map((court, idx) => (
                                            <div key={idx} className="flex items-center justify-between p-3 rounded-lg bg-slate-900/80 border border-slate-800">
                                                <div className="flex items-center gap-4">
                                                    <div className="h-10 w-10 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                                                        <Clock className="h-5 w-5" />
                                                    </div>
                                                    <div>
                                                        <div className="font-medium text-slate-200">{court.court_name}</div>
                                                        <div className="text-xs text-muted-foreground flex items-center gap-1">
                                                            <User className="h-3 w-3" /> {court.customer}
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <div className="text-sm font-bold text-emerald-400">{court.minutes_remaining}m left</div>
                                                    <div className="text-[10px] text-muted-foreground uppercase tracking-wider">{court.start_time} - {court.end_time}</div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </CardContent>
            </Card>

            {/* Mini Transaction Queue */}
            <Card className="col-span-3">
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="text-xl">Pending Approvals</CardTitle>
                    <Link href="/transactions">
                        <Button variant="ghost" size="sm" className="text-blue-400 hover:text-blue-300">
                            View All <ArrowRight className="ml-2 h-4 w-4" />
                        </Button>
                    </Link>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        {reservations.length === 0 ? (
                            <div className="text-center py-10 text-muted-foreground">Queue is clear!</div>
                        ) : (
                            reservations.map((res) => (
                                <div key={res.id} className="p-4 rounded-xl border bg-card/50 transition-colors hover:bg-card">
                                    <div className="flex justify-between items-start mb-3">
                                        <div>
                                            <div className="font-bold">{res.firstName} {res.lastName}</div>
                                            <div className="text-xs text-muted-foreground">₱{res.amount.toLocaleString()} • {res.courtName || 'Multiple Courts'}</div>
                                        </div>
                                        <Badge variant="secondary" className="text-[10px]">
                                            {res.slots?.[0]?.date || (res.createdAt ? format(new Date(res.createdAt), "yyyy-MM-dd") : "N/A")}
                                        </Badge>
                                    </div>

                                    <div className="flex gap-2">
                                        <Button
                                            size="sm"
                                            className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white"
                                            onClick={() => handleAction(res.id, true)}
                                        >
                                            <Check className="mr-2 h-4 w-4" /> Approve
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            className="flex-1 border-rose-500/20 text-rose-500 hover:bg-rose-500/10"
                                            onClick={() => handleAction(res.id, false)}
                                        >
                                            <X className="mr-2 h-4 w-4" /> Reject
                                        </Button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
