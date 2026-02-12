"use client";

import { useEffect, useState, useRef } from "react";
import axios from "axios";
import Vapi from "@vapi-ai/web";
import { useRouter, useParams } from "next/navigation";
import {
    ArrowLeft, BookOpen, CheckCircle, HelpCircle,
    Mic, MicOff, MessageSquare, Send, X, Award,
    Sparkles, Volume2, StopCircle
} from "lucide-react";
import dynamic from "next/dynamic";

const ThemeToggle = dynamic(() => import("../../components/ThemeToggle").then(mod => ({ default: mod.ThemeToggle })), {
    ssr: false,
});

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

    // -- Voice/Tutor State --
    const [tutorContext, setTutorContext] = useState<any>(null);
    const [isConnected, setIsConnected] = useState(false);
    const [isTalking, setIsTalking] = useState(false);
    const [showTutorPanel, setShowTutorPanel] = useState(true);
    const [messages, setMessages] = useState<any[]>([]);
    const [inputText, setInputText] = useState("");
    const messagesEndRef = useRef<HTMLDivElement>(null);

    // Load progress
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
                    if (typeof res.data.active_module_index === 'number') {
                        setActiveModuleIndex(res.data.active_module_index);
                    }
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

    // Persist progress
    useEffect(() => {
        if (!id || !course) return;

        const timeoutId = setTimeout(() => {
            const token = localStorage.getItem("token");
            if (!token) return;

            axios.post(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8090"}/courses/${id}/progress`, {
                active_module_index: activeModuleIndex,
                transcript: messages.map(m => ({ role: m.role, content: m.content }))
            }, {
                headers: { Authorization: `Bearer ${token}` }
            }).catch(e => console.error("Save progress failed", e));
        }, 2000);

        return () => clearTimeout(timeoutId);
    }, [activeModuleIndex, messages, id, course]);

    // Course ref
    const courseRef = useRef(course);
    useEffect(() => {
        courseRef.current = course;
    }, [course]);

    // Fetch Course & Tutor Context
    useEffect(() => {
        if (!id) return;
        const fetchData = async () => {
            const token = localStorage.getItem("token");
            if (!token) {
                router.push("/login");
                return;
            }
            try {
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

    // Vapi Event Listeners
    useEffect(() => {
        const onCallStart = () => setIsConnected(true);
        const onCallEnd = () => setIsConnected(false);
        const onSpeechStart = () => setIsTalking(true);
        const onSpeechEnd = () => setIsTalking(false);

        const onMessage = (message: any) => {
            if (message.type === "transcript" && message.transcriptType === "final") {
                setMessages(prev => [...prev, { role: "assistant", content: message.transcript }]);
            }
            if (message.type === "function-call") {
                if (message.functionCall?.name === "setActiveModule") {
                    const idx = message.functionCall.parameters.moduleIndex;
                    const currentCourse = courseRef.current;
                    if (typeof idx === "number" && currentCourse) {
                        if (idx >= 0 && idx < currentCourse.modules.length) {
                            setActiveModuleIndex(idx);
                            setShowQuiz(false);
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
    }, []);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    // Handlers
    const startCall = async () => {
        if (!tutorContext || !course) return;
        setMessages(prev => [...prev, { role: "system", content: "AI Tutor connecting..." }]);

        const activeMod = course.modules[activeModuleIndex];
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
                    messages: [
                        {
                            role: "system",
                            content: tutorContext.system_prompt + contextOverride
                        }
                    ],
                    tools: tutorContext.tools
                },
                voice: {
                    provider: "11labs",
                    voiceId: "burt",
                },
            });
            setShowTutorPanel(true);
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
    };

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

        if (score >= questions.length / 2) {
            setCompletedModules(prev => {
                const newProgress = prev.includes(activeModuleIndex) ? prev : [...prev, activeModuleIndex];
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

    const startExam = () => {
        setIsExamMode(true);
        setShowQuiz(false);
        setExamScore(null);
        setExamAnswers({});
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

    if (!course) return (
        <div className="flex items-center justify-center h-screen bg-background">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent"></div>
        </div>
    );

    const activeModule = course.modules[activeModuleIndex];

    return (
        <div className="flex h-screen bg-background overflow-hidden">
            {/* Theme Toggle */}
            <div className="fixed top-4 right-4 z-50">
                <ThemeToggle />
            </div>

            {/* 1. Left Sidebar (Navigation) */}
            <div className="w-72 border-r border-border bg-card flex flex-col shrink-0 transition-colors duration-300">
                <div className="p-6 border-b border-border">
                    <button onClick={() => router.push("/dashboard")} className="flex items-center text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Dashboard
                    </button>
                    <h2 className="font-bold text-foreground text-lg line-clamp-2">{course.title}</h2>

                    {/* Progress Bar */}
                    <div className="mt-6">
                        <div className="flex justify-between text-xs text-muted-foreground mb-2">
                            <span>Course Progress</span>
                            <span>{Math.round((completedModules.length / course.modules.length) * 100)}%</span>
                        </div>
                        <div className="h-2 w-full bg-accent rounded-full overflow-hidden">
                            <div
                                className="h-full bg-gradient-to-r from-primary to-gold rounded-full transition-all duration-500 shadow-[0_0_10px_rgba(249,115,22,0.5)]"
                                style={{ width: `${(completedModules.length / course.modules.length) * 100}%` }}
                            ></div>
                        </div>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-2">
                    {course.modules.map((mod: any, idx: number) => {
                        const isCompleted = completedModules.includes(idx);
                        const isActive = idx === activeModuleIndex && !isExamMode;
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
                                className={`w-full text-left p-3 rounded-xl text-sm flex items-center transition-all duration-200 ${isActive
                                        ? "bg-primary/10 text-primary font-medium border border-primary/20"
                                        : "hover:bg-accent text-muted-foreground hover:text-foreground"
                                    }`}
                            >
                                <div className={`mr-3 h-6 w-6 rounded-full flex items-center justify-center text-[10px] border shrink-0 transition-colors ${isCompleted
                                        ? "bg-green-500 border-green-500 text-white shadow-sm"
                                        : isActive
                                            ? "border-primary text-primary"
                                            : "border-muted-foreground/30 text-muted-foreground"
                                    }`}>
                                    {isCompleted ? <CheckCircle className="h-3.5 w-3.5" /> : (idx + 1)}
                                </div>
                                <span className="truncate flex-1">{mod.title}</span>
                            </button>
                        )
                    })}
                </div>
                {/* Final Exam Button */}
                <div className="p-6 border-t border-border bg-card/50">
                    <button
                        onClick={startExam}
                        className={`w-full py-3 text-sm font-bold rounded-xl shadow-lg transition-all duration-300 flex items-center justify-center gap-2 ${isExamMode
                                ? "bg-gradient-to-r from-primary to-gold text-white shadow-primary/25"
                                : "bg-card border-2 border-primary/20 text-primary hover:border-primary/50 hover:bg-primary/5"
                            }`}
                    >
                        <Award className="h-4 w-4" />
                        Take Final Exam
                    </button>
                </div>
            </div>

            {/* 2. Main Content (Reader) */}
            <div className="flex-1 overflow-y-auto p-8 relative scroll-smooth bg-background/50">
                <div className="max-w-4xl mx-auto pb-20">

                    {/* Certificate View */}
                    {showCertificate ? (
                        <div className="text-center animate-in fade-in zoom-in duration-500">
                            <div className="bg-card p-12 rounded-3xl shadow-2xl border-4 border-double border-gold/50 max-w-3xl mx-auto relative overflow-hidden backdrop-blur-sm">
                                {/* Decor */}
                                <div className="absolute top-0 right-0 p-8 opacity-5">
                                    <Award className="h-64 w-64 text-gold" />
                                </div>
                                <div className="absolute -left-12 -bottom-12 w-64 h-64 bg-primary/10 rounded-full blur-3xl"></div>

                                <div className="relative z-10">
                                    <h1 className="text-5xl font-serif text-foreground mb-4">Certificate of Completion</h1>
                                    <p className="text-muted-foreground uppercase tracking-[0.2em] text-sm mb-12">This certifies that</p>

                                    <div className="text-4xl font-bold bg-gradient-to-r from-primary to-gold bg-clip-text text-transparent border-b-2 border-border pb-4 mb-8 inline-block min-w-[320px]">
                                        Student Name
                                    </div>

                                    <p className="text-foreground mb-3 text-lg">Has successfully mastered the course</p>
                                    <h2 className="text-3xl font-bold text-foreground mb-12">{course.title}</h2>

                                    <div className="grid grid-cols-3 gap-8 text-left max-w-xl mx-auto">
                                        <div>
                                            <p className="text-xs text-muted-foreground uppercase mb-1">Date</p>
                                            <p className="font-medium text-foreground">{new Date().toLocaleDateString()}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-muted-foreground uppercase mb-1">Score</p>
                                            <p className="font-bold text-green-500 text-xl">{Math.round(examScore || 0)}%</p>
                                        </div>
                                        <div className="mt-2">
                                            {/* Signature Mock */}
                                            <div className="font-serif text-2xl text-muted-foreground italic">AI Tutor</div>
                                            <div className="h-px w-24 bg-border mt-1"></div>
                                        </div>
                                    </div>

                                    <div className="mt-12 flex justify-center gap-4">
                                        <button onClick={() => window.print()} className="px-8 py-3 bg-gradient-to-r from-primary to-primary-dark text-white rounded-full font-bold shadow-lg shadow-primary/25 hover:scale-105 transition-transform flex items-center gap-2">
                                            <span>🖨️</span> Print Certificate
                                        </button>
                                        <button onClick={() => setShowCertificate(false)} className="px-8 py-3 bg-accent text-foreground rounded-full font-bold hover:bg-accent/80 transition-colors">
                                            Back to Course
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : isExamMode ? (
                        /* Final Exam View */
                        <div className="bg-card rounded-2xl shadow-xl border border-border p-10">
                            <div className="border-b border-border pb-8 mb-10 text-center">
                                <h1 className="text-3xl font-bold text-foreground mb-3">Final Examination</h1>
                                <p className="text-muted-foreground">Answer all questions to receive your certification.</p>
                            </div>

                            {examScore !== null && examScore < 70 && (
                                <div className="mb-10 p-6 bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 rounded-xl text-center">
                                    <p className="font-bold text-lg mb-1">Score: {Math.round(examScore)}% - Failed</p>
                                    <p className="text-sm opacity-90">You need 70% to pass. Please review the material and try again.</p>
                                    <button onClick={() => { setExamScore(null); setExamAnswers({}); }} className="mt-4 px-6 py-2 bg-red-600 text-white rounded-lg text-sm font-semibold hover:bg-red-700 transition-colors">Retry Exam</button>
                                </div>
                            )}

                            <div className="space-y-12">
                                {course.modules.flatMap((mod: any, modIdx: number) =>
                                    mod.quizzes[0]?.questions.map((q: any, qIdx: number) => ({ ...q, modIdx, qIdx, modTitle: mod.title }))
                                ).map((q: any, idx: number) => (
                                    <div key={idx} className="space-y-4">
                                        <div className="flex items-start gap-4">
                                            <span className="flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-full bg-accent text-muted-foreground text-sm font-mono font-bold">{idx + 1}</span>
                                            <div className="flex-1">
                                                <span className="inline-block text-[10px] font-bold text-primary bg-primary/10 px-2 py-1 rounded-md mb-2 uppercase tracking-wide">{q.modTitle}</span>
                                                <p className="font-semibold text-foreground text-lg">{q.question_text}</p>
                                            </div>
                                        </div>
                                        <div className="space-y-3 pl-12">
                                            {q.options.map((opt: string, optIdx: number) => (
                                                <label key={optIdx} className="flex items-center space-x-4 cursor-pointer group p-3 rounded-lg hover:bg-accent transition-colors">
                                                    <div className="relative flex items-center justify-center">
                                                        <input
                                                            type="radio"
                                                            name={`exam-${q.modIdx}-${q.qIdx}`}
                                                            className="peer sr-only"
                                                            onChange={() => setExamAnswers(prev => ({ ...prev, [`${q.modIdx}-${q.qIdx}`]: optIdx }))}
                                                            checked={examAnswers[`${q.modIdx}-${q.qIdx}`] === optIdx}
                                                        />
                                                        <div className="h-5 w-5 rounded-full border-2 border-muted-foreground peer-checked:border-primary peer-checked:bg-primary transition-all"></div>
                                                        <div className="absolute h-2 w-2 rounded-full bg-white scale-0 peer-checked:scale-100 transition-transform"></div>
                                                    </div>
                                                    <span className="text-muted-foreground group-hover:text-foreground transition-colors">{opt}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-12 flex justify-end border-t border-border pt-8">
                                <button
                                    onClick={submitExam}
                                    className="px-10 py-4 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-xl font-bold shadow-lg shadow-green-600/20 hover:scale-105 hover:shadow-green-600/30 transition-all"
                                >
                                    Submit Final Exam
                                </button>
                            </div>
                        </div>
                    ) : (
                        /* Normal Course View (Existing) */
                        <>
                            <div className="flex justify-between items-start mb-8">
                                <div className="space-y-1">
                                    <h1 className="text-4xl font-bold bg-gradient-to-r from-foreground to-muted-foreground bg-clip-text text-transparent">{activeModule?.title}</h1>
                                    <p className="text-muted-foreground">Module {activeModuleIndex + 1} of {course.modules.length}</p>
                                </div>
                                {!showTutorPanel && (
                                    <button
                                        onClick={() => setShowTutorPanel(true)}
                                        className="flex items-center gap-2 px-5 py-2.5 bg-primary/10 text-primary rounded-full text-sm font-bold hover:bg-primary/20 transition-all shadow-sm hover:shadow-primary/10"
                                    >
                                        <MessageSquare className="h-4 w-4" />
                                        <span>Open Tutor</span>
                                    </button>
                                )}
                            </div>

                            {!showQuiz ? (
                                <>
                                    <div className="prose dark:prose-invert max-w-none text-foreground leading-relaxed whitespace-pre-wrap text-lg">
                                        {activeModule?.content_text}
                                    </div>

                                    <div className="my-12 h-px bg-gradient-to-r from-transparent via-border to-transparent" />

                                    <div className="flex justify-between items-center bg-card p-8 rounded-2xl border border-border shadow-sm">
                                        <div>
                                            <h3 className="text-xl font-bold text-foreground mb-1">Ready to test your knowledge?</h3>
                                            <p className="text-muted-foreground">Take a quick quiz to reinforce what you've learned.</p>
                                        </div>
                                        <button
                                            onClick={() => setShowQuiz(true)}
                                            className="px-6 py-3 bg-foreground text-background rounded-xl font-bold hover:opacity-90 transition-opacity flex items-center gap-2 shadow-lg"
                                        >
                                            <HelpCircle className="h-5 w-5" /> Take Quiz
                                        </button>
                                    </div>
                                </>
                            ) : (
                                <div className="bg-card rounded-2xl border border-border p-8 shadow-xl">
                                    <div className="flex justify-between items-center mb-8 border-b border-border pb-6">
                                        <div className="flex items-center gap-3">
                                            <div className="p-2 bg-primary/10 rounded-lg">
                                                <HelpCircle className="h-6 w-6 text-primary" />
                                            </div>
                                            <h2 className="text-2xl font-bold text-foreground">Quiz: {activeModule?.title}</h2>
                                        </div>
                                        <button onClick={() => setShowQuiz(false)} className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors px-4 py-2 hover:bg-accent rounded-lg">
                                            Cancel
                                        </button>
                                    </div>

                                    {quizResult !== null ? (
                                        <div className="text-center py-12">
                                            <div className="inline-flex h-24 w-24 items-center justify-center rounded-full bg-green-500/10 mb-6">
                                                <CheckCircle className="h-12 w-12 text-green-500" />
                                            </div>
                                            <h3 className="text-3xl font-bold text-foreground mb-2">Quiz Completed!</h3>
                                            <p className="text-xl text-muted-foreground mb-8">You scored <span className="text-foreground font-bold">{quizResult}</span> out of <span className="text-foreground font-bold">{activeModule?.quizzes[0]?.questions.length}</span></p>

                                            <div className="flex justify-center gap-4">
                                                <button
                                                    onClick={() => { setShowQuiz(false); setQuizResult(null); setQuizAnswers({}); }}
                                                    className="px-6 py-3 border border-border rounded-xl hover:bg-accent text-foreground font-medium transition-colors"
                                                >
                                                    Review Answers
                                                </button>
                                                {course.modules && activeModuleIndex < course.modules.length - 1 && (
                                                    <button
                                                        onClick={() => { setActiveModuleIndex(i => i + 1); setShowQuiz(false); setQuizResult(null); setQuizAnswers({}); }}
                                                        className="px-6 py-3 bg-primary text-white rounded-xl font-bold hover:bg-primary-dark shadow-lg shadow-primary/25 transition-all"
                                                    >
                                                        Next Module
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="space-y-10">
                                            {activeModule?.quizzes[0]?.questions.map((q: any, qIdx: number) => (
                                                <div key={qIdx} className="space-y-4">
                                                    <p className="font-semibold text-lg text-foreground flex gap-3">
                                                        <span className="text-muted-foreground font-mono">{qIdx + 1}.</span>
                                                        {q.question_text}
                                                    </p>
                                                    <div className="space-y-3 pl-8">
                                                        {q.options.map((opt: string, optIdx: number) => (
                                                            <label key={optIdx} className="flex items-center space-x-4 cursor-pointer group p-3 rounded-lg hover:bg-accent transition-colors border border-transparent hover:border-border">
                                                                <div className="relative flex items-center justify-center">
                                                                    <input
                                                                        type="radio"
                                                                        name={`q-${qIdx}`}
                                                                        className="peer sr-only"
                                                                        onChange={() => setQuizAnswers(prev => ({ ...prev, [qIdx]: optIdx }))}
                                                                        checked={quizAnswers[qIdx] === optIdx}
                                                                    />
                                                                    <div className="h-5 w-5 rounded-full border-2 border-muted-foreground peer-checked:border-primary peer-checked:bg-primary transition-all"></div>
                                                                    <div className="absolute h-2 w-2 rounded-full bg-white scale-0 peer-checked:scale-100 transition-transform"></div>
                                                                </div>
                                                                <span className="text-muted-foreground group-hover:text-foreground transition-colors">{opt}</span>
                                                            </label>
                                                        ))}
                                                    </div>
                                                </div>
                                            ))}
                                            <div className="pt-6 border-t border-border">
                                                <button
                                                    onClick={handleQuizSubmit}
                                                    disabled={Object.keys(quizAnswers).length < (activeModule?.quizzes[0]?.questions.length || 0)}
                                                    className="w-full py-4 bg-gradient-to-r from-primary to-primary-dark text-white rounded-xl font-bold shadow-lg shadow-primary/25 hover:shadow-primary/40 disabled:opacity-50 disabled:shadow-none hover:scale-[1.01] transition-all"
                                                >
                                                    Submit Quiz
                                                </button>
                                            </div>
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
                <div className="w-[400px] border-l border-border bg-card flex flex-col shadow-2xl shrink-0 z-20">
                    {/* Header */}
                    <div className="p-5 border-b border-border flex justify-between items-center bg-card">
                        <div className="flex items-center space-x-3">
                            <div className={`p-2 rounded-lg ${isConnected ? "bg-green-500/10" : "bg-primary/10"}`}>
                                {isConnected ? <Volume2 className="h-5 w-5 text-green-500 animate-pulse" /> : <Sparkles className="h-5 w-5 text-primary" />}
                            </div>
                            <div>
                                <h3 className="font-bold text-foreground text-sm">AI Personal Tutor</h3>
                                <div className="flex items-center mt-0.5">
                                    <div className={`h-1.5 w-1.5 rounded-full mr-2 ${isConnected ? "bg-green-500 shadow-[0_0_8px_#22c55e]" : "bg-muted-foreground"}`}></div>
                                    <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wide">
                                        {isConnected ? "Live Session" : "Ready to help"}
                                    </span>
                                </div>
                            </div>
                        </div>
                        <button onClick={() => setShowTutorPanel(false)} className="p-2 text-muted-foreground hover:text-foreground hover:bg-accent rounded-lg transition-colors">
                            <X className="h-4 w-4" />
                        </button>
                    </div>

                    {/* Chat Area */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-background">
                        {messages.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-full text-center p-6">
                                <div className="h-24 w-24 bg-gradient-to-br from-primary/20 to-gold/20 rounded-full flex items-center justify-center mb-6 animate-pulse">
                                    <Sparkles className="h-10 w-10 text-primary" />
                                </div>
                                <h4 className="font-bold text-foreground text-lg mb-2">Your AI Learning Companion</h4>
                                <p className="text-sm text-muted-foreground mb-8 max-w-[240px] leading-relaxed">
                                    I can explain complex topics, answer your questions, and even quiz you on the material.
                                </p>
                                <button
                                    onClick={startCall}
                                    className="px-8 py-3 bg-gradient-to-r from-primary to-primary-dark text-white text-sm font-bold rounded-full shadow-lg shadow-primary/30 hover:shadow-primary/50 hover:scale-105 transition-all flex items-center gap-2"
                                >
                                    <Mic className="h-4 w-4" /> Start Conversation
                                </button>
                            </div>
                        ) : (
                            <>
                                {messages.map((msg, idx) => (
                                    <div key={idx} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                                        <div className={`max-w-[85%] rounded-2xl p-4 text-sm shadow-sm ${msg.role === "user"
                                            ? "bg-primary text-white rounded-br-none"
                                            : msg.role === "system"
                                                ? "bg-accent/50 text-muted-foreground text-xs text-center w-full shadow-none"
                                                : "bg-card border border-border text-foreground rounded-bl-none"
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
                    <div className="p-4 border-t border-border bg-card space-y-4">
                        {/* Voice Toggle */}
                        <div className="flex justify-center">
                            {isConnected ? (
                                <button
                                    onClick={stopCall}
                                    className="flex items-center space-x-2 px-6 py-2.5 bg-red-500/10 text-red-600 dark:text-red-400 rounded-full text-xs font-bold border border-red-500/20 hover:bg-red-500/20 transition-all w-full justify-center"
                                >
                                    <StopCircle className="h-4 w-4" />
                                    <span>End Voice Session</span>
                                </button>
                            ) : (
                                messages.length > 0 && (
                                    <button
                                        onClick={startCall}
                                        className="flex items-center space-x-2 px-6 py-2.5 bg-primary/10 text-primary rounded-full text-xs font-bold border border-primary/20 hover:bg-primary/20 transition-all w-full justify-center"
                                    >
                                        <Mic className="h-4 w-4" />
                                        <span>Resume Voice Session</span>
                                    </button>
                                )
                            )}
                        </div>

                        {/* Text Input */}
                        <div className="flex items-center bg-accent rounded-xl px-4 py-2 border border-transparent focus-within:border-primary/50 transition-all">
                            <input
                                type="text"
                                placeholder="Type a message..."
                                className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
                                value={inputText}
                                onChange={(e) => setInputText(e.target.value)}
                                onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                            />
                            <button
                                onClick={handleSendMessage}
                                disabled={!inputText.trim()}
                                className="ml-2 p-2 bg-background rounded-lg text-primary shadow-sm hover:text-primary-dark disabled:opacity-50 disabled:shadow-none transition-all"
                            >
                                <Send className="h-4 w-4" />
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
