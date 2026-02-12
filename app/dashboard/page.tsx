"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import axios from "axios";
import { BookOpen, Map, Plus, LogOut, Sparkles, GraduationCap, TrendingUp } from "lucide-react";
import dynamic from "next/dynamic";

const ThemeToggle = dynamic(() => import("../components/ThemeToggle").then(mod => ({ default: mod.ThemeToggle })), {
    ssr: false,
});

export default function Dashboard() {
    const router = useRouter();
    const [courses, setCourses] = useState([]);
    const [careerPaths, setCareerPaths] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const token = localStorage.getItem("token");
        if (!token) {
            router.push("/login");
            return;
        }

        const fetchData = async () => {
            try {
                const pathRes = await axios.get(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8090"}/career/my-paths`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setCareerPaths(pathRes.data);

                const courseRes = await axios.get(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8090"}/courses/my-courses`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setCourses(courseRes.data);

                setIsLoading(false);
            } catch (err) {
                console.error(err);
            }
        };
        fetchData();
    }, [router]);

    const handleLogout = () => {
        localStorage.removeItem("token");
        router.push("/login");
    }

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-background">
                <div className="text-center space-y-4">
                    <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent mx-auto"></div>
                    <p className="text-muted-foreground">Loading your dashboard...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background">
            {/* Navigation Bar */}
            <nav className="sticky top-0 z-40 bg-card/80 backdrop-blur-lg border-b border-border shadow-sm">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="flex h-16 justify-between items-center">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-gradient-to-br from-primary to-gold rounded-lg">
                                <GraduationCap className="h-6 w-6 text-white" />
                            </div>
                            <div>
                                <span className="text-xl font-bold bg-gradient-to-r from-primary to-gold bg-clip-text text-transparent">
                                    AI Learning
                                </span>
                                <p className="text-xs text-muted-foreground">Dashboard</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <ThemeToggle />
                            <button
                                onClick={handleLogout}
                                className="flex items-center gap-2 px-4 py-2 rounded-lg text-muted-foreground hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all"
                            >
                                <LogOut className="h-4 w-4" />
                                <span className="text-sm font-medium">Logout</span>
                            </button>
                        </div>
                    </div>
                </div>
            </nav>

            <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
                {/* Welcome Header */}
                <div className="mb-12">
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-accent border border-primary/20 mb-4">
                        <Sparkles className="w-4 h-4 text-primary" />
                        <span className="text-xs font-medium text-accent-foreground">
                            Your Learning Hub
                        </span>
                    </div>
                    <h1 className="text-4xl font-bold bg-gradient-to-r from-primary via-gold to-primary bg-clip-text text-transparent mb-2">
                        Welcome Back!
                    </h1>
                    <p className="text-muted-foreground">Continue your journey to excellence</p>
                </div>

                {/* Career Paths Section */}
                <section className="mb-12">
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-primary/10 rounded-lg">
                                <Map className="h-5 w-5 text-primary" />
                            </div>
                            <h2 className="text-2xl font-bold text-card-foreground">My Career Paths</h2>
                        </div>
                        <Link
                            href="/career/create"
                            className="group flex items-center gap-2 rounded-lg bg-gradient-to-r from-primary to-primary-dark px-4 py-2.5 text-sm font-semibold text-white hover:from-gold hover:to-gold-dark transition-all duration-300 hover:scale-105 hover:shadow-lg"
                        >
                            <Plus className="h-4 w-4" />
                            New Path
                        </Link>
                    </div>

                    {careerPaths.length === 0 ? (
                        <div className="rounded-2xl bg-card border border-border p-12 text-center">
                            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
                                <Map className="h-8 w-8 text-primary" />
                            </div>
                            <h3 className="text-lg font-semibold text-card-foreground mb-2">No Career Paths Yet</h3>
                            <p className="text-muted-foreground mb-6">Start by creating your personalized career roadmap</p>
                            <Link
                                href="/career/create"
                                className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-primary to-primary-dark text-white rounded-lg font-semibold hover:from-gold hover:to-gold-dark transition-all duration-300"
                            >
                                <Plus className="h-4 w-4" />
                                Create Your First Path
                            </Link>
                        </div>
                    ) : (
                        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                            {careerPaths.map((path: any) => (
                                <div
                                    key={path.id}
                                    className="group relative rounded-2xl bg-card border border-border p-6 shadow-sm hover:shadow-xl hover:border-primary/50 transition-all duration-300 hover:-translate-y-1"
                                >
                                    <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-primary/5 to-gold/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                                    <div className="relative">
                                        <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-primary-dark mb-4 group-hover:scale-110 transition-transform duration-300">
                                            <TrendingUp className="h-6 w-6 text-white" />
                                        </div>
                                        <h3 className="text-lg font-bold text-card-foreground mb-2">
                                            {path.current_role} → {path.target_role}
                                        </h3>
                                        <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
                                            {path.roadmap?.roadmap_overview || "No overview available."}
                                        </p>
                                        <Link
                                            href={`/career/${path.id}`}
                                            className="inline-flex items-center text-sm font-semibold text-primary hover:text-primary-dark transition-colors"
                                        >
                                            View Roadmap →
                                        </Link>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* Courses Section */}
                <section>
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-gold/10 rounded-lg">
                                <BookOpen className="h-5 w-5 text-gold" />
                            </div>
                            <h2 className="text-2xl font-bold text-card-foreground">Available Courses</h2>
                        </div>
                        <Link
                            href="/courses/create"
                            className="group flex items-center gap-2 rounded-lg bg-gradient-to-r from-gold to-gold-dark px-4 py-2.5 text-sm font-semibold text-white hover:from-primary hover:to-primary-dark transition-all duration-300 hover:scale-105 hover:shadow-lg"
                        >
                            <Plus className="h-4 w-4" />
                            Create Course
                        </Link>
                    </div>

                    {courses.length === 0 ? (
                        <div className="rounded-2xl bg-card border border-border p-12 text-center">
                            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gold/10 mb-4">
                                <BookOpen className="h-8 w-8 text-gold" />
                            </div>
                            <h3 className="text-lg font-semibold text-card-foreground mb-2">No Courses Yet</h3>
                            <p className="text-muted-foreground mb-6">Create your first AI-powered course</p>
                            <Link
                                href="/courses/create"
                                className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-gold to-gold-dark text-white rounded-lg font-semibold hover:from-primary hover:to-primary-dark transition-all duration-300"
                            >
                                <Plus className="h-4 w-4" />
                                Create Your First Course
                            </Link>
                        </div>
                    ) : (
                        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                            {courses.map((course: any) => (
                                <div
                                    key={course.id}
                                    className="group relative rounded-2xl bg-card border border-border p-6 shadow-sm hover:shadow-xl hover:border-primary/50 transition-all duration-300 hover:-translate-y-1"
                                >
                                    <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-gold/5 to-primary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                                    <div className="relative">
                                        <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br from-gold to-gold-dark mb-4 group-hover:scale-110 transition-transform duration-300">
                                            <BookOpen className="h-6 w-6 text-white" />
                                        </div>
                                        <Link href={`/courses/${course.id}`} className="block">
                                            <h3 className="text-lg font-bold text-card-foreground mb-2 group-hover:text-primary transition-colors">
                                                {course.title}
                                            </h3>
                                        </Link>
                                        <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
                                            {course.description}
                                        </p>
                                        <div className="flex gap-2">
                                            <Link
                                                href={`/courses/${course.id}`}
                                                className="flex-1 text-center rounded-lg border-2 border-primary px-3 py-2 text-sm font-semibold text-primary hover:bg-primary hover:text-white transition-all"
                                            >
                                                Start Learning
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </main>
        </div>
    );
}
