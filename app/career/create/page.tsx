"use client";

import { useState } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import { Loader2, Map } from "lucide-react";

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
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
            <div className="w-full max-w-md rounded-xl bg-white p-8 shadow-lg">
                <div className="mb-8 text-center">
                    <div className="flex justify-center mb-4">
                        <div className="bg-blue-100 p-3 rounded-full">
                            <Map className="h-8 w-8 text-blue-600" />
                        </div>
                    </div>
                    <h1 className="text-2xl font-bold text-gray-900">Create Career Path</h1>
                    <p className="mt-2 text-sm text-gray-600">
                        Let AI map out your journey from where you are to where you want to be.
                    </p>
                </div>

                {error && (
                    <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-600">
                        {error}
                    </div>
                )}

                <form onSubmit={handleGenerate} className="space-y-6">
                    <div>
                        <label htmlFor="current_role" className="block text-sm font-medium text-gray-700">
                            Current Role
                        </label>
                        <input
                            id="current_role"
                            type="text"
                            required
                            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                            placeholder="e.g. Junior Frontend Developer"
                            value={currentRole}
                            onChange={(e) => setCurrentRole(e.target.value)}
                        />
                    </div>

                    <div>
                        <label htmlFor="target_role" className="block text-sm font-medium text-gray-700">
                            Target Role
                        </label>
                        <input
                            id="target_role"
                            type="text"
                            required
                            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                            placeholder="e.g. Senior Full Stack Engineer"
                            value={targetRole}
                            onChange={(e) => setTargetRole(e.target.value)}
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={isGenerating}
                        className="flex w-full items-center justify-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50"
                    >
                        {isGenerating ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Generating Path...
                            </>
                        ) : (
                            "Generate Roadmap"
                        )}
                    </button>
                </form>

                <div className="mt-4 text-center">
                    <button onClick={() => router.back()} className="text-sm text-gray-500 hover:text-gray-700">
                        Cancel
                    </button>
                </div>
            </div>
        </div>
    );
}
