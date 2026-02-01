"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import axios from "axios";
import { BookOpen, Map, Plus, LogOut } from "lucide-react";

export default function Dashboard() {
    const router = useRouter();
    const [courses, setCourses] = useState([]); // Placeholder for now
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

    if (isLoading) return <div className="p-8">Loading...</div>;

    return (
        <div className="min-h-screen bg-gray-50">
            <nav className="bg-white shadow">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="flex h-16 justify-between">
                        <div className="flex items-center">
                            <BookOpen className="h-8 w-8 text-blue-600" />
                            <span className="ml-2 text-xl font-bold text-gray-900">AI Learning</span>
                        </div>
                        <div className="flex items-center">
                            <button onClick={handleLogout} className="flex items-center text-gray-600 hover:text-red-600">
                                <LogOut className="h-5 w-5 mr-1" /> Logout
                            </button>
                        </div>
                    </div>
                </div>
            </nav>

            <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">

                {/* Career Paths Section */}
                <section className="mb-12">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-2xl font-bold text-gray-900">My Career Paths</h2>
                        <Link href="/career/create" className="flex items-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
                            <Plus className="mr-2 h-4 w-4" /> New Path
                        </Link>
                    </div>

                    {careerPaths.length === 0 ? (
                        <div className="rounded-lg bg-white p-6 shadow text-center text-gray-500">
                            No career paths generated yet.
                        </div>
                    ) : (
                        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                            {careerPaths.map((path: any) => (
                                <div key={path.id} className="rounded-xl bg-white p-6 shadow transition hover:shadow-md">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 mb-4">
                                        <Map className="h-6 w-6 text-blue-600" />
                                    </div>
                                    <h3 className="text-lg font-semibold">{path.current_role} → {path.target_role}</h3>
                                    <p className="mt-2 text-sm text-gray-500 line-clamp-2">
                                        {path.roadmap?.roadmap_overview || "No overview available."}
                                    </p>
                                    <Link href={`/career/${path.id}`} className="mt-4 block text-sm font-medium text-blue-600 hover:text-blue-500">
                                        View Roadmap →
                                    </Link>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* Courses Section (Placeholder) */}
                <section>
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-2xl font-bold text-gray-900">Available Courses</h2>
                        <Link href="/courses/create" className="flex items-center rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700">
                            <Plus className="mr-2 h-4 w-4" /> Create Course
                        </Link>
                    </div>

                    {courses.length === 0 ? (
                        <div className="rounded-lg bg-white p-6 shadow text-center text-gray-500">
                            No courses created yet. Click "Create Course" to start.
                        </div>
                    ) : (
                        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                            {courses.map((course: any) => (
                                <div key={course.id} className="rounded-xl bg-white p-6 shadow transition hover:shadow-md">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 mb-4">
                                        <BookOpen className="h-6 w-6 text-green-600" />
                                    </div>
                                    <Link href={`/courses/${course.id}`} className="hover:underline hover:text-blue-600 block">
                                        <h3 className="text-lg font-semibold">{course.title}</h3>
                                    </Link>
                                    <p className="mt-2 text-sm text-gray-500 line-clamp-2">
                                        {course.description}
                                    </p>
                                    <div className="mt-4 flex space-x-2">
                                        <Link href={`/tutor/${course.id}`} className="flex-1 rounded-md border border-blue-600 px-3 py-2 text-center text-sm font-medium text-blue-600 hover:bg-blue-50">
                                            Start AI Tutor
                                        </Link>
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
