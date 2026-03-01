"use client";

import { useEffect, useState } from "react";
import { fetchClients, Client } from "@/lib/clients";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Search, User, Calendar, CreditCard } from "lucide-react";
import { format } from "date-fns";

export default function ClientsPage() {
    const [clients, setClients] = useState<Client[]>([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadClients() {
            try {
                const data = await fetchClients();
                setClients(data.clients);
            } catch (error) {
                console.error("Failed to load clients:", error);
            } finally {
                setLoading(false);
            }
        }
        loadClients();
    }, []);

    const filteredClients = clients.filter((client) =>
        client.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (loading) {
        return (
            <div className="p-8 flex items-center justify-center min-h-[400px]">
                <div className="text-muted-foreground animate-pulse flex items-center gap-2">
                    <User className="h-5 w-5" />
                    Loading client database...
                </div>
            </div>
        );
    }

    return (
        <div className="p-8 max-w-6xl mx-auto space-y-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Clients</h1>
                    <p className="text-muted-foreground mt-1">
                        Manage and view your reservation customers.
                    </p>
                </div>
                <div className="relative w-full md:w-72">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search by name..."
                        className="pl-9"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>

            <div className="rounded-xl border bg-card/50 overflow-hidden">
                <Table>
                    <TableHeader className="bg-muted/50">
                        <TableRow>
                            <TableHead className="w-[300px]">Client</TableHead>
                            <TableHead>Last Transaction</TableHead>
                            <TableHead>Last Amount</TableHead>
                            <TableHead className="text-right">Status</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filteredClients.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={4} className="h-32 text-center text-muted-foreground">
                                    {searchTerm ? "No clients match your search." : "No clients found."}
                                </TableCell>
                            </TableRow>
                        ) : (
                            filteredClients.map((client) => (
                                <TableRow key={client.id} className="hover:bg-muted/30 transition-colors">
                                    <TableCell>
                                        <div className="flex items-center gap-3">
                                            <Avatar className="h-10 w-10 border border-border">
                                                <AvatarImage src={client.profileImageUrl} alt={client.name} />
                                                <AvatarFallback>{client.name[0]}</AvatarFallback>
                                            </Avatar>
                                            <div className="flex flex-col">
                                                <span className="font-semibold text-foreground">{client.name}</span>
                                                <span className="text-xs text-muted-foreground flex items-center gap-1">
                                                    ID: {client.id.slice(0, 8)}...
                                                </span>
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex flex-col">
                                            {client.lastTransactionDate ? (
                                                <>
                                                    <span className="text-sm font-medium flex items-center gap-1.5">
                                                        <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                                                        {format(new Date(client.lastTransactionDate), "MMM dd, yyyy")}
                                                    </span>
                                                    <span className="text-[10px] text-muted-foreground uppercase tracking-wider pl-5">
                                                        {format(new Date(client.lastTransactionDate), "hh:mm a")}
                                                    </span>
                                                </>
                                            ) : (
                                                <span className="text-sm text-muted-foreground italic">No transactions</span>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-1.5 text-sm font-semibold">
                                            <CreditCard className="h-3.5 w-3.5 text-muted-foreground" />
                                            ₱{client.lastTransactionAmount.toLocaleString()}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Badge variant={client.lastTransactionDate ? "secondary" : "outline"} className="capitalize">
                                            {client.lastTransactionDate ? "Active" : "New User"}
                                        </Badge>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}
