"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import {
    fetchAreas,
    fetchCourts,
    createArea,
    updateArea,
    toggleCourtStatus,
    deleteCourt,
    createCourt,
    updateCourt,
} from "@/lib/areas";
import {
    getRegions,
    getProvinces,
    getCitiesMunicipalities,
    getBarangays,
    type PSGCItem,
} from "@/lib/psgc";
import type { Area, Court } from "@/lib/types";
import { getAccessToken } from "@/lib/auth";
import { createClient } from "@supabase/supabase-js";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
    Plus,
    MapPin,
    Clock,
    RefreshCw,
    Pencil,
    Trash2,
    CheckCircle2,
    XCircle,
    ChevronDown,
    ChevronUp,
    ImageIcon,
    MapIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

// Leaflet must be client-only
const LeafletMap = dynamic(() => import("@/components/leaflet-map"), {
    ssr: false,
    loading: () => (
        <div className="h-[300px] rounded-xl bg-muted flex items-center justify-center text-muted-foreground text-sm">
            Loading map…
        </div>
    ),
});

// ─── Supabase image upload ────────────────────────────────────────────────────
async function uploadImage(file: File): Promise<string> {
    const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ""
    );
    const path = `courts/${Date.now()}_${file.name}`;
    const { error } = await supabase.storage.from("Pickleball").upload(path, file, {
        contentType: file.type,
        upsert: false,
    });
    if (error) throw error;
    return supabase.storage.from("Pickleball").getPublicUrl(path).data.publicUrl;
}

// ─── Format time helper ───────────────────────────────────────────────────────
function fmt12(time: string) {
    try {
        const [h, m] = time.split(":").map(Number);
        const ampm = h >= 12 ? "PM" : "AM";
        const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
        return `${h12}:${String(m).padStart(2, "0")} ${ampm}`;
    } catch {
        return time;
    }
}

// ─── PSGC Select Dropdown ─────────────────────────────────────────────────────
function PSGCSelect({
    label,
    items,
    value,
    onChange,
    loading,
    disabled,
}: {
    label: string;
    items: PSGCItem[];
    value: string;
    onChange: (val: string, item: PSGCItem) => void;
    loading?: boolean;
    disabled?: boolean;
}) {
    return (
        <div className="space-y-2">
            <Label>{label}</Label>
            <Select
                value={value}
                onValueChange={(code) => {
                    const item = items.find((i) => i.code === code)!;
                    onChange(code, item);
                }}
                disabled={disabled || loading || items.length === 0}
            >
                <SelectTrigger>
                    <SelectValue placeholder={loading ? "Loading…" : `Select ${label}`} />
                </SelectTrigger>
                <SelectContent className="max-h-56 overflow-y-auto">
                    {items.map((i) => (
                        <SelectItem key={i.code} value={i.code}>
                            {i.name}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    );
}

// ─── Court Row ────────────────────────────────────────────────────────────────
function CourtRow({
    court,
    onToggle,
    onEdit,
    onDelete,
}: {
    court: Court;
    onToggle: (id: string, available: boolean) => void;
    onEdit: (court: Court) => void;
    onDelete: (id: string) => void;
}) {
    const isAvailable = court.status === "available";
    return (
        <div className="flex items-center justify-between py-2.5 px-3 rounded-lg bg-muted/40 border border-border/40">
            <div className="flex items-center gap-3">
                {court.imageUrl ? (
                    <div className="relative w-10 h-10 rounded-md overflow-hidden shrink-0">
                        <Image src={court.imageUrl} alt={court.name} fill className="object-cover" />
                    </div>
                ) : (
                    <div className="w-10 h-10 rounded-md bg-muted flex items-center justify-center shrink-0">
                        <ImageIcon className="w-4 h-4 text-muted-foreground" />
                    </div>
                )}
                <div>
                    <p className="text-sm font-semibold leading-tight">{court.name}</p>
                    <p className="text-xs text-muted-foreground">₱{court.rate}/hr</p>
                </div>
            </div>
            <div className="flex items-center gap-1.5">
                <Badge
                    onClick={() => onToggle(court.id, !isAvailable)}
                    className={cn(
                        "cursor-pointer text-xs select-none transition-colors",
                        isAvailable
                            ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30 border hover:bg-emerald-500/25"
                            : "bg-red-500/15 text-red-400 border-red-500/30 border hover:bg-red-500/25"
                    )}
                >
                    {isAvailable ? <CheckCircle2 className="w-3 h-3 mr-1" /> : <XCircle className="w-3 h-3 mr-1" />}
                    {isAvailable ? "Available" : "Unavailable"}
                </Badge>
                <div className="h-4 w-px bg-border/50 mx-1"></div>
                <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-blue-400 hover:text-blue-300 hover:bg-blue-500/10"
                    onClick={() => onEdit(court)}
                >
                    <Pencil className="w-3.5 h-3.5" />
                </Button>
                <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-red-400 hover:text-red-300 hover:bg-red-500/10"
                    onClick={() => onDelete(court.id)}
                >
                    <Trash2 className="w-3.5 h-3.5" />
                </Button>
            </div>
        </div>
    );
}

// ─── Area Card ────────────────────────────────────────────────────────────────
function AreaCard({
    area,
    onEdit,
    onRefresh,
}: {
    area: Area;
    onEdit: () => void;
    onRefresh: () => void;
}) {
    const [courts, setCourts] = useState<Court[]>([]);
    const [courtsLoading, setCourtsLoading] = useState(false);
    const [expanded, setExpanded] = useState(false);
    const [mapOpen, setMapOpen] = useState(false);
    const [deleteCourtId, setDeleteCourtId] = useState<string | null>(null);

    // Court editing state
    const [courtFormOpen, setCourtFormOpen] = useState(false);
    const [editCourtMode, setEditCourtMode] = useState<Court | null>(null);

    const formattedAddress = area.address.filter(Boolean).reverse().join(", ");

    async function loadCourts() {
        setCourtsLoading(true);
        try {
            setCourts(await fetchCourts(area.id));
        } finally {
            setCourtsLoading(false);
        }
    }

    async function handleToggle(id: string, available: boolean) {
        await toggleCourtStatus(id, available ? "available" : "unavailable");
        setCourts((prev) =>
            prev.map((c) =>
                c.id === id ? { ...c, status: available ? "available" : "unavailable" } : c
            )
        );
    }

    async function handleDelete(id: string) {
        await deleteCourt(id);
        setCourts((prev) => prev.filter((c) => c.id !== id));
        setDeleteCourtId(null);
        onRefresh(); // Refresh the area's top level court counts
    }

    function openAddCourt() {
        setEditCourtMode(null);
        setCourtFormOpen(true);
    }

    function openEditCourt(court: Court) {
        setEditCourtMode(court);
        setCourtFormOpen(true);
    }

    return (
        <>
            <Card className="border-border/60 bg-card/60 overflow-hidden group">
                {/* Cover image */}
                <div
                    className="relative h-44 bg-muted cursor-pointer"
                    onClick={onEdit}
                >
                    {area.areaImageUrl ? (
                        <Image
                            src={area.areaImageUrl}
                            alt={area.name}
                            fill
                            className="object-cover transition-transform group-hover:scale-105 duration-300"
                        />
                    ) : (
                        <div className="flex h-full items-center justify-center">
                            <ImageIcon className="w-12 h-12 text-muted-foreground/40" />
                        </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                    {/* Status badge on image */}
                    <div className="absolute top-3 right-3">
                        <Badge
                            className={cn(
                                "text-xs border",
                                area.status === "active"
                                    ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                                    : "bg-zinc-500/20 text-zinc-300 border-zinc-500/30"
                            )}
                        >
                            {area.status}
                        </Badge>
                    </div>
                    {/* Edit overlay */}
                    <div className="absolute top-3 left-3 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button size="sm" variant="secondary" className="h-7 text-xs gap-1" onClick={onEdit}>
                            <Pencil className="w-3 h-3" /> Edit Profile
                        </Button>
                    </div>
                </div>

                <CardContent className="pt-4 space-y-3">
                    <h3 className="text-lg font-bold tracking-tight">{area.name}</h3>

                    {/* Hours */}
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Clock className="w-4 h-4 shrink-0 text-blue-400" />
                        Open {fmt12(area.openingTime)} – {fmt12(area.closingTime)}
                    </div>

                    {/* Address */}
                    <button
                        onClick={() => setMapOpen(true)}
                        className="flex items-start gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors text-left w-full group/addr"
                    >
                        <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                        <span className="line-clamp-2 group-hover/addr:underline underline-offset-2">
                            {formattedAddress || "No address set"}
                        </span>
                    </button>

                    {/* Expand courts */}
                    <div className="flex items-center justify-between pt-1">
                        <button
                            onClick={() => {
                                setExpanded((v) => !v);
                                if (!expanded && courts.length === 0) loadCourts();
                            }}
                            className="flex items-center gap-1.5 text-sm font-medium text-blue-400 hover:text-blue-300 transition-colors"
                        >
                            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                            {expanded ? "Hide courts" : `View courts (${area.courts?.length ?? 0})`}
                        </button>
                    </div>

                    {/* Courts list */}
                    {expanded && (
                        <div className="space-y-2 pt-1 border-t border-border/40 mt-2">
                            {courtsLoading ? (
                                <div className="text-xs text-muted-foreground animate-pulse py-2">Loading courts…</div>
                            ) : courts.length === 0 ? (
                                <div className="text-xs text-muted-foreground text-center py-4">No courts yet in this area.</div>
                            ) : (
                                courts.map((c) => (
                                    <CourtRow
                                        key={c.id}
                                        court={c}
                                        onToggle={handleToggle}
                                        onEdit={openEditCourt}
                                        onDelete={(id) => setDeleteCourtId(id)}
                                    />
                                ))
                            )}

                            {/* Add court button at end of list */}
                            <Button variant="outline" size="sm" className="w-full mt-2 gap-2 text-xs h-8 border-dashed" onClick={openAddCourt}>
                                <Plus className="w-3.5 h-3.5" /> Add a Court Here
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Map dialog */}
            <Dialog open={mapOpen} onOpenChange={setMapOpen}>
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <MapIcon className="w-4 h-4 text-blue-400" />
                            {area.name} — Location
                        </DialogTitle>
                    </DialogHeader>
                    <LeafletMap lat={area.latitude} lng={area.longitude} readonly height="320px" />
                    <div className="flex items-start gap-2 text-sm text-muted-foreground mt-1">
                        <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                        <p>{formattedAddress || "No address available"}</p>
                    </div>
                    <div className="text-xs text-muted-foreground/60">
                        {area.latitude.toFixed(6)}, {area.longitude.toFixed(6)}
                    </div>
                </DialogContent>
            </Dialog>

            {/* Delete court confirm */}
            <AlertDialog open={!!deleteCourtId} onOpenChange={() => setDeleteCourtId(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete this court?</AlertDialogTitle>
                        <AlertDialogDescription>This cannot be undone. All future reservations may be impacted.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            className="bg-red-600 hover:bg-red-500"
                            onClick={() => deleteCourtId && handleDelete(deleteCourtId)}
                        >
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* Sub-modal: Court Form */}
            <CourtFormModal
                open={courtFormOpen}
                onClose={() => setCourtFormOpen(false)}
                areaId={area.id}
                existingCourt={editCourtMode}
                onSaved={() => {
                    loadCourts();
                    onRefresh();
                }}
            />
        </>
    );
}

// ─── Add / Edit Court Form Modal ──────────────────────────────────────────────
function CourtFormModal({
    open,
    onClose,
    areaId,
    existingCourt,
    onSaved,
}: {
    open: boolean;
    onClose: () => void;
    areaId: string;
    existingCourt?: Court | null;
    onSaved: () => void;
}) {
    const isEdit = !!existingCourt;

    const [name, setName] = useState("");
    const [rate, setRate] = useState<string>("0");
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imageUrl, setImageUrl] = useState("");
    const [uploading, setUploading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fileRef = useRef<HTMLInputElement>(null);

    // Pre-fill
    useEffect(() => {
        if (!open) return;
        if (existingCourt) {
            setName(existingCourt.name);
            setRate(String(existingCourt.rate));
            setImageUrl(existingCourt.imageUrl ?? "");
        } else {
            setName("");
            setRate("0");
            setImageUrl("");
            setImageFile(null);
            setError(null);
        }
    }, [open, existingCourt]);

    async function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;
        setImageFile(file);
        setUploading(true);
        setError(null);
        try {
            const url = await uploadImage(file);
            setImageUrl(url);
        } catch {
            setError("Image upload failed. Check Supabase credentials.");
        } finally {
            setUploading(false);
        }
    }

    async function handleSave() {
        if (!name.trim()) return setError("Court name is required.");
        const numericRate = parseFloat(rate);
        if (isNaN(numericRate) || numericRate < 0) return setError("Enter a valid hourly rate.");

        setSaving(true);
        setError(null);
        try {
            const managerUid = localStorage.getItem("manager_uid") ?? "";

            if (isEdit) {
                await updateCourt(existingCourt!.id, {
                    name: name.trim(),
                    rate: numericRate,
                    imageUrl,
                });
            } else {
                await createCourt({
                    name: name.trim(),
                    areaId,
                    rate: numericRate,
                    managerUid,
                    imageUrl,
                });
            }
            onSaved();
            onClose();
        } catch (e: any) {
            setError(e.message ?? "Failed to save court.");
        } finally {
            setSaving(false);
        }
    }

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>{isEdit ? "Edit Court" : "Add Court"}</DialogTitle>
                </DialogHeader>

                <div className="space-y-4 py-2">
                    <div className="space-y-2">
                        <Label>Court Image (Optional)</Label>
                        <div
                            className="relative h-32 rounded-xl border-2 border-dashed border-border/60 flex items-center justify-center cursor-pointer hover:border-primary/50 transition-colors overflow-hidden"
                            onClick={() => fileRef.current?.click()}
                        >
                            {imageUrl ? (
                                <Image src={imageUrl} alt="Court" fill className="object-cover" />
                            ) : (
                                <div className="flex flex-col items-center gap-1 text-muted-foreground">
                                    <ImageIcon className="w-6 h-6" />
                                    <span className="text-xs">{uploading ? "Uploading…" : "Click to upload"}</span>
                                </div>
                            )}
                        </div>
                        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                    </div>

                    <div className="space-y-2">
                        <Label>Court Name / Number</Label>
                        <Input
                            placeholder="e.g. Court A"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label>Hourly Rate (₱)</Label>
                        <Input
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder="400.00"
                            value={rate}
                            onChange={(e) => setRate(e.target.value)}
                        />
                    </div>

                    {error && (
                        <div className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive mt-2">
                            {error}
                        </div>
                    )}
                </div>

                <div className="flex gap-2 pt-2">
                    <Button variant="outline" className="flex-1" onClick={onClose} disabled={saving}>
                        Cancel
                    </Button>
                    <Button className="flex-1" onClick={handleSave} disabled={saving || uploading}>
                        {saving ? "Saving…" : isEdit ? "Save Changes" : "Create Court"}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}

// ─── Add / Edit Area Form Modal ───────────────────────────────────────────────
function AreaFormModal({
    open,
    onClose,
    existingArea,
    onSaved,
}: {
    open: boolean;
    onClose: () => void;
    existingArea?: Area | null;
    onSaved: () => void;
}) {
    const isEdit = !!existingArea;

    const [name, setName] = useState("");
    const [lat, setLat] = useState<number>(14.5995);
    const [lng, setLng] = useState<number>(120.9842);
    const [openingTime, setOpeningTime] = useState("08:00");
    const [closingTime, setClosingTime] = useState("22:00");
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imageUrl, setImageUrl] = useState("");
    const [uploading, setUploading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [street, setStreet] = useState("");

    // PSGC
    const [regions, setRegions] = useState<PSGCItem[]>([]);
    const [provinces, setProvinces] = useState<PSGCItem[]>([]);
    const [cities, setCities] = useState<PSGCItem[]>([]);
    const [barangays, setBarangays] = useState<PSGCItem[]>([]);
    const [selRegion, setSelRegion] = useState<PSGCItem | null>(null);
    const [selProvince, setSelProvince] = useState<PSGCItem | null>(null);
    const [selCity, setSelCity] = useState<PSGCItem | null>(null);
    const [selBarangay, setSelBarangay] = useState<PSGCItem | null>(null);
    const [psgcLoading, setPsgcLoading] = useState(false);

    const fileRef = useRef<HTMLInputElement>(null);

    // Pre-fill when editing
    useEffect(() => {
        if (!open) return;
        if (existingArea) {
            setName(existingArea.name);
            setLat(existingArea.latitude);
            setLng(existingArea.longitude);
            setOpeningTime(existingArea.openingTime);
            setClosingTime(existingArea.closingTime);
            setImageUrl(existingArea.areaImageUrl ?? "");
            setStreet(existingArea.address[4] ?? "");
        } else {
            setName(""); setLat(14.5995); setLng(120.9842);
            setOpeningTime("08:00"); setClosingTime("22:00");
            setImageUrl(""); setStreet("");
            setSelRegion(null); setSelProvince(null); setSelCity(null); setSelBarangay(null);
        }
        // Load regions
        getRegions().then(setRegions);
    }, [open, existingArea]);

    async function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;
        setImageFile(file);
        setUploading(true);
        setError(null);
        try {
            const url = await uploadImage(file);
            setImageUrl(url);
        } catch {
            setError("Image upload failed. Check Supabase credentials.");
        } finally {
            setUploading(false);
        }
    }

    async function handleSave() {
        if (!name.trim()) return setError("Area name is required.");
        if (!imageUrl) return setError("Please upload an area image.");

        const addressParts = [
            selRegion?.name ?? existingArea?.address[0] ?? "",
            selProvince?.name ?? existingArea?.address[1] ?? "",
            selCity?.name ?? existingArea?.address[2] ?? "",
            selBarangay?.name ?? existingArea?.address[3] ?? "",
            street.trim(),
        ];

        const managerUid = localStorage.getItem("manager_uid") ?? "";
        setSaving(true);
        setError(null);
        try {
            const payload = {
                name: name.trim(),
                latitude: lat,
                longitude: lng,
                openingTime,
                closingTime,
                areaImageUrl: imageUrl,
                managerUid,
                status: existingArea?.status ?? "inactive",
                address: addressParts,
            };
            if (isEdit) {
                await updateArea(existingArea!.id, payload);
            } else {
                await createArea(payload);
            }
            onSaved();
            onClose();
        } catch (e: any) {
            setError(e.message ?? "Failed to save area.");
        } finally {
            setSaving(false);
        }
    }

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>{isEdit ? "Edit Area" : "Add New Area"}</DialogTitle>
                </DialogHeader>

                <div className="space-y-5 pb-4">
                    {/* Name */}
                    <div className="space-y-2">
                        <Label htmlFor="areaName">Area Name</Label>
                        <Input
                            id="areaName"
                            placeholder="e.g. Makati Pickleball Court"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                        />
                    </div>

                    {/* Times */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="openTime">Opening Time</Label>
                            <Input
                                id="openTime"
                                type="time"
                                value={openingTime}
                                onChange={(e) => setOpeningTime(e.target.value)}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="closeTime">Closing Time</Label>
                            <Input
                                id="closeTime"
                                type="time"
                                value={closingTime}
                                onChange={(e) => setClosingTime(e.target.value)}
                            />
                        </div>
                    </div>

                    {/* Image upload */}
                    <div className="space-y-2">
                        <Label>Area Image</Label>
                        <div
                            className="relative h-40 rounded-xl border-2 border-dashed border-border/60 flex items-center justify-center cursor-pointer hover:border-primary/50 transition-colors overflow-hidden"
                            onClick={() => fileRef.current?.click()}
                        >
                            {imageUrl ? (
                                <Image src={imageUrl} alt="Area" fill className="object-cover" />
                            ) : (
                                <div className="flex flex-col items-center gap-2 text-muted-foreground">
                                    <ImageIcon className="w-8 h-8" />
                                    <span className="text-sm">{uploading ? "Uploading…" : "Click to upload image"}</span>
                                </div>
                            )}
                        </div>
                        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                    </div>

                    {/* Map — click to pick location */}
                    <div className="space-y-2">
                        <Label>Location (click map to pin)</Label>
                        <p className="text-xs text-muted-foreground">
                            Selected: {lat.toFixed(5)}, {lng.toFixed(5)}
                        </p>
                        <LeafletMap
                            lat={lat}
                            lng={lng}
                            onPick={(newLat, newLng) => {
                                setLat(newLat);
                                setLng(newLng);
                            }}
                            height="280px"
                        />
                    </div>

                    {/* Philippine Address Dropdowns */}
                    <div className="space-y-3">
                        <Label className="text-base font-semibold">Address</Label>

                        <PSGCSelect
                            label="Region"
                            items={regions}
                            value={selRegion?.code ?? ""}
                            onChange={async (code, item) => {
                                setSelRegion(item);
                                setSelProvince(null); setSelCity(null); setSelBarangay(null);
                                setPsgcLoading(true);
                                setProvinces(await getProvinces(code));
                                setCities([]); setBarangays([]);
                                setPsgcLoading(false);
                            }}
                        />

                        <PSGCSelect
                            label="Province"
                            items={provinces}
                            value={selProvince?.code ?? ""}
                            disabled={!selRegion}
                            loading={psgcLoading}
                            onChange={async (code, item) => {
                                setSelProvince(item);
                                setSelCity(null); setSelBarangay(null);
                                setPsgcLoading(true);
                                setCities(await getCitiesMunicipalities(code));
                                setBarangays([]);
                                setPsgcLoading(false);
                            }}
                        />

                        <PSGCSelect
                            label="City / Municipality"
                            items={cities}
                            value={selCity?.code ?? ""}
                            disabled={!selProvince}
                            loading={psgcLoading}
                            onChange={async (code, item) => {
                                setSelCity(item);
                                setSelBarangay(null);
                                setPsgcLoading(true);
                                setBarangays(await getBarangays(code));
                                setPsgcLoading(false);
                            }}
                        />

                        <PSGCSelect
                            label="Barangay"
                            items={barangays}
                            value={selBarangay?.code ?? ""}
                            disabled={!selCity}
                            loading={psgcLoading}
                            onChange={(_, item) => setSelBarangay(item)}
                        />

                        <div className="space-y-2">
                            <Label htmlFor="street">Street / House No.</Label>
                            <Input
                                id="street"
                                placeholder="123 Rizal St."
                                value={street}
                                onChange={(e) => setStreet(e.target.value)}
                            />
                        </div>
                    </div>

                    {error && (
                        <div className="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                            {error}
                        </div>
                    )}

                    <div className="flex gap-2 pt-2">
                        <Button variant="outline" className="flex-1" onClick={onClose} disabled={saving}>
                            Cancel
                        </Button>
                        <Button className="flex-1" onClick={handleSave} disabled={saving || uploading}>
                            {saving ? "Saving…" : isEdit ? "Save Changes" : "Create Area"}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function ManageAreaPage() {
    const [areas, setAreas] = useState<Area[]>([]);
    const [loading, setLoading] = useState(true);
    const [formOpen, setFormOpen] = useState(false);
    const [editArea, setEditArea] = useState<Area | null>(null);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            setAreas(await fetchAreas());
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    function openEdit(area: Area) {
        setEditArea(area);
        setFormOpen(true);
    }

    function openCreate() {
        setEditArea(null);
        setFormOpen(true);
    }

    return (
        <div className="p-4 md:p-8 max-w-6xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Manage Areas</h2>
                    <p className="text-muted-foreground text-sm mt-1">
                        Create and manage court areas, schedules, and court availability.
                    </p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={load} disabled={loading} className="gap-1.5">
                        <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
                        Refresh
                    </Button>
                    <Button size="sm" onClick={openCreate} className="gap-1.5">
                        <Plus className="w-4 h-4" />
                        Add Area
                    </Button>
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                    { label: "Total Areas", value: areas.length },
                    { label: "Active", value: areas.filter((a) => a.status === "active").length },
                    { label: "Inactive", value: areas.filter((a) => a.status !== "active").length },
                    { label: "Total Courts", value: areas.reduce((s, a) => s + (a.courts?.length ?? 0), 0) },
                ].map((stat) => (
                    <Card key={stat.label} className="border-border/50">
                        <CardContent className="pt-4 pb-3">
                            <p className="text-2xl font-bold">{stat.value}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">{stat.label}</p>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Grid */}
            {loading ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {Array.from({ length: 3 }).map((_, i) => (
                        <Card key={i} className="h-72 animate-pulse bg-muted/40 border-border/40" />
                    ))}
                </div>
            ) : areas.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-24 text-center gap-3">
                    <MapPin className="w-16 h-16 text-muted-foreground/30" />
                    <p className="text-lg font-medium text-muted-foreground">No areas yet</p>
                    <p className="text-sm text-muted-foreground/60 max-w-xs">
                        Create your first pickleball court area to get started.
                    </p>
                    <Button onClick={openCreate} className="mt-2 gap-1.5">
                        <Plus className="w-4 h-4" /> Add First Area
                    </Button>
                </div>
            ) : (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {areas.map((area) => (
                        <AreaCard key={area.id} area={area} onEdit={() => openEdit(area)} onRefresh={load} />
                    ))}
                </div>
            )}

            {/* Form modal */}
            <AreaFormModal
                open={formOpen}
                onClose={() => setFormOpen(false)}
                existingArea={editArea}
                onSaved={load}
            />
        </div>
    );
}
