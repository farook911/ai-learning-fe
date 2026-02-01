"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { useRouter, useParams } from "next/navigation";
import { ArrowLeft, CheckCircle, Clock, Map } from "lucide-react";

export default function CareerPathPage() {
    const router = useRouter();
    const params = useParams();
    const id = params?.id;

    const [path, setPath] = useState<any>(null);
    const [error, setError] = useState("");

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
            }
        };
        fetchPath();
    }, [id, router]);

    if (error) return <div className="p-8 text-red-600">{error}</div>;
    if (!path) return <div className="p-8">Loading roadmap...</div>;

    const roadmap = path.roadmap;

    return (
        <div className="min-h-screen bg-gray-50 p-8">
            <div className="mx-auto max-w-4xl">
                <button onClick={() => router.back()} className="mb-6 flex items-center text-sm text-gray-500 hover:text-gray-900">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
                </button>

                <div className="mb-8 rounded-xl bg-white p-8 shadow-sm">
                    <div className="flex items-center space-x-4 mb-6">
                        <div className="bg-blue-100 p-3 rounded-full">
                            <Map className="h-8 w-8 text-blue-600" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900">{path.current_role} → {path.target_role}</h1>
                            <p className="text-gray-500 text-sm">Generated on {new Date(path.created_at).toLocaleDateString()}</p>
                        </div>
                    </div>

                    <div className="prose max-w-none text-gray-600">
                        <h3 className="text-lg font-semibold text-gray-800">Overview</h3>
                        <p>{roadmap?.roadmap_overview}</p>
                    </div>
                </div>

                <div className="space-y-6">
                    <h2 className="text-xl font-bold text-gray-900">Your Roadmap Steps</h2>
                    {roadmap?.steps?.map((step: any, index: number) => (
                        <div key={index} className="flex gap-4">
                            <div className="flex flex-col items-center">
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-white text-sm font-bold">
                                    {index + 1}
                                </div>
                                {index < roadmap.steps.length - 1 && (
                                    <div className="w-0.5 grow bg-gray-200 my-2"></div>
                                )}
                            </div>
                            <div className="flex-1 rounded-lg bg-white p-6 shadow-sm">
                                <h3 className="text-lg font-semibold text-gray-900">{step.step_title}</h3>
                                <div className="mt-2 flex items-center text-xs text-blue-600 font-medium uppercase tracking-wide">
                                    <Clock className="mr-1 h-3 w-3" /> {step.estimated_duration}
                                </div>
                                <p className="mt-2 text-gray-600">
                                    {step.description}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>

            </div>
        </div>
    );
}
