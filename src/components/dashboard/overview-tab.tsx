"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
    fetchDashboardSummary,
    fetchMonthlySales,
    fetchActivityChart,
    fetchLast6MonthsRevenue,
    fetchCalendarDensity,
    DashboardSummary,
    MonthlySales,
    ActivityDataPoint,
    Last6MonthsRevenueResponse
} from "@/lib/dashboard";
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    BarChart,
    Bar,
    Legend
} from "recharts";
import { Layers, Activity, Users, LayoutDashboard, CreditCard } from "lucide-react";

export default function OverviewTab() {
    const [summary, setSummary] = useState<DashboardSummary | null>(null);
    const [sales, setSales] = useState<MonthlySales | null>(null);
    const [activity, setActivity] = useState<ActivityDataPoint[]>([]);
    const [revenueHistory, setRevenueHistory] = useState<Last6MonthsRevenueResponse | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadData() {
            try {
                const [sum, sal, act, rev] = await Promise.all([
                    fetchDashboardSummary(),
                    fetchMonthlySales(),
                    fetchActivityChart("6m"),
                    fetchLast6MonthsRevenue()
                ]);
                setSummary(sum);
                setSales(sal);
                setActivity(act);
                setRevenueHistory(rev);
            } catch (error) {
                console.error("Failed to load dashboard data:", error);
            } finally {
                setLoading(false);
            }
        }
        loadData();
    }, []);

    if (loading) {
        return <div className="p-4 text-muted-foreground animate-pulse">Gathering analytical data...</div>;
    }

    const statCards = [
        {
            title: "Total Areas",
            value: summary?.areas ?? 0,
            icon: <Layers className="h-4 w-4 text-muted-foreground" />,
            description: "Managed sports complexes"
        },
        {
            title: "Total Courts",
            value: summary?.courts ?? 0,
            icon: <Activity className="h-4 w-4 text-muted-foreground" />,
            description: "Individual booking units"
        },
        {
            title: "Monthly Revenue",
            value: `₱${sales?.totalSales.toLocaleString() ?? '0'}`,
            icon: <CreditCard className="h-4 w-4 text-muted-foreground" />,
            description: "Current month earnings"
        },
        {
            title: "Platform Stats",
            value: revenueHistory?.totalUsedInPeriod ?? 0,
            icon: <Users className="h-4 w-4 text-muted-foreground" />,
            description: "Bookings in 6 months"
        }
    ];

    return (
        <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {statCards.map((card, i) => (
                    <Card key={i}>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
                            {card.icon}
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{card.value}</div>
                            <p className="text-xs text-muted-foreground">{card.description}</p>
                        </CardContent>
                    </Card>
                ))}
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                {/* Revenue Chart */}
                <Card className="col-span-4">
                    <CardHeader>
                        <CardTitle>Revenue History (6 Months)</CardTitle>
                    </CardHeader>
                    <CardContent className="pl-2">
                        <div className="h-[300px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={revenueHistory?.months ?? []}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.1} />
                                    <XAxis
                                        dataKey="label"
                                        stroke="#888888"
                                        fontSize={12}
                                        tickLine={false}
                                        axisLine={false}
                                    />
                                    <YAxis
                                        stroke="#888888"
                                        fontSize={12}
                                        tickLine={false}
                                        axisLine={false}
                                        tickFormatter={(value) => `₱${value}`}
                                    />
                                    <Tooltip
                                        cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                                        contentStyle={{ backgroundColor: '#18181b', border: 'none', borderRadius: '8px', color: '#fff' }}
                                        itemStyle={{ color: '#60a5fa' }}
                                    />
                                    <Bar dataKey="total" fill="#60a5fa" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>

                {/* Activity Chart */}
                <Card className="col-span-3">
                    <CardHeader>
                        <CardTitle>Activity Insights</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="h-[300px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={activity}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.1} />
                                    <XAxis
                                        dataKey="date"
                                        stroke="#888888"
                                        fontSize={12}
                                        tickLine={false}
                                        axisLine={false}
                                        hide
                                    />
                                    <YAxis
                                        stroke="#888888"
                                        fontSize={12}
                                        tickLine={false}
                                        axisLine={false}
                                    />
                                    <Tooltip
                                        contentStyle={{ backgroundColor: '#18181b', border: 'none', borderRadius: '8px', color: '#fff' }}
                                    />
                                    <Legend />
                                    <Line
                                        type="monotone"
                                        dataKey="transactions"
                                        stroke="#10b981"
                                        strokeWidth={2}
                                        dot={false}
                                    />
                                    <Line
                                        type="monotone"
                                        dataKey="reservationMinutes"
                                        stroke="#f59e0b"
                                        strokeWidth={2}
                                        dot={false}
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Density heatmap placeholder or simpler list */}
            <Card>
                <CardHeader>
                    <CardTitle>Daily Transaction Density</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-wrap gap-2">
                        {/* We can build a mini heatmap here with the density data */}
                        <CalendarDensityView />
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

function CalendarDensityView() {
    const [density, setDensity] = useState<{ date: string, percentage: number }[]>([]);

    useEffect(() => {
        fetchCalendarDensity().then(setDensity);
    }, []);

    return (
        <div className="grid grid-cols-7 gap-2 w-full max-w-2xl">
            {density.slice(-28).map((d, i) => (
                <div
                    key={i}
                    className="h-8 rounded-sm flex items-center justify-center text-[10px]"
                    style={{
                        backgroundColor: `rgba(96, 165, 250, ${d.percentage / 100})`,
                        border: '1px solid rgba(255,255,255,0.05)'
                    }}
                    title={`${d.date}: ${d.percentage}%`}
                >
                </div>
            ))}
        </div>
    )
}
