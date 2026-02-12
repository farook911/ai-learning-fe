"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { useRouter, useParams } from "next/navigation";
import { ArrowLeft, Clock, Map, Calendar, Target, Sparkles } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";

const ThemeToggle = dynamic(() => import("../../components/ThemeToggle").then(mod => ({ default: mod.ThemeToggle })), {
    ssr: false,
});

export default function CareerPathPage() {
    const router = useRouter();
    const params = useParams();
    const id = params?.id;

    const [path, setPath] = useState<any>(null);
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!id) return;
        const fetchPath = async () => {
            const token = localStorage.getItem("token");
            if (!token) {
                router.push("/login");
                return;
            }
            try {
                const res = await axios.get(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8090"}/career/${id}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setPath(res.data);
            } catch (err: any) {
                console.error(err);
                setError("Failed to load career path.");
            } finally {
                setIsLoading(false);
            }
        };
        fetchPath();
    }, [id, router]);

    if (error) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-background p-4">
                <div className="text-center space-y-4">
                    <p className="text-red-500 font-medium">{error}</p>
                    <Link href="/dashboard" className="text-primary hover:underline">
                        Return to Dashboard
                    </Link>
                </div>
            </div>
        );
    }

    if (isLoading || !path) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-background">
                <div className="text-center space-y-4">
                    <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent mx-auto"></div>
                    <p className="text-muted-foreground">Loading your roadmap...</p>
                </div>
            </div>
        );
    }

    const roadmap = path.roadmap;

    return (
        <div className="min-h-screen bg-background p-4 sm:p-8 transition-colors duration-300">
            {/* Theme Toggle */}
            <div className="fixed top-6 right-6 z-50">
                <ThemeToggle />
            </div>

            <div className="mx-auto max-w-4xl">
                {/* Back Button */}
                <Link
                    href="/dashboard"
                    className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground mb-6 transition-colors"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Back to Dashboard
                </Link>

                {/* Header Card */}
                <div className="relative overflow-hidden rounded-2xl bg-card border border-border shadow-lg mb-12">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary via-gold to-primary" />
                    <div className="p-8">
                        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6">
                            <div className="flex items-start gap-4">
                                <div className="p-3 bg-primary/10 rounded-xl">
                                    <Map className="h-8 w-8 text-primary" />
                                </div>
                                <div>
                                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                                        <Calendar className="h-4 w-4" />
                                        <span>Generated on {new Date(path.created_at).toLocaleDateString()}</span>
                                    </div>
                                    <h1 className="text-3xl font-bold text-foreground mb-2 flex items-center flex-wrap gap-2">
                                        <span className="text-muted-foreground">{path.current_role}</span>
                                        <ArrowLeft className="h-6 w-6 text-primary rotate-180" />
                                        <span className="bg-gradient-to-r from-primary to-gold bg-clip-text text-transparent">
                                            {path.target_role}
                                        </span>
                                    </h1>
                                </div>
                            </div>
                            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent border border-primary/20">
                                <Sparkles className="w-4 h-4 text-primary" />
                                <span className="text-sm font-medium text-accent-foreground">AI Generated Plan</span>
                            </div>
                        </div>

                        <div className="mt-8 p-6 rounded-xl bg-muted/50 border border-border">
                            <h3 className="text-lg font-semibold text-foreground mb-3 flex items-center gap-2">
                                <Target className="h-5 w-5 text-gold" />
                                Executive Summary
                            </h3>
                            <p className="text-muted-foreground leading-relaxed">
                                {roadmap?.roadmap_overview}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Timeline Steps */}
                <div className="space-y-8 relative">
                    {/* Vertical Line */}
                    <div className="hidden md:block absolute left-[2.25rem] top-8 bottom-8 w-0.5 bg-gradient-to-b from-primary/50 via-gold/50 to-transparent" />

                    <h2 className="text-2xl font-bold text-foreground mb-8 flex items-center gap-3">
                        <span className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-white text-sm font-bold shadow-lg shadow-primary/30">
                            #
                        </span>
                        Your Career Roadmap
                    </h2>

                    {roadmap?.steps?.map((step: any, index: number) => (
                        <div key={index} className="relative flex flex-col md:flex-row gap-6 group">
                            {/* Step Number Bubble */}
                            <div className="flex-shrink-0 flex flex-col items-center md:items-start">
                                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-card border-2 border-primary text-primary font-bold shadow-lg z-10 group-hover:scale-110 transition-transform duration-300">
                                    {index + 1}
                                </div>
                            </div>

                            {/* Content Card */}
                            <div className="flex-1 rounded-2xl bg-card border border-border p-6 shadow-sm hover:shadow-xl hover:border-primary/30 transition-all duration-300 group-hover:-translate-y-1">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                                    <h3 className="text-xl font-bold text-foreground">
                                        {step.step_title}
                                    </h3>
                                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 text-xs font-semibold uppercase tracking-wider">
                                        <Clock className="h-3 w-3" />
                                        {step.estimated_duration}
                                    </div>
                                </div>
                                <p className="text-muted-foreground leading-relaxed">
                                    {step.description}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Footer Action */}
                <div className="mt-16 text-center">
                    <p className="text-muted-foreground mb-4">Ready to start learning?</p>
                    <Link
                        href="/courses/create"
                        className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-gradient-to-r from-primary to-primary-dark text-white font-bold shadow-lg shadow-primary/25 hover:shadow-primary/40 hover:scale-105 transition-all duration-300"
                    >
                        Create a Course for this Path
                        <ArrowLeft className="h-5 w-5 rotate-180" />
                    </Link>
                </div>
            </div>
        </div>
    );
}
