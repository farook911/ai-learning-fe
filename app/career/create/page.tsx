"use client";

import { useState } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import { Loader2, Map, ArrowRight, Target, Briefcase, Sparkles } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";

const ThemeToggle = dynamic(() => import("../../components/ThemeToggle").then(mod => ({ default: mod.ThemeToggle })), {
    ssr: false,
});

export default function CreateCareerPathPage() {
    const router = useRouter();
    const [currentRole, setCurrentRole] = useState("");
    const [targetRole, setTargetRole] = useState("");
    const [isGenerating, setIsGenerating] = useState(false);
    const [error, setError] = useState("");

    const handleGenerate = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        setIsGenerating(true);

        const token = localStorage.getItem("token");
        if (!token) {
            router.push("/login");
            return;
        }

        try {
            await axios.post(
                `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8090"}/career/generate`,
                {
                    current_role: currentRole,
                    target_role: targetRole,
                },
                {
                    headers: { Authorization: `Bearer ${token}` },
                }
            );
            router.push("/dashboard");
        } catch (err: any) {
            console.error(err);
            setError(err.response?.data?.detail || "Failed to generate career path. Please try again.");
            setIsGenerating(false);
        }
    };

    return (
        <div className="relative flex min-h-screen items-center justify-center bg-background p-4 overflow-hidden">
            {/* Theme Toggle */}
            <div className="fixed top-6 right-6 z-50">
                <ThemeToggle />
            </div>

            {/* Background Effects */}
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-gold/5 to-primary/5" />
            <div className="absolute top-20 left-20 w-72 h-72 bg-primary/10 rounded-full blur-3xl animate-pulse" />
            <div className="absolute bottom-20 right-20 w-96 h-96 bg-gold/10 rounded-full blur-3xl animate-pulse delay-1000" />

            <div className="relative w-full max-w-lg">
                <div className="rounded-2xl bg-card border border-border p-8 shadow-2xl backdrop-blur-sm">
                    {/* Header */}
                    <div className="text-center mb-8">
                        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-primary-dark mb-6 shadow-lg shadow-primary/20">
                            <Map className="h-8 w-8 text-white" />
                        </div>
                        <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-gold bg-clip-text text-transparent mb-2">
                            Design Your Career
                        </h1>
                        <p className="text-muted-foreground">
                            Let AI map out your personalized roadmap to success
                        </p>
                    </div>

                    {error && (
                        <div className="mb-6 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 p-4 flex items-center gap-3 text-red-600 dark:text-red-400">
                            <span className="text-lg">⚠️</span>
                            <p className="text-sm font-medium">{error}</p>
                        </div>
                    )}

                    <form onSubmit={handleGenerate} className="space-y-6">
                        <div className="space-y-4">
                            {/* Current Role */}
                            <div>
                                <label className="block text-sm font-medium text-card-foreground mb-2 flex items-center gap-2">
                                    <Briefcase className="w-4 h-4 text-primary" />
                                    Current Role
                                </label>
                                <div className="relative group">
                                    <input
                                        type="text"
                                        required
                                        className="block w-full rounded-lg border border-input bg-background px-4 py-3 text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                                        placeholder="e.g. Junior Frontend Developer"
                                        value={currentRole}
                                        onChange={(e) => setCurrentRole(e.target.value)}
                                    />
                                    <div className="absolute inset-0 rounded-lg bg-primary/5 opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity" />
                                </div>
                            </div>

                            {/* Arrow Indicator */}
                            <div className="flex justify-center text-muted-foreground">
                                <ArrowRight className="w-6 h-6 rotate-90 sm:rotate-0 animate-bounce" />
                            </div>

                            {/* Target Role */}
                            <div>
                                <label className="block text-sm font-medium text-card-foreground mb-2 flex items-center gap-2">
                                    <Target className="w-4 h-4 text-gold" />
                                    Target Role
                                </label>
                                <div className="relative group">
                                    <input
                                        type="text"
                                        required
                                        className="block w-full rounded-lg border border-input bg-background px-4 py-3 text-foreground placeholder:text-muted-foreground focus:border-gold focus:ring-2 focus:ring-gold/20 transition-all"
                                        placeholder="e.g. Senior Solution Architect"
                                        value={targetRole}
                                        onChange={(e) => setTargetRole(e.target.value)}
                                    />
                                    <div className="absolute inset-0 rounded-lg bg-gold/5 opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity" />
                                </div>
                            </div>
                        </div>

                        <div className="pt-4">
                            <button
                                type="submit"
                                disabled={isGenerating}
                                className="group relative w-full flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-primary to-primary-dark px-4 py-4 text-white font-semibold shadow-lg shadow-primary/25 hover:shadow-primary/40 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed transition-all duration-200"
                            >
                                {isGenerating ? (
                                    <>
                                        <Loader2 className="h-5 w-5 animate-spin" />
                                        <span>Generating Your Path...</span>
                                    </>
                                ) : (
                                    <>
                                        <Sparkles className="h-5 w-5 group-hover:animate-pulse" />
                                        <span>Generate Roadmap</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </form>

                    <div className="mt-6 text-center">
                        <Link
                            href="/dashboard"
                            className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                        >
                            Cancel and go back
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
