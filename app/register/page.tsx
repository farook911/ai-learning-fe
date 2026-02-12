"use client";

import { useState } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock, Mail, User as UserIcon, ArrowRight, Sparkles, UserCircle } from "lucide-react";
import dynamic from "next/dynamic";

const ThemeToggle = dynamic(() => import("../components/ThemeToggle").then(mod => ({ default: mod.ThemeToggle })), {
    ssr: false,
});

export default function RegisterPage() {
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState("learner");
    const [error, setError] = useState("");

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        try {
            await axios.post(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8090"}/auth/register`, {
                email,
                password,
                role,
            });
            router.push("/login?registered=true");
        } catch (err: any) {
            if (err.response) {
                setError(err.response.data.detail || "Registration failed.");
            } else {
                setError("Registration failed. Please check your connection.");
            }
        }
    };

    return (
        <div className="relative flex min-h-screen items-center justify-center bg-background p-4 overflow-hidden">
            {/* Theme Toggle */}
            <div className="fixed top-6 right-6 z-50">
                <ThemeToggle />
            </div>

            {/* Animated Background */}
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-gold/5 to-primary/5" />
            <div className="absolute top-20 left-20 w-72 h-72 bg-primary/10 rounded-full blur-3xl animate-pulse" />
            <div className="absolute bottom-20 right-20 w-96 h-96 bg-gold/10 rounded-full blur-3xl animate-pulse delay-1000" />

            <div className="relative w-full max-w-md">
                <div className="space-y-8 rounded-2xl bg-card border border-border p-8 shadow-2xl backdrop-blur-sm">
                    {/* Header */}
                    <div className="text-center space-y-2">
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-accent border border-primary/20 mb-4">
                            <Sparkles className="w-4 h-4 text-primary" />
                            <span className="text-xs font-medium text-accent-foreground">
                                Join AI Learning
                            </span>
                        </div>
                        <h2 className="text-3xl font-bold bg-gradient-to-r from-primary to-gold bg-clip-text text-transparent">
                            Create Account
                        </h2>
                        <p className="text-muted-foreground">Start your learning journey today</p>
                    </div>

                    <form className="space-y-6" onSubmit={handleRegister}>
                        {error && (
                            <div className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 p-3 text-sm text-red-600 dark:text-red-400">
                                {error}
                            </div>
                        )}

                        <div className="space-y-4">
                            {/* Email Field */}
                            <div>
                                <label className="block text-sm font-medium text-card-foreground mb-2">
                                    Email
                                </label>
                                <div className="relative">
                                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                                        <Mail className="h-5 w-5 text-muted-foreground" />
                                    </div>
                                    <input
                                        type="email"
                                        required
                                        className="block w-full rounded-lg border border-input bg-background pl-10 pr-4 py-3 text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                                        placeholder="you@example.com"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                    />
                                </div>
                            </div>

                            {/* Password Field */}
                            <div>
                                <label className="block text-sm font-medium text-card-foreground mb-2">
                                    Password
                                </label>
                                <div className="relative">
                                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                                        <Lock className="h-5 w-5 text-muted-foreground" />
                                    </div>
                                    <input
                                        type="password"
                                        required
                                        className="block w-full rounded-lg border border-input bg-background pl-10 pr-4 py-3 text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                                        placeholder="••••••••"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                    />
                                </div>
                            </div>

                            {/* Role Selection */}
                            <div>
                                <label className="block text-sm font-medium text-card-foreground mb-2">
                                    <div className="flex items-center gap-2">
                                        <UserCircle className="h-4 w-4 text-muted-foreground" />
                                        I am a...
                                    </div>
                                </label>
                                <select
                                    value={role}
                                    onChange={(e) => setRole(e.target.value)}
                                    className="block w-full rounded-lg border border-input bg-background px-4 py-3 text-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                                >
                                    <option value="learner">Learner</option>
                                    <option value="trainer">Trainer</option>
                                </select>
                            </div>
                        </div>

                        {/* Submit Button */}
                        <button
                            type="submit"
                            className="group relative flex w-full justify-center items-center gap-2 rounded-lg bg-gradient-to-r from-primary to-primary-dark px-4 py-3 text-sm font-semibold text-white hover:from-gold hover:to-gold-dark focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 transition-all duration-300 hover:scale-[1.02] hover:shadow-xl glow-orange"
                        >
                            Create Account
                            <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                        </button>
                    </form>

                    {/* Login Link */}
                    <div className="text-center text-sm border-t border-border pt-6">
                        <span className="text-muted-foreground">Already have an account? </span>
                        <Link
                            href="/login"
                            className="font-semibold text-primary hover:text-primary-dark transition-colors"
                        >
                            Sign in
                        </Link>
                    </div>
                </div>

                {/* Floating Elements */}
                <div className="absolute -z-10 top-0 left-0 w-full h-full">
                    <div className="absolute top-1/4 -left-4 w-24 h-24 bg-primary/20 rounded-full blur-2xl animate-pulse" />
                    <div className="absolute bottom-1/4 -right-4 w-32 h-32 bg-gold/20 rounded-full blur-2xl animate-pulse delay-500" />
                </div>
            </div>
        </div>
    );
}
