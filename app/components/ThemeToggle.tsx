"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "./ThemeProvider";

export function ThemeToggle() {
    const { theme, toggleTheme } = useTheme();

    return (
        <button
            onClick={toggleTheme}
            className="relative group flex items-center justify-center w-12 h-12 rounded-full 
                 bg-gradient-to-br from-primary to-gold hover:from-gold hover:to-primary
                 transition-all duration-300 shadow-lg hover:shadow-xl hover:scale-110
                 glow-orange hover:glow-gold"
            aria-label="Toggle theme"
        >
            <div className="absolute inset-0 rounded-full bg-gradient-to-br from-primary/20 to-gold/20 
                      blur-xl group-hover:blur-2xl transition-all duration-300" />

            <div className="relative">
                {theme === "light" ? (
                    <Moon className="w-5 h-5 text-white transition-transform duration-300 group-hover:rotate-12" />
                ) : (
                    <Sun className="w-5 h-5 text-white transition-transform duration-300 group-hover:rotate-45" />
                )}
            </div>

            {/* Ripple effect on hover */}
            <div className="absolute inset-0 rounded-full opacity-0 group-hover:opacity-100 
                      bg-white/10 transition-opacity duration-300 animate-ping" />
        </button>
    );
}
