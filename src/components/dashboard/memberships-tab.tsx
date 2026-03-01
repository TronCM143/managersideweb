"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { fetchMemberships, deleteMembership, createMembership } from "@/lib/memberships";
import { fetchAreas } from "@/lib/areas";
import type { Area, Membership, MembershipDraft } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Star, Trash2, CheckCircle2, ChevronRight, Globe, MapPin, Trophy, Users } from "lucide-react";
import { toast } from "sonner";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogFooter
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

// Dummy subscribers from Flutter reference
const dummySubscribers = [
    { name: "Sarah Jenkins", tier: "Gold Member", expiry: "Dec 31, 2026", isActive: true },
    { name: "Mike Ross", tier: "Weekend Warrior", expiry: "Nov 15, 2026", isActive: true },
    { name: "Elena Gilbert", tier: "Pro Member", expiry: "Oct 12, 2026", isActive: true },
    { name: "John Doe", tier: "Casual Plan", expiry: "Jan 05, 2027", isActive: true },
    { name: "Amanda Waller", tier: "Gold Member", expiry: "Expired", isActive: false },
];

export default function MembershipsTab() {
    const [memberships, setMemberships] = useState<Membership[]>([]);
    const [loading, setLoading] = useState(true);

    const loadData = async () => {
        try {
            const data = await fetchMemberships();
            setMemberships(data);
        } catch (error) {
            console.error("Failed to load memberships:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    const handleDelete = async (id: string) => {
        if (!confirm("Delete this membership plan?")) return;
        try {
            await deleteMembership(id);
            toast.success("Deleted", { description: "Membership plan removed." });
            loadData();
        } catch (error) {
            toast.error("Error", { description: "Failed to delete plan." });
        }
    };

    if (loading) return <div className="p-4 text-muted-foreground animate-pulse">Loading membership tiers...</div>;

    return (
        <div className="space-y-8">
            {/* Active Plans Section */}
            <section className="space-y-4">
                <div className="flex items-center justify-between">
                    <h3 className="text-xl font-bold flex items-center gap-2">
                        <Star className="h-5 w-5 text-yellow-500 fill-yellow-500" /> Active Plans
                    </h3>
                    <CreateMembershipWizard onSuccess={loadData} />
                </div>

                <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
                    {memberships.length === 0 ? (
                        <Card className="w-full border-dashed p-10 text-center text-muted-foreground">
                            No membership plans created yet.
                        </Card>
                    ) : (
                        memberships.map((m) => (
                            <div
                                key={m.id}
                                className="min-w-[300px] p-6 rounded-[2rem] bg-gradient-to-br from-blue-600 to-blue-400 text-white shadow-xl shadow-blue-500/10 flex flex-col relative"
                            >
                                <div className="flex justify-between items-start mb-4">
                                    <div className="text-lg font-bold truncate max-w-[180px]">{m.name}</div>
                                    <div className="p-2 bg-white/20 rounded-full">
                                        <Star className="h-4 w-4" />
                                    </div>
                                </div>

                                <div className="text-3xl font-black mt-auto">
                                    ₱{m.price.toLocaleString()}
                                </div>
                                <div className="text-white/80 text-sm font-medium mb-6">
                                    {m.durationValue} {m.durationType}
                                </div>

                                <div className="flex justify-between items-center">
                                    <div className="text-[10px] uppercase font-bold tracking-widest bg-white/20 px-2 py-1 rounded">
                                        {m.areaId ? "Area Restricted" : "Global Access"}
                                    </div>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-white hover:bg-white/20"
                                        onClick={() => handleDelete(m.id)}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </section>

            {/* Recent Subscribers Section */}
            <section className="space-y-4">
                <h3 className="text-xl font-bold flex items-center gap-2">
                    <Users className="h-5 w-5 text-blue-400" /> Recent Subscribers
                </h3>
                <div className="grid gap-3">
                    {dummySubscribers.map((sub, i) => (
                        <div key={i} className="flex items-center justify-between p-4 rounded-xl bg-slate-900/40 border border-slate-800">
                            <div className="flex items-center gap-4">
                                <div className="h-10 w-10 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500 font-bold">
                                    {sub.name[0]}
                                </div>
                                <div>
                                    <div className="font-bold text-slate-200">{sub.name}</div>
                                    <div className="text-xs text-muted-foreground">{sub.tier}</div>
                                </div>
                            </div>
                            <div className="text-right">
                                <div className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${sub.isActive ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'}`}>
                                    {sub.isActive ? "Active" : "Expired"}
                                </div>
                                <div className="text-[10px] text-muted-foreground mt-1">Until: {sub.expiry}</div>
                            </div>
                        </div>
                    ))}
                </div>
            </section>
        </div>
    );
}

function CreateMembershipWizard({ onSuccess }: { onSuccess: () => void }) {
    const [open, setOpen] = useState(false);
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [areas, setAreas] = useState<Area[]>([]);

    const [draft, setDraft] = useState<MembershipDraft>({
        name: "",
        price: 0,
        areaId: null,
        courtId: null,
        durationType: "monthly",
        durationValue: 1,
        inclusions: []
    });

    useEffect(() => {
        if (open) fetchAreas().then(setAreas);
    }, [open]);

    const handleCreate = async () => {
        setLoading(true);
        try {
            // Backend expects inclusions as array of strings
            const payload = {
                ...draft,
                inclusions: draft.inclusions.map(i => `${i.name} (x${i.quantity})`)
            };
            await createMembership(payload);
            toast.success("Success", { description: "Membership plan created successfully." });
            setOpen(false);
            onSuccess();
            setStep(1);
        } catch (error) {
            toast.error("Error", { description: "Failed to create plan." });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button className="bg-blue-600 hover:bg-blue-500">
                    <Plus className="h-4 w-4 mr-2" /> Create Plan
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Step {step} of 4: {
                        step === 1 ? "Choose Scope" :
                            step === 2 ? "Duration" :
                                step === 3 ? "Details" : "Summary"
                    }</DialogTitle>
                </DialogHeader>

                <div className="py-6 min-h-[300px]">
                    {step === 1 && (
                        <div className="space-y-4">
                            <Button
                                variant="outline"
                                className="w-full h-20 justify-start px-6 gap-4 border-emerald-500/20"
                                onClick={() => { setDraft({ ...draft, areaId: null, areaName: 'Global' }); setStep(2); }}
                            >
                                <div className="h-10 w-10 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-500"><Globe className="h-6 w-6" /></div>
                                <div className="text-left">
                                    <div className="font-bold">Applies to All</div>
                                    <div className="text-xs text-muted-foreground">Every area and court</div>
                                </div>
                            </Button>
                            {areas.map(area => (
                                <Button
                                    key={area.id}
                                    variant="outline"
                                    className="w-full h-20 justify-start px-6 gap-4"
                                    onClick={() => { setDraft({ ...draft, areaId: area.id, areaName: area.name }); setStep(2); }}
                                >
                                    <div className="h-10 w-10 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500"><MapPin className="h-6 w-6" /></div>
                                    <div className="text-left">
                                        <div className="font-bold">{area.name}</div>
                                        <div className="text-xs text-muted-foreground">Applies to this specific complex</div>
                                    </div>
                                </Button>
                            ))}
                        </div>
                    )}

                    {step === 2 && (
                        <div className="grid grid-cols-2 gap-4">
                            <Button
                                variant="outline"
                                className={`h-32 flex-col gap-2 ${draft.durationType === 'weekly' ? 'border-blue-500' : ''}`}
                                onClick={() => setDraft({ ...draft, durationType: 'weekly' })}
                            >
                                <div className="text-2xl">📅</div>
                                <div className="font-bold">Weekly</div>
                                <div className="text-[10px] text-muted-foreground">7 Days Access</div>
                            </Button>
                            <Button
                                variant="outline"
                                className={`h-32 flex-col gap-2 ${draft.durationType === 'monthly' ? 'border-blue-500' : ''}`}
                                onClick={() => setDraft({ ...draft, durationType: 'monthly' })}
                            >
                                <div className="text-2xl">🗓️</div>
                                <div className="font-bold">Monthly</div>
                                <div className="text-[10px] text-muted-foreground">30 Days Access</div>
                            </Button>
                        </div>
                    )}

                    {step === 3 && (
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <Label>Plan Name</Label>
                                <Input value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} placeholder="e.g. Platinum Season Pass" />
                            </div>
                            <div className="space-y-2">
                                <Label>Price (₱)</Label>
                                <Input type="number" value={draft.price} onChange={e => setDraft({ ...draft, price: parseFloat(e.target.value) })} />
                            </div>
                            <div className="space-y-2">
                                <Label>Inclusions (Add Perks)</Label>
                                <div className="flex gap-2">
                                    <Input id="inc-name" placeholder="e.g. Free Paddle" className="flex-1" />
                                    <Button variant="secondary" onClick={() => {
                                        const el = document.getElementById('inc-name') as HTMLInputElement;
                                        if (el.value) {
                                            setDraft({ ...draft, inclusions: [...draft.inclusions, { name: el.value, quantity: 1 }] });
                                            el.value = "";
                                        }
                                    }}>Add</Button>
                                </div>
                                <div className="flex flex-wrap gap-2 pt-2">
                                    {draft.inclusions.map((inc, idx) => (
                                        <Badge key={idx} className="bg-emerald-500/10 text-emerald-500 border-none flex items-center gap-1">
                                            {inc.name} <X className="h-3 w-3 cursor-pointer" onClick={() => {
                                                const next = [...draft.inclusions];
                                                next.splice(idx, 1);
                                                setDraft({ ...draft, inclusions: next });
                                            }} />
                                        </Badge>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {step === 4 && (
                        <div className="space-y-6">
                            <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20">
                                <div className="text-xs text-blue-400 uppercase font-black tracking-widest mb-1">Preview</div>
                                <div className="text-xl font-bold">{draft.name || "Unnamed Tier"}</div>
                                <div className="text-2xl font-black mt-2">₱{draft.price.toLocaleString()}</div>
                                <div className="text-sm text-muted-foreground capitalize">{draft.durationValue} {draft.durationType}</div>
                            </div>

                            <div className="grid gap-2">
                                <div className="text-sm font-semibold flex items-center gap-2"><Trophy className="h-4 w-4 text-emerald-500" /> Inclusions</div>
                                {draft.inclusions.length === 0 ? <div className="text-xs text-muted-foreground italic">No inclusions specified</div> : (
                                    draft.inclusions.map((inc, i) => (
                                        <div key={i} className="text-sm flex items-center gap-2"><CheckCircle2 className="h-3 w-3 text-emerald-500" /> {inc.name}</div>
                                    ))
                                )}
                            </div>
                        </div>
                    )}
                </div>

                <DialogFooter className="flex justify-between sm:justify-between items-center w-full">
                    {step > 1 && (
                        <Button variant="ghost" onClick={() => setStep(step - 1)}>Back</Button>
                    )}
                    <div className="flex-1" />
                    {step < 4 ? (
                        <Button onClick={() => setStep(step + 1)} disabled={step === 3 && (!draft.name || draft.price <= 0)}>
                            Continue <ChevronRight className="ml-1 h-4 w-4" />
                        </Button>
                    ) : (
                        <Button onClick={handleCreate} disabled={loading} className="bg-emerald-600 hover:bg-emerald-500">
                            {loading ? "Creating..." : "Confirm & Launch"}
                        </Button>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

function X({ className, onClick }: { className?: string, onClick?: () => void }) {
    return <span className={className} onClick={onClick}>×</span>
}
