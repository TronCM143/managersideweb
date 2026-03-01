"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { fetchAreas } from "@/lib/areas";
import { fetchAreaEquipments, addOrUpdateEquipment, deleteEquipment, Equipment } from "@/lib/equipments";
import type { Area } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogFooter
} from "@/components/ui/dialog";
import { Plus, Pencil, Trash2, Package, Search } from "lucide-react";
import { toast } from "sonner";

export default function EquipmentsTab() {
    const [areas, setAreas] = useState<Area[]>([]);
    const [areaEquipments, setAreaEquipments] = useState<Record<string, Equipment[]>>({});
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");

    const loadData = async () => {
        try {
            const fetchedAreas = await fetchAreas();
            setAreas(fetchedAreas);

            const equipPromises = fetchedAreas.map(async (area) => {
                const e = await fetchAreaEquipments(area.id);
                return { id: area.id, equipments: e };
            });

            const results = await Promise.all(equipPromises);
            const newMap: Record<string, Equipment[]> = {};
            results.forEach(r => { newMap[r.id] = r.equipments; });
            setAreaEquipments(newMap);
        } catch (error) {
            console.error("Failed to load equipment data:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    const handleDelete = async (areaId: string, equipmentId: string) => {
        if (!confirm("Are you sure you want to delete this equipment?")) return;
        try {
            await deleteEquipment(areaId, equipmentId);
            toast.success("Deleted", { description: "Equipment removed successfully." });
            loadData();
        } catch (error) {
            toast.error("Error", { description: "Failed to delete equipment." });
        }
    };

    if (loading) return <div className="p-4 text-muted-foreground animate-pulse">Inventory check in progress...</div>;

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div className="relative w-full max-w-sm">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        placeholder="Search equipment..."
                        className="pl-10"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>

            <div className="grid gap-6">
                {areas.map(area => {
                    const equipments = areaEquipments[area.id] || [];
                    const filtered = equipments.filter(e => e.name.toLowerCase().includes(searchTerm.toLowerCase()));

                    if (searchTerm && filtered.length === 0) return null;

                    return (
                        <Card key={area.id} className="border-slate-800 bg-slate-900/20">
                            <CardHeader className="flex flex-row items-center justify-between border-b border-white/5 pb-4">
                                <CardTitle className="text-lg font-bold flex items-center gap-2">
                                    <Package className="h-5 w-5 text-blue-400" /> {area.name}
                                </CardTitle>
                                <EquipmentDialog
                                    areaId={area.id}
                                    onSuccess={loadData}
                                    trigger={<Button size="sm" className="bg-blue-600 hover:bg-blue-500"><Plus className="h-4 w-4 mr-1" /> Add Item</Button>}
                                />
                            </CardHeader>
                            <CardContent className="pt-6">
                                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                                    {filtered.length === 0 ? (
                                        <div className="col-span-full py-6 text-center text-muted-foreground text-sm italic">
                                            No equipment listed for this area.
                                        </div>
                                    ) : (
                                        filtered.map(eq => (
                                            <div key={eq.id} className="group relative flex flex-col p-4 rounded-xl border border-slate-800 bg-slate-900/40 transition-all hover:bg-slate-900/60">
                                                <div className="flex justify-between items-start mb-2">
                                                    <div className="font-bold text-slate-200">{eq.name}</div>
                                                    <Badge className="bg-blue-500/10 text-blue-400 border-none">Count: {eq.itemCount}</Badge>
                                                </div>
                                                <div className="text-emerald-400 font-medium text-sm mb-3">₱{eq.price.toLocaleString()} / use</div>
                                                <div className="text-xs text-muted-foreground line-clamp-2 mb-4">
                                                    {eq.description || "No description provided."}
                                                </div>

                                                <div className="flex gap-2 mt-auto">
                                                    <EquipmentDialog
                                                        areaId={area.id}
                                                        equipment={eq}
                                                        onSuccess={loadData}
                                                        trigger={<Button variant="ghost" size="sm" className="flex-1 h-8 text-slate-400 hover:text-white hover:bg-white/5"><Pencil className="h-3 w-3 mr-1" /> Edit</Button>}
                                                    />
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="flex-1 h-8 text-rose-500 hover:text-rose-400 hover:bg-rose-500/5"
                                                        onClick={() => handleDelete(area.id, eq.id)}
                                                    >
                                                        <Trash2 className="h-3 w-3 mr-1" /> Delete
                                                    </Button>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    );
                })}
            </div>
        </div>
    );
}

function Badge({ children, className }: { children: React.ReactNode, className?: string }) {
    return (
        <span className={`px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase border ${className}`}>
            {children}
        </span>
    )
}

function EquipmentDialog({ areaId, equipment, trigger, onSuccess }: {
    areaId: string,
    equipment?: Equipment,
    trigger: React.ReactNode,
    onSuccess: () => void
}) {
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);

    const [formData, setFormData] = useState({
        name: equipment?.name ?? "",
        itemCount: equipment?.itemCount ?? 1,
        price: equipment?.price ?? 0,
        description: equipment?.description ?? ""
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            await addOrUpdateEquipment(areaId, {
                ...formData,
                id: equipment?.id
            });
            toast.success(equipment ? "Updated" : "Added", { description: `${formData.name} saved successfully.` });
            setOpen(false);
            onSuccess();
        } catch (error) {
            toast.error("Error", { description: "Failed to save equipment." });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>{trigger}</DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>{equipment ? "Edit Equipment" : "Add Equipment"}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="name">Name</Label>
                        <Input
                            id="name"
                            required
                            value={formData.name}
                            onChange={e => setFormData({ ...formData, name: e.target.value })}
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="count">Count</Label>
                            <Input
                                id="count"
                                type="number"
                                required
                                value={formData.itemCount}
                                onChange={e => setFormData({ ...formData, itemCount: parseInt(e.target.value) })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="price">Rental Price (₱)</Label>
                            <Input
                                id="price"
                                type="number"
                                required
                                value={formData.price}
                                onChange={e => setFormData({ ...formData, price: parseFloat(e.target.value) })}
                            />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="description">Description</Label>
                        <Textarea
                            id="description"
                            rows={3}
                            value={formData.description}
                            onChange={e => setFormData({ ...formData, description: e.target.value })}
                        />
                    </div>
                    <DialogFooter>
                        <Button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-500">
                            {loading ? "Saving..." : "Save Equipment"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
