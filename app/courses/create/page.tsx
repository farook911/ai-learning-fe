"use client";

import { useState } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import { Upload, FileText, CheckCircle, AlertCircle, ArrowLeft, Sparkles } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";

const ThemeToggle = dynamic(() => import("../../components/ThemeToggle").then(mod => ({ default: mod.ThemeToggle })), {
    ssr: false,
});

export default function CreateCoursePage() {
    const router = useRouter();
    const [file, setFile] = useState<File | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
            setError("");
        }
    };

    const handleUpload = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!file) {
            setError("Please select a file to upload.");
            return;
        }

        setIsUploading(true);
        setError("");
        setSuccess("");

        const formData = new FormData();
        formData.append("file", file);

        const token = localStorage.getItem("token");

        try {
            await axios.post(
                `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8090"}/courses/upload`,
                formData,
                {
                    headers: {
                        "Content-Type": "multipart/form-data",
                        Authorization: `Bearer ${token}`,
                    },
                }
            );
            setSuccess("Course created successfully! Redirecting...");
            setTimeout(() => router.push("/dashboard"), 2000);
        } catch (err: any) {
            console.error(err);
            setError(
                err.response?.data?.detail || "Failed to upload course. Please try again."
            );
            setIsUploading(false);
        }
        // Note: isUploading stays true on success to prevent double submit during redirect
    };

    return (
        <div className="min-h-screen bg-background p-4 sm:p-8 transition-colors duration-300">
            {/* Theme Toggle */}
            <div className="fixed top-6 right-6 z-50">
                <ThemeToggle />
            </div>

            <div className="mx-auto max-w-3xl">
                {/* Header Section */}
                <div className="mb-8 flex items-center gap-4">
                    <Link
                        href="/dashboard"
                        className="p-2 rounded-full hover:bg-accent/50 text-muted-foreground hover:text-foreground transition-colors"
                    >
                        <ArrowLeft className="h-6 w-6" />
                    </Link>
                    <div>
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 mb-2">
                            <Sparkles className="w-3 h-3 text-primary" />
                            <span className="text-xs font-semibold text-primary">AI Course Generator</span>
                        </div>
                        <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-gold bg-clip-text text-transparent">
                            Create New Course
                        </h1>
                        <p className="text-muted-foreground mt-1">
                            Upload your study material and let AI build your curriculum
                        </p>
                    </div>
                </div>

                <div className="bg-card border border-border rounded-2xl shadow-xl overflow-hidden relative">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary via-gold to-primary" />

                    <div className="p-8">
                        <form onSubmit={handleUpload} className="space-y-8">

                            {/* Upload Area */}
                            <div className={`relative group border-2 border-dashed rounded-xl p-10 transition-all duration-300 text-center
                                ${file
                                    ? 'border-primary bg-primary/5'
                                    : 'border-border hover:border-primary/50 hover:bg-accent/50'
                                }`}
                            >
                                <input
                                    type="file"
                                    id="file-upload"
                                    accept=".pdf,.txt,.md"
                                    onChange={handleFileChange}
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                                />

                                <div className="relative z-10 flex flex-col items-center">
                                    {file ? (
                                        <>
                                            <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                                                <FileText className="h-8 w-8 text-primary" />
                                            </div>
                                            <p className="text-lg font-semibold text-foreground mb-1">
                                                {file.name}
                                            </p>
                                            <p className="text-sm text-muted-foreground mb-4">
                                                {(file.size / 1024).toFixed(2)} KB
                                            </p>
                                            <span className="px-4 py-2 rounded-full bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 text-sm font-medium z-30 cursor-pointer pointer-events-none">
                                                Click to replace
                                            </span>
                                        </>
                                    ) : (
                                        <>
                                            <div className="h-16 w-16 rounded-full bg-accent flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                                                <Upload className="h-8 w-8 text-muted-foreground group-hover:text-primary transition-colors" />
                                            </div>
                                            <p className="text-lg font-semibold text-foreground mb-2">
                                                Drop your file here
                                            </p>
                                            <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                                                Support for PDF, TXT, or Markdown files. Max file size: 10MB
                                            </p>
                                        </>
                                    )}
                                </div>
                            </div>

                            {/* AI Info Box */}
                            <div className="flex gap-4 p-4 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800">
                                <div className="flex-shrink-0">
                                    <Sparkles className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                                </div>
                                <div>
                                    <h3 className="text-sm font-semibold text-blue-900 dark:text-blue-300">
                                        AI Powered Generation
                                    </h3>
                                    <p className="mt-1 text-sm text-blue-700 dark:text-blue-400">
                                        Our advanced AI models will analyze your document structure, generate interactive modules, create quizzes, and prepare an AI tutor context automatically.
                                    </p>
                                </div>
                            </div>

                            {/* Progress / Status */}
                            {isUploading && !success && !error && (
                                <div className="space-y-3 animate-pulse">
                                    <div className="h-2 w-full bg-accent rounded-full overflow-hidden">
                                        <div className="h-full bg-primary animate-progress origin-left"></div>
                                    </div>
                                    <p className="text-center text-sm font-medium text-muted-foreground">
                                        Processing your document... This may take a moment.
                                    </p>
                                </div>
                            )}

                            {/* Error Message */}
                            {error && (
                                <div className="p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 flex items-center gap-3 text-red-700 dark:text-red-300 animate-in fade-in slide-in-from-top-2">
                                    <AlertCircle className="h-5 w-5 flex-shrink-0" />
                                    <p className="text-sm font-medium">{error}</p>
                                </div>
                            )}

                            {/* Success Message */}
                            {success && (
                                <div className="p-4 rounded-xl bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 flex items-center gap-3 text-green-700 dark:text-green-300 animate-in fade-in slide-in-from-top-2">
                                    <CheckCircle className="h-5 w-5 flex-shrink-0" />
                                    <p className="text-sm font-medium">{success}</p>
                                </div>
                            )}

                            {/* Action Buttons */}
                            <div className="flex items-center gap-4 pt-4">
                                <Link
                                    href="/dashboard"
                                    className="flex-1 py-3 px-4 rounded-lg border border-border font-semibold text-muted-foreground hover:bg-accent hover:text-foreground text-center transition-colors"
                                >
                                    Cancel
                                </Link>
                                <button
                                    type="submit"
                                    disabled={isUploading || !file}
                                    className="flex-1 py-3 px-4 rounded-lg bg-gradient-to-r from-primary to-primary-dark text-white font-semibold shadow-lg shadow-primary/25 hover:shadow-primary/40 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none transition-all duration-200"
                                >
                                    {isUploading ? "Generating Course..." : "Create Course"}
                                </button>
                            </div>

                        </form>
                    </div>
                </div>
            </div>

            <style jsx global>{`
                @keyframes progress {
                    0% { width: 0%; }
                    50% { width: 70%; }
                    100% { width: 100%; }
                }
                .animate-progress {
                    animation: progress 2s ease-in-out infinite;
                }
            `}</style>
        </div>
    );
}
