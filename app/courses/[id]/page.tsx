"use client";

import { useEffect, useState, useRef } from "react";
import axios from "axios";
import Vapi from "@vapi-ai/web";
import { useRouter, useParams } from "next/navigation";
import {
    ArrowLeft, BookOpen, CheckCircle, HelpCircle,
    Mic, MicOff, MessageSquare, Send, X, Award
} from "lucide-react";

// Initialize Vapi Client outside component to avoid re-init
const vapi = new Vapi("da6a36c0-9e5a-45ad-8483-ac76a4628294");

export default function CoursePlayerPage() {
    const router = useRouter();
    const params = useParams();
    const id = params?.id;

    // -- Course State --
    const [course, setCourse] = useState<any>(null);
    const [activeModuleIndex, setActiveModuleIndex] = useState(0);
    const [showQuiz, setShowQuiz] = useState(false);
    const [quizAnswers, setQuizAnswers] = useState<{ [key: number]: number }>({});
    const [quizResult, setQuizResult] = useState<number | null>(null);

    // -- Exam & Certificate State --
    const [showCertificate, setShowCertificate] = useState(false);
    const [isExamMode, setIsExamMode] = useState(false);
    const [examAnswers, setExamAnswers] = useState<{ [key: string]: number }>({});
    const [examScore, setExamScore] = useState<number | null>(null);
    const [completedModules, setCompletedModules] = useState<number[]>([]);

    // -- Voice/Tutor State (Moved Up) --
    const [tutorContext, setTutorContext] = useState<any>(null);
    const [isConnected, setIsConnected] = useState(false);
    const [isTalking, setIsTalking] = useState(false);
    const [showTutorPanel, setShowTutorPanel] = useState(true); // Default open
    const [messages, setMessages] = useState<any[]>([]);
    const [inputText, setInputText] = useState("");
    const messagesEndRef = useRef<HTMLDivElement>(null);

    // Load progress from localStorage on mount
    // Load progress from Backend on mount
    useEffect(() => {
        if (!id) return;
        const fetchProgress = async () => {
            const token = localStorage.getItem("token");
            if (!token) return;
            try {
                const res = await axios.get(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8090"}/courses/${id}/progress`, {
                    headers: { Authorization: `Bearer ${token}` }
                });

                if (res.data) {
                    setCompletedModules(res.data.completed_module_ids || []);
                    // Only set active module if valid
                    if (typeof res.data.active_module_index === 'number') {
                        setActiveModuleIndex(res.data.active_module_index);
                    }
                    // Load transcript
                    if (res.data.transcript && Array.isArray(res.data.transcript)) {
                        setMessages(res.data.transcript);
                    }
                }
            } catch (err) {
                console.error("Failed to fetch progress:", err);
            }
        };
        fetchProgress();
    }, [id]);

    // Persist active module AND transcript change to Backend
    useEffect(() => {
        if (!id || !course) return;

        // Debounce to prevent too many requests
        const timeoutId = setTimeout(() => {
            const token = localStorage.getItem("token");
            if (!token) return;

            axios.post(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8090"}/courses/${id}/progress`, {
                active_module_index: activeModuleIndex,
                transcript: messages.map(m => ({ role: m.role, content: m.content }))
            }, {
                headers: { Authorization: `Bearer ${token}` }
            }).catch(e => console.error("Save progress failed", e));
        }, 2000); // 2s debounce

        return () => clearTimeout(timeoutId);
    }, [activeModuleIndex, messages, id, course]);

    // Keep course ref up to date for event handlers
    const courseRef = useRef(course);
    useEffect(() => {
        courseRef.current = course;
    }, [course]);

    // ... (Vapi setup omitted, unchanged) ...

    // Quiz Helper
    const handleQuizSubmit = () => {
        if (!course) return;
        const activeModule = course.modules[activeModuleIndex];
        const questions = activeModule.quizzes[0]?.questions || [];

        if (questions.length === 0) return;

        let score = 0;
        questions.forEach((q: any, idx: number) => {
            if (Number(quizAnswers[idx]) === Number(q.correct_option_index)) {
                score++;
            }
        });
        setQuizResult(score);

        // Mark complete if score > 50%
        if (score >= questions.length / 2) {
            setCompletedModules(prev => {
                const newProgress = prev.includes(activeModuleIndex) ? prev : [...prev, activeModuleIndex];

                // Save to Backend immediately
                const token = localStorage.getItem("token");
                if (token) {
                    axios.post(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8090"}/courses/${id}/progress`, {
                        active_module_index: activeModuleIndex,
                        completed_module_index: activeModuleIndex
                    }, {
                        headers: { Authorization: `Bearer ${token}` }
                    }).catch(e => console.error("Save complete failed", e));
                }

                return newProgress;
            });
        }
    };

    // -- Voice/Tutor State --
    // (Moved to top)

    // 1. Fetch Data (Course + Tutor Context)
    useEffect(() => {
        if (!id) return;
        const fetchData = async () => {
            const token = localStorage.getItem("token");
            if (!token) {
                router.push("/login");
                return;
            }
            try {
                // Parallel fetching
                const [courseRes, tutorRes] = await Promise.all([
                    axios.get(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8090"}/courses/${id}`, {
                        headers: { Authorization: `Bearer ${token}` }
                    }),
                    axios.get(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8090"}/tutor/context/${id}`, {
                        headers: { Authorization: `Bearer ${token}` }
                    })
                ]);

                setCourse(courseRes.data);
                setTutorContext(tutorRes.data);
            } catch (err) {
                console.error(err);
            }
        };
        fetchData();
    }, [id, router]);

    // 2. Vapi Setup
    useEffect(() => {
        const onCallStart = () => setIsConnected(true);
        const onCallEnd = () => setIsConnected(false);
        const onSpeechStart = () => setIsTalking(true);
        const onSpeechEnd = () => setIsTalking(false);

        const onMessage = (message: any) => {
            if (message.type === "transcript" && message.transcriptType === "final") {
                setMessages(prev => [...prev, { role: message.role, content: message.transcript }]);
            }
            if (message.type === "function-call") {
                if (message.functionCall?.name === "setActiveModule") {
                    const idx = message.functionCall.parameters.moduleIndex;
                    const currentCourse = courseRef.current;
                    if (typeof idx === "number" && currentCourse) {
                        // Validate index
                        if (idx >= 0 && idx < currentCourse.modules.length) {
                            setActiveModuleIndex(idx);
                            setShowQuiz(false); // Reset view to content
                            setIsExamMode(false);
                        }
                    }
                }
            }
        };

        vapi.on("call-start", onCallStart);
        vapi.on("call-end", onCallEnd);
        vapi.on("speech-start", onSpeechStart);
        vapi.on("speech-end", onSpeechEnd);
        vapi.on("message", onMessage);

        return () => {
            vapi.off("call-start", onCallStart);
            vapi.off("call-end", onCallEnd);
            vapi.off("speech-start", onSpeechStart);
            vapi.off("speech-end", onSpeechEnd);
            vapi.off("message", onMessage);
            vapi.stop();
        };
    }, []); // Run once on mount

    // Scroll chat
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);


    // -- Handlers --
    const startCall = async () => {
        if (!tutorContext || !course) return;
        setMessages(prev => [...prev, { role: "system", content: "AI Tutor connecting..." }]);

        // Inject current context override + HISTORY
        const activeMod = course.modules[activeModuleIndex];

        // Summarize last 5 interactions for context
        const recentHistory = messages.slice(-10).map(m => `${m.role}: ${m.content}`).join("\n");

        const contextOverride = `
        \n[CRITICAL INSTRUCTION: CURRENT STATE]
        The student is currently looking at Module ${activeModuleIndex + 1}: "${activeMod?.title || 'Unknown'}".
        
        [CONVERSATION HISTORY]
        ${recentHistory}

        [INSTRUCTION]
        If there is history, CONTINUE the conversation naturally. Do NOT introduce yourself again.
        If the history shows you already explained this module, ask if they have questions or want to take a quiz.
        If there is no history, START by explaining the module.
        `;

        try {
            await vapi.start({
                model: {
                    provider: "openai",
                    model: "gpt-3.5-turbo",
                    systemPrompt: tutorContext.system_prompt + contextOverride,
                    tools: tutorContext.tools
                },
                voice: {
                    provider: "11labs",
                    voiceId: "burt",
                },
            });
            setShowTutorPanel(true); // Open panel if closed
        } catch (e) {
            console.error("Vapi Error:", e);
        }
    };

    const stopCall = () => {
        vapi.stop();
        setMessages(prev => [...prev, { role: "system", content: "Session Ended." }]);
    };

    const handleSendMessage = () => {
        if (!inputText.trim()) return;
        setMessages(prev => [...prev, { role: "user", content: inputText }]);
        setInputText("");
        // vapi.send(...) logic if supported
    };



    // Exam Logic
    const startExam = () => {
        setIsExamMode(true);
        setShowQuiz(false);
        setExamScore(null);
        setExamAnswers({});
        // Close tutor to focus
        setShowTutorPanel(false);
    };

    const submitExam = () => {
        if (!course) return;
        let totalQuestions = 0;
        let correct = 0;

        course.modules.forEach((mod: any, modIdx: number) => {
            mod.quizzes[0]?.questions.forEach((q: any, qIdx: number) => {
                totalQuestions++;
                const key = `${modIdx}-${qIdx}`;
                if (examAnswers[key] === q.correct_option_index) {
                    correct++;
                }
            });
        });

        const percentage = totalQuestions > 0 ? (correct / totalQuestions) * 100 : 0;
        setExamScore(percentage);

        if (percentage >= 70) {
            setShowCertificate(true);
        }
    };


    if (!course) return <div className="flex items-center justify-center h-screen">Loading Course...</div>;

    const activeModule = course.modules[activeModuleIndex];

    return (
        <div className="flex h-screen bg-white overflow-hidden font-sans">

            {/* 1. Left Sidebar (Navigation) */}
            <div className="w-64 border-r bg-gray-50 flex flex-col shrink-0">
                <div className="p-4 border-b">
                    <button onClick={() => router.push("/dashboard")} className="flex items-center text-xs text-gray-500 hover:text-gray-900 mb-3">
                        <ArrowLeft className="mr-1 h-3 w-3" /> Dashboard
                    </button>
                    <h2 className="font-bold text-gray-800 text-sm line-clamp-2">{course.title}</h2>

                    {/* Progress Bar */}
                    <div className="mt-3">
                        <div className="flex justify-between text-[10px] text-gray-500 mb-1">
                            <span>Progress</span>
                            <span>{Math.round((completedModules.length / course.modules.length) * 100)}%</span>
                        </div>
                        <div className="h-1.5 w-full bg-gray-200 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-green-500 rounded-full transition-all duration-500"
                                style={{ width: `${(completedModules.length / course.modules.length) * 100}%` }}
                            ></div>
                        </div>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto p-3 space-y-1">
                    {course.modules.map((mod: any, idx: number) => {
                        const isCompleted = completedModules.includes(idx);
                        return (
                            <button
                                key={mod.id}
                                onClick={() => {
                                    setActiveModuleIndex(idx);
                                    setShowQuiz(false);
                                    setQuizResult(null);
                                    setQuizAnswers({});
                                    setIsExamMode(false);
                                    setShowCertificate(false);
                                }}
                                className={`w-full text-left p-2 rounded-md text-xs flex items-center transition ${idx === activeModuleIndex && !isExamMode
                                    ? "bg-blue-100 text-blue-700 font-medium"
                                    : "hover:bg-gray-100 text-gray-700"
                                    }`}
                            >
                                <div className={`mr-2 h-5 w-5 rounded-full flex items-center justify-center text-[10px] border shrink-0 ${isCompleted ? "bg-green-500 border-green-500 text-white" :
                                    idx === activeModuleIndex && !isExamMode ? "border-blue-500 bg-white" : "border-gray-300"
                                    }`}>
                                    {isCompleted ? <CheckCircle className="h-3 w-3" /> : (idx + 1)}
                                </div>
                                <span className="truncate flex-1">{mod.title}</span>
                            </button>
                        )
                    })}
                </div>
                {/* Final Exam Button */}
                <div className="p-4 border-t bg-gray-50">
                    <button
                        onClick={startExam}
                        className={`w-full py-2 text-xs font-bold rounded shadow-sm border transition ${isExamMode ? "bg-blue-600 text-white border-blue-600" : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"}`}
                    >
                        📝 Take Final Exam
                    </button>
                </div>
            </div>

            {/* 2. Main Content (Reader) */}
            <div className="flex-1 overflow-y-auto p-8 relative scroll-smooth bg-gray-50/30">
                <div className="max-w-3xl mx-auto pb-20">

                    {/* Certificate View */}
                    {showCertificate ? (
                        <div className="text-center animate-fade-in">
                            <div className="bg-white p-10 rounded-2xl shadow-xl border-4 border-double border-yellow-400 max-w-2xl mx-auto relative overflow-hidden">
                                {/* Decor */}
                                <div className="absolute top-0 right-0 p-4 opacity-10">
                                    <Award className="h-40 w-40 text-yellow-500" />
                                </div>

                                <div className="relative z-10">
                                    <h1 className="text-4xl font-serif text-gray-900 mb-2">Certificate of Completion</h1>
                                    <p className="text-gray-500 uppercase tracking-widest text-xs mb-8">This certifies that</p>

                                    <div className="text-3xl font-bold text-blue-900 border-b-2 border-gray-200 pb-2 mb-6 inline-block min-w-[300px]">
                                        Student Name
                                    </div>

                                    <p className="text-gray-600 mb-2">Has successfully mastered the course</p>
                                    <h2 className="text-2xl font-bold text-gray-800 mb-8">{course.title}</h2>

                                    <div className="flex justify-center items-center space-x-12 text-left">
                                        <div>
                                            <p className="text-xs text-gray-400 uppercase">Date</p>
                                            <p className="font-medium text-gray-700">{new Date().toLocaleDateString()}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-400 uppercase">Score</p>
                                            <p className="font-bold text-green-600">{Math.round(examScore || 0)}%</p>
                                        </div>
                                        <div className="mt-2">
                                            {/* Signature Mock */}
                                            <div className="font-dancing-script text-xl text-gray-600 italic">AI Tutor</div>
                                            <div className="h-px w-20 bg-gray-300"></div>
                                        </div>
                                    </div>

                                    <div className="mt-10 hide-print">
                                        <button onClick={() => window.print()} className="px-6 py-2 bg-blue-600 text-white rounded-full font-bold shadow hover:bg-blue-700">
                                            🖨️ Print Certificate
                                        </button>
                                        <button onClick={() => setShowCertificate(false)} className="ml-4 text-sm text-gray-500 hover:underline">
                                            Back to Course
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : isExamMode ? (
                        /* Final Exam View */
                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
                            <div className="border-b pb-6 mb-8 text-center">
                                <h1 className="text-2xl font-bold text-gray-900">Final Examination</h1>
                                <p className="text-gray-500 mt-2">Answer all questions to receive your certification.</p>
                            </div>

                            {examScore !== null && examScore < 70 && (
                                <div className="mb-8 p-4 bg-red-50 text-red-700 rounded-lg text-center">
                                    <p className="font-bold">Score: {Math.round(examScore)}% - Failed</p>
                                    <p className="text-sm">You need 70% to pass. Please review the material and try again.</p>
                                    <button onClick={() => { setExamScore(null); setExamAnswers({}); }} className="mt-2 text-red-800 underline text-sm">Retry Exam</button>
                                </div>
                            )}

                            <div className="space-y-10">
                                {course.modules.flatMap((mod: any, modIdx: number) =>
                                    mod.quizzes[0]?.questions.map((q: any, qIdx: number) => ({ ...q, modIdx, qIdx, modTitle: mod.title }))
                                ).map((q: any, idx: number) => (
                                    <div key={idx} className="space-y-3">
                                        <div className="flex items-start">
                                            <span className="text-gray-400 text-sm font-mono mr-2 pt-0.5">{idx + 1}.</span>
                                            <div>
                                                <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">{q.modTitle}</span>
                                                <p className="font-medium text-gray-900 mt-1">{q.question_text}</p>
                                            </div>
                                        </div>
                                        <div className="space-y-2 pl-8">
                                            {q.options.map((opt: string, optIdx: number) => (
                                                <label key={optIdx} className="flex items-center space-x-3 cursor-pointer group">
                                                    <input
                                                        type="radio"
                                                        name={`exam-${q.modIdx}-${q.qIdx}`}
                                                        className="h-4 w-4 text-blue-600"
                                                        onChange={() => setExamAnswers(prev => ({ ...prev, [`${q.modIdx}-${q.qIdx}`]: optIdx }))}
                                                        checked={examAnswers[`${q.modIdx}-${q.qIdx}`] === optIdx}
                                                    />
                                                    <span className="text-gray-700 text-sm group-hover:text-gray-900">{opt}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <hr className="my-8" />
                            <div className="flex justify-end">
                                <button
                                    onClick={submitExam}
                                    className="px-8 py-3 bg-green-600 text-white rounded-lg font-bold shadow-lg hover:bg-green-700 hover:scale-105 transition transform"
                                >
                                    Submit Final Exam
                                </button>
                            </div>
                        </div>
                    ) : (
                        /* Normal Course View (Existing) */
                        <>
                            <div className="flex justify-between items-start mb-6">
                                <h1 className="text-3xl font-bold text-gray-900">{activeModule?.title}</h1>
                                {!showTutorPanel && (
                                    <button
                                        onClick={() => setShowTutorPanel(true)}
                                        className="flex items-center px-3 py-1.5 bg-blue-50 text-blue-600 rounded-full text-xs font-semibold hover:bg-blue-100 transition"
                                    >
                                        <MessageSquare className="h-3 w-3 mr-1" /> Open Tutor
                                    </button>
                                )}
                            </div>

                            {!showQuiz ? (
                                <>
                                    <div className="prose max-w-none text-gray-700 leading-relaxed whitespace-pre-wrap">
                                        {activeModule?.content_text}
                                    </div>

                                    <hr className="my-10 border-gray-100" />

                                    <div className="flex justify-between items-center bg-gray-50 p-6 rounded-xl border border-gray-100">
                                        <div>
                                            <h3 className="font-bold text-gray-900">Concept Check</h3>
                                            <p className="text-sm text-gray-500">Verify your understanding.</p>
                                        </div>
                                        <button
                                            onClick={() => setShowQuiz(true)}
                                            className="px-5 py-2.5 bg-white border border-gray-200 text-gray-900 rounded-lg hover:bg-gray-50 font-medium shadow-sm flex items-center text-sm"
                                        >
                                            <HelpCircle className="mr-2 h-4 w-4 text-blue-600" /> Take Quiz
                                        </button>
                                    </div>
                                </>
                            ) : (
                                <div className="bg-white rounded-xl border p-8 shadow-sm">
                                    <div className="flex justify-between items-center mb-6">
                                        <h2 className="text-xl font-bold">Quiz: {activeModule?.title}</h2>
                                        <button onClick={() => setShowQuiz(false)} className="text-sm text-gray-500 hover:text-gray-900">
                                            Cancel
                                        </button>
                                    </div>

                                    {quizResult !== null ? (
                                        <div className="text-center py-8">
                                            <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-green-100 mb-4">
                                                <CheckCircle className="h-8 w-8 text-green-600" />
                                            </div>
                                            <h3 className="text-2xl font-bold text-gray-900">Scored {quizResult} / {activeModule?.quizzes[0]?.questions.length}</h3>
                                            <div className="mt-6 flex justify-center space-x-3">
                                                <button
                                                    onClick={() => { setShowQuiz(false); setQuizResult(null); setQuizAnswers({}); }}
                                                    className="px-4 py-2 border rounded-md hover:bg-gray-50 text-sm"
                                                >
                                                    Review
                                                </button>
                                                {course.modules && activeModuleIndex < course.modules.length - 1 && (
                                                    <button
                                                        onClick={() => { setActiveModuleIndex(i => i + 1); setShowQuiz(false); setQuizResult(null); setQuizAnswers({}); }}
                                                        className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
                                                    >
                                                        Next Module
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="space-y-8">
                                            {activeModule?.quizzes[0]?.questions.map((q: any, qIdx: number) => (
                                                <div key={qIdx} className="space-y-3">
                                                    <p className="font-medium text-gray-900">{qIdx + 1}. {q.question_text}</p>
                                                    <div className="space-y-2 pl-4">
                                                        {q.options.map((opt: string, optIdx: number) => (
                                                            <label key={optIdx} className="flex items-center space-x-3 cursor-pointer group">
                                                                <input
                                                                    type="radio"
                                                                    name={`q-${qIdx}`}
                                                                    className="h-4 w-4 text-blue-600"
                                                                    onChange={() => setQuizAnswers(prev => ({ ...prev, [qIdx]: optIdx }))}
                                                                    checked={quizAnswers[qIdx] === optIdx}
                                                                />
                                                                <span className="text-gray-700 text-sm group-hover:text-gray-900">{opt}</span>
                                                            </label>
                                                        ))}
                                                    </div>
                                                </div>
                                            ))}
                                            <button
                                                onClick={handleQuizSubmit}
                                                disabled={Object.keys(quizAnswers).length < (activeModule?.quizzes[0]?.questions.length || 0)}
                                                className="w-full py-3 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 disabled:opacity-50 text-sm"
                                            >
                                                Submit
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>

            {/* 3. Right Sidebar (AI Tutor) */}
            {showTutorPanel && (
                <div className="w-96 border-l bg-white flex flex-col shadow-xl shrink-0 z-20">
                    {/* Header */}
                    <div className="p-4 border-b flex justify-between items-center bg-gray-50">
                        <div className="flex items-center space-x-2">
                            <div className="p-1.5 bg-blue-100 rounded-lg">
                                <Mic className="h-4 w-4 text-blue-600" />
                            </div>
                            <div>
                                <h3 className="font-bold text-gray-900 text-sm">AI Tutor</h3>
                                <div className="flex items-center">
                                    <div className={`h-1.5 w-1.5 rounded-full mr-1.5 ${isConnected ? "bg-green-500 animate-pulse" : "bg-gray-400"}`}></div>
                                    <span className="text-[10px] text-gray-500 font-medium">
                                        {isConnected ? "Live Session" : "Offline"}
                                    </span>
                                </div>
                            </div>
                        </div>
                        <button onClick={() => setShowTutorPanel(false)} className="text-gray-400 hover:text-gray-600">
                            <X className="h-4 w-4" />
                        </button>
                    </div>

                    {/* Chat Area */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50/50">
                        {messages.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-full text-center p-4">
                                <div className="h-16 w-16 bg-blue-50 rounded-full flex items-center justify-center mb-3">
                                    <span className="text-2xl">🎓</span>
                                </div>
                                <h4 className="font-semibold text-gray-900 text-sm">Learning Companion</h4>
                                <p className="text-xs text-gray-500 mt-1 max-w-[200px]">
                                    I can explain concepts, quiz you, or help you debug code.
                                </p>
                                <button
                                    onClick={startCall}
                                    className="mt-6 px-6 py-2 bg-blue-600 text-white text-xs font-bold rounded-full shadow-lg hover:bg-blue-700 hover:scale-105 transition"
                                >
                                    Start Voice Session
                                </button>
                            </div>
                        ) : (
                            <>
                                {messages.map((msg, idx) => (
                                    <div key={idx} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                                        <div className={`max-w-[90%] rounded-xl p-3 text-xs shadow-sm ${msg.role === "user"
                                            ? "bg-blue-600 text-white rounded-br-none"
                                            : msg.role === "system"
                                                ? "bg-gray-200 text-gray-600 text-center w-full shadow-none"
                                                : "bg-white border text-gray-800 rounded-bl-none"
                                            }`}>
                                            {msg.content}
                                        </div>
                                    </div>
                                ))}
                                <div ref={messagesEndRef} />
                            </>
                        )}
                    </div>

                    {/* Controls Footer */}
                    <div className="p-3 border-t bg-white space-y-3">
                        {/* Voice Toggle (Floating-ish inside panel) */}
                        <div className="flex justify-center">
                            {isConnected ? (
                                <button
                                    onClick={stopCall}
                                    className="flex items-center space-x-2 px-4 py-2 bg-red-50 text-red-600 rounded-full text-xs font-bold border border-red-100 hover:bg-red-100 transition w-full justify-center"
                                >
                                    <MicOff className="h-3 w-3" />
                                    <span>End Session</span>
                                </button>
                            ) : (
                                messages.length > 0 && (
                                    <button
                                        onClick={startCall}
                                        className="flex items-center space-x-2 px-4 py-2 bg-blue-50 text-blue-600 rounded-full text-xs font-bold border border-blue-100 hover:bg-blue-100 transition w-full justify-center"
                                    >
                                        <Mic className="h-3 w-3" />
                                        <span>Resume Voice</span>
                                    </button>
                                )
                            )}
                        </div>

                        {/* Text Input */}
                        <div className="flex items-center bg-gray-100 rounded-full px-3 py-1.5">
                            <input
                                type="text"
                                placeholder="Type a message..."
                                className="flex-1 bg-transparent text-xs focus:outline-none"
                                value={inputText}
                                onChange={(e) => setInputText(e.target.value)}
                                onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                            />
                            <button
                                onClick={handleSendMessage}
                                disabled={!inputText.trim()}
                                className="ml-2 p-1.5 bg-white rounded-full text-blue-600 shadow-sm hover:text-blue-700 disabled:opacity-50"
                            >
                                <Send className="h-3 w-3" />
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
