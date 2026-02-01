"use client";

import { useState } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import { Upload, FileText, CheckCircle, AlertCircle } from "lucide-react";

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
        } finally {
            setIsUploading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-xl">
                <h1 className="text-3xl font-bold text-gray-900 text-center mb-8">
                    Create New Course
                </h1>

                <div className="bg-white rounded-xl shadow-lg p-8">
                    <form onSubmit={handleUpload} className="space-y-6">

                        {/* Upload Area */}
                        <div className={`mt-2 flex justify-center rounded-lg border border-dashed border-gray-900/25 px-6 py-10 ${file ? 'bg-blue-50 border-blue-300' : ''}`}>
                            <div className="text-center">
                                {file ? (
                                    <div className="flex flex-col items-center">
                                        <FileText className="mx-auto h-12 w-12 text-blue-500" />
                                        <p className="mt-4 text-sm font-medium text-gray-900">{file.name}</p>
                                        <p className="text-xs text-gray-500">{(file.size / 1024).toFixed(2)} KB</p>
                                        <button
                                            type="button"
                                            onClick={() => setFile(null)}
                                            className="mt-2 text-sm text-red-600 hover:text-red-500"
                                        >
                                            Remove
                                        </button>
                                    </div>
                                ) : (
                                    <>
                                        <Upload className="mx-auto h-12 w-12 text-gray-300" aria-hidden="true" />
                                        <div className="mt-4 flex text-sm leading-6 text-gray-600 justify-center">
                                            <label
                                                htmlFor="file-upload"
                                                className="relative cursor-pointer rounded-md bg-white font-semibold text-blue-600 focus-within:outline-none focus-within:ring-2 focus-within:ring-blue-600 focus-within:ring-offset-2 hover:text-blue-500"
                                            >
                                                <span>Upload a file</span>
                                                <input
                                                    id="file-upload"
                                                    name="file-upload"
                                                    type="file"
                                                    accept=".pdf,.txt,.md"
                                                    className="sr-only"
                                                    onChange={handleFileChange}
                                                />
                                            </label>
                                            <p className="pl-1">or drag and drop</p>
                                        </div>
                                        <p className="text-xs leading-5 text-gray-600">PDF, TXT up to 10MB</p>
                                    </>
                                )}
                            </div>
                        </div>

                        {/* AI Warning */}
                        <div className="rounded-md bg-blue-50 p-4">
                            <div className="flex">
                                <div className="flex-shrink-0">
                                    <AlertCircle className="h-5 w-5 text-blue-400" aria-hidden="true" />
                                </div>
                                <div className="ml-3">
                                    <h3 className="text-sm font-medium text-blue-800">AI Processing</h3>
                                    <div className="mt-2 text-sm text-blue-700">
                                        <p>
                                            Our AI will analyze your document to generate modules and quizzes automatically.
                                            This process might take a few seconds.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Error/Success Messages */}
                        {error && (
                            <div className="rounded-md bg-red-50 p-3 text-sm text-red-600 flex items-center">
                                <AlertCircle className="h-4 w-4 mr-2" /> {error}
                            </div>
                        )}
                        {success && (
                            <div className="rounded-md bg-green-50 p-3 text-sm text-green-600 flex items-center">
                                <CheckCircle className="h-4 w-4 mr-2" /> {success}
                            </div>
                        )}

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={isUploading || !file}
                            className="flex w-full justify-center rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isUploading ? "Generating Course..." : "Create Course"}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
