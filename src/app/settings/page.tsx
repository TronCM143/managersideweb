"use client";

import { useEffect, useState } from "react";
import {
    fetchProfile,
    updateProfile,
    changePassword,
    fetchQRCode,
    updateQRCode,
    ManagerProfile
} from "@/lib/settings";
import { uploadImage } from "@/lib/supabase";
import { clearSession } from "@/lib/auth";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
    User,
    Lock,
    QrCode,
    LogOut,
    Save,
    Upload,
    Loader2,
    CheckCircle2,
    AlertCircle,
    Plus
} from "lucide-react";
import Image from "next/image";
import { toast } from "sonner";

export default function SettingsPage() {
    const router = useRouter();

    // Profile State
    const [profile, setProfile] = useState<ManagerProfile | null>(null);
    const [profileLoading, setProfileLoading] = useState(true);
    const [savingProfile, setSavingProfile] = useState(false);

    // Password State
    const [passwords, setPasswords] = useState({ current: "", new: "", confirm: "" });
    const [changingPass, setChangingPass] = useState(false);

    // QR Code State
    const [qrCode, setQrCode] = useState<string | null>(null);
    const [qrLoading, setQrLoading] = useState(true);
    const [uploadingQR, setUploadingQR] = useState(false);

    useEffect(() => {
        async function loadData() {
            try {
                const [prof, qr] = await Promise.all([fetchProfile(), fetchQRCode()]);
                setProfile(prof);
                setQrCode(qr);
            } catch (error) {
                console.error("Failed to load settings:", error);
            } finally {
                setProfileLoading(false);
                setQrLoading(false);
            }
        }
        loadData();
    }, []);

    const handleProfileUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!profile) return;
        setSavingProfile(true);
        try {
            await updateProfile({
                firstName: profile.firstName,
                lastName: profile.lastName,
                phoneNumber: profile.phoneNumber,
            });
            toast.success("Profile Updated", { description: "Your profile changes have been saved." });
        } catch (error) {
            toast.error("Update Failed", { description: "There was an error saving your profile." });
        } finally {
            setSavingProfile(false);
        }
    };

    const handlePasswordChange = async (e: React.FormEvent) => {
        e.preventDefault();
        if (passwords.new !== passwords.confirm) {
            toast.error("Error", { description: "New passwords do not match." });
            return;
        }
        setChangingPass(true);
        try {
            const res = await changePassword(passwords.current, passwords.new);
            if (res.success) {
                toast.success("Password Changed", { description: "Your password has been updated." });
                setPasswords({ current: "", new: "", confirm: "" });
            } else {
                toast.error("Error", { description: res.error || "Failed to change password." });
            }
        } catch (error) {
            toast.error("Error", { description: "An unexpected error occurred." });
        } finally {
            setChangingPass(false);
        }
    };

    const handleQRUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploadingQR(true);
        try {
            const url = await uploadImage(file);
            await updateQRCode(url);
            setQrCode(url);
            toast.success("QR Code Updated", { description: "Your manager QR code has been updated." });
        } catch (error) {
            toast.error("Upload Failed", { description: "Failed to upload and update QR code." });
        } finally {
            setUploadingQR(false);
        }
    };

    const handleLogout = () => {
        clearSession();
        router.push("/login");
    };

    if (profileLoading) {
        return <div className="p-8 flex items-center justify-center min-h-[400px] text-muted-foreground animate-pulse">Loading settings...</div>;
    }

    return (
        <div className="p-8 max-w-5xl mx-auto space-y-8">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
                <p className="text-muted-foreground mt-1">
                    Manage your account profile, security, and QR code.
                </p>
            </div>

            <div className="grid gap-8 md:grid-cols-2">
                {/* Profile Card */}
                <Card className="border-border/50 bg-card/30">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <User className="h-5 w-5 text-blue-400" /> Profile Information
                        </CardTitle>
                        <CardDescription>Update your personal details.</CardDescription>
                    </CardHeader>
                    <form onSubmit={handleProfileUpdate}>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="firstName">First Name</Label>
                                    <Input
                                        id="firstName"
                                        value={profile?.firstName || ""}
                                        onChange={e => setProfile(p => p ? { ...p, firstName: e.target.value } : null)}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="lastName">Last Name</Label>
                                    <Input
                                        id="lastName"
                                        value={profile?.lastName || ""}
                                        onChange={e => setProfile(p => p ? { ...p, lastName: e.target.value } : null)}
                                    />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="username">Username (Non-editable)</Label>
                                <Input id="username" value={profile?.username || ""} disabled className="bg-muted/50" />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="phone">Phone Number</Label>
                                <Input
                                    id="phone"
                                    value={profile?.phoneNumber || ""}
                                    onChange={e => setProfile(p => p ? { ...p, phoneNumber: e.target.value } : null)}
                                />
                            </div>
                        </CardContent>
                        <CardFooter>
                            <Button type="submit" disabled={savingProfile} className="w-full bg-blue-600 hover:bg-blue-500">
                                {savingProfile ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                                Save Changes
                            </Button>
                        </CardFooter>
                    </form>
                </Card>

                {/* Password Card */}
                <Card className="border-border/50 bg-card/30">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Lock className="h-5 w-5 text-emerald-400" /> Change Password
                        </CardTitle>
                        <CardDescription>Keep your account secure with a strong password.</CardDescription>
                    </CardHeader>
                    <form onSubmit={handlePasswordChange}>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="currentPass">Current Password</Label>
                                <Input
                                    id="currentPass"
                                    type="password"
                                    required
                                    value={passwords.current}
                                    onChange={e => setPasswords({ ...passwords, current: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="newPass">New Password</Label>
                                <Input
                                    id="newPass"
                                    type="password"
                                    required
                                    value={passwords.new}
                                    onChange={e => setPasswords({ ...passwords, new: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="confirmPass">Confirm New Password</Label>
                                <Input
                                    id="confirmPass"
                                    type="password"
                                    required
                                    value={passwords.confirm}
                                    onChange={e => setPasswords({ ...passwords, confirm: e.target.value })}
                                />
                            </div>
                        </CardContent>
                        <CardFooter>
                            <Button type="submit" disabled={changingPass} className="w-full bg-emerald-600 hover:bg-emerald-500">
                                {changingPass ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <CheckCircle2 className="h-4 w-4 mr-2" />}
                                Update Password
                            </Button>
                        </CardFooter>
                    </form>
                </Card>

                {/* QR Code Card */}
                <Card className="border-border/50 bg-card/30">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <QrCode className="h-5 w-5 text-amber-400" /> Manager QR Code
                        </CardTitle>
                        <CardDescription>Your personal QR code for client check-ins.</CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col items-center justify-center space-y-4 min-h-[250px]">
                        {qrLoading ? (
                            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                        ) : qrCode ? (
                            <div className="relative group overflow-hidden rounded-xl border-4 border-white">
                                <Image src={qrCode} alt="Manager QR Code" width={200} height={200} className="object-cover" />
                                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                    <Label htmlFor="qr-upload" className="cursor-pointer bg-white text-black px-4 py-2 rounded-lg font-bold flex items-center gap-2">
                                        <Upload className="h-4 w-4" /> Change
                                    </Label>
                                </div>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center gap-3 text-muted-foreground italic">
                                <AlertCircle className="h-10 w-10 opacity-20" />
                                No QR code uploaded yet.
                            </div>
                        )}
                        <Input
                            id="qr-upload"
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleQRUpload}
                            disabled={uploadingQR}
                        />
                    </CardContent>
                    <CardFooter>
                        {!qrCode && (
                            <Button asChild variant="outline" className="w-full border-border/50" disabled={uploadingQR}>
                                <Label htmlFor="qr-upload" className="cursor-pointer w-full h-full flex items-center justify-center">
                                    {uploadingQR ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Plus className="h-4 w-4 mr-2" />}
                                    Upload QR Code
                                </Label>
                            </Button>
                        )}
                    </CardFooter>
                </Card>

                {/* Danger Zone Card */}
                <Card className="border-rose-500/20 bg-rose-500/5">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-rose-500">
                            <AlertCircle className="h-5 w-5" /> Danger Zone
                        </CardTitle>
                        <CardDescription>Destructive actions for your session.</CardDescription>
                    </CardHeader>
                    <CardContent className="pt-4">
                        <p className="text-sm text-muted-foreground mb-6">
                            Logging out will end your current session. You will need to re-authenticate to access the dashboard.
                        </p>
                        <Button variant="destructive" className="w-full" onClick={handleLogout}>
                            <LogOut className="h-4 w-4 mr-2" /> Sign Out
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
