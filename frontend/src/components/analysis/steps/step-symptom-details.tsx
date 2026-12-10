import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Thermometer, Clock, AlertTriangle, ArrowRight } from "lucide-react";

export function StepSymptomDetails({ onNext }: { onNext: () => void }) {
  const [duration, setDuration] = useState("");
  const [severity, setSeverity] = useState("");

  return (
    <div className="p-4 sm:p-6 md:p-8 h-full flex flex-col">
      <div className="mb-5 sm:mb-6">
        <h2 className="text-xl sm:text-2xl font-bold mb-2">Symptom Details</h2>
        <p className="text-sm sm:text-base text-muted-foreground">
          Let's get a bit more detail about your primary symptoms to improve accuracy.
        </p>
      </div>

      <div className="flex-1 overflow-y-auto pr-2 -mr-2 space-y-8">
        {/* Mocking for 'Fever' as an example */}
        <div className="bg-muted/30 p-5 rounded-2xl border border-border/50 space-y-6">
          <div className="flex items-center gap-2 border-b border-border/50 pb-4">
            <div className="w-8 h-8 rounded-full bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 flex items-center justify-center">
              <Thermometer className="w-4 h-4" />
            </div>
            <h3 className="font-semibold text-lg">Fever</h3>
          </div>

          <div className="space-y-3">
            <label className="text-sm font-medium flex items-center gap-2">
              <Clock className="w-4 h-4 text-muted-foreground" /> Duration
            </label>
            <div className="flex flex-wrap gap-2.5">
              {['Today', '2 Days', '1 Week', 'More than a week'].map(opt => (
                <button
                  key={opt}
                  onClick={() => setDuration(opt)}
                  className={`px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all duration-200 cursor-pointer hover:scale-105 active:scale-95 ${
                    duration === opt 
                      ? 'border-primary bg-primary/15 text-primary ring-1 ring-primary/40 shadow-sm shadow-primary/20 font-bold scale-[1.02]' 
                      : 'border-border/60 hover:bg-card hover:border-primary/40 bg-background text-foreground'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <label className="text-sm font-medium flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-muted-foreground" /> Severity
            </label>
            <div className="flex flex-wrap gap-2.5">
              {['Mild', 'Moderate', 'Severe'].map(opt => (
                <button
                  key={opt}
                  onClick={() => setSeverity(opt)}
                  className={`px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all duration-200 cursor-pointer hover:scale-105 active:scale-95 ${
                    severity === opt 
                      ? 'border-primary bg-primary/15 text-primary ring-1 ring-primary/40 shadow-sm shadow-primary/20 font-bold scale-[1.02]' 
                      : 'border-border/60 hover:bg-card hover:border-primary/40 bg-background text-foreground'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <label className="text-sm font-medium flex items-center gap-2">
              <Thermometer className="w-4 h-4 text-muted-foreground" /> Current Temperature (Optional)
            </label>
            <div className="flex items-center gap-2">
              <input 
                type="number" 
                placeholder="e.g. 38.5" 
                className="w-32 p-2.5 rounded-xl border border-input bg-background text-base md:text-sm"
              />
              <span className="text-muted-foreground">°C</span>
            </div>
          </div>
        </div>
      </div>

      <div className="pt-6 mt-auto flex justify-end border-t border-border/40">
        <Button 
          size="lg" 
          onClick={onNext} 
          disabled={!duration || !severity}
          className="w-full sm:w-auto rounded-xl font-bold bg-gradient-to-r from-blue-600 to-primary hover:from-blue-500 hover:to-primary text-white shadow-md shadow-primary/20 hover:shadow-primary/40 transition-all hover:scale-105 active:scale-95 px-7 gap-2"
        >
          <span>Next Step</span>
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover/button:translate-x-1" />
        </Button>
      </div>
    </div>
  );
}
