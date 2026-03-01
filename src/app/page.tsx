"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import OverviewTab from "@/components/dashboard/overview-tab";
import AppointmentsTab from "@/components/dashboard/appointments-tab";
import EquipmentsTab from "@/components/dashboard/equipments-tab";
import MembershipsTab from "@/components/dashboard/memberships-tab";

export default function Dashboard() {
  return (
    <div className="p-8 font-[family-name:var(--font-geist-sans)] max-w-[1400px] mx-auto">
      <div className="mb-8">
        <h2 className="text-3xl font-bold tracking-tight">Manager Dashboard</h2>
        <p className="text-muted-foreground mt-2">
          Overview of your courts, appointments, and general analytics.
        </p>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="appointments">Queue & Transactions</TabsTrigger>
          <TabsTrigger value="equipments">Equipments</TabsTrigger>
          <TabsTrigger value="memberships">Memberships</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <OverviewTab />
        </TabsContent>

        <TabsContent value="appointments" className="space-y-4">
          <AppointmentsTab />
        </TabsContent>

        <TabsContent value="equipments" className="space-y-4">
          <EquipmentsTab />
        </TabsContent>

        <TabsContent value="memberships" className="space-y-4">
          <MembershipsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
