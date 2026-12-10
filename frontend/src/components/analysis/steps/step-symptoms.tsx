import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Search, Check } from "lucide-react";

const COMMON_SYMPTOMS = [
  "Fever", "Cough", "Headache", "Chest Pain", "Vomiting", 
  "Dizziness", "Stomach Pain", "Back Pain", "Skin Rash",
  "Fatigue", "Shortness of Breath", "Sore Throat", "Nausea",
  "Muscle Ache", "Joint Pain"
];

export function StepSymptoms({ onNext }: { onNext: () => void }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState("");

  const toggleSymptom = (symptom: string) => {
    setSelected(prev => 
      prev.includes(symptom) 
        ? prev.filter(s => s !== symptom)
        : [...prev, symptom]
    );
  };

  const filtered = COMMON_SYMPTOMS.filter(s => s.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="p-4 sm:p-6 md:p-8 h-full flex flex-col">
      <div className="mb-5 sm:mb-6">
        <h2 className="text-xl sm:text-2xl font-bold mb-2">Select Symptoms</h2>
        <p className="text-sm sm:text-base text-muted-foreground">
          What brings you here today? Select all symptoms you are currently experiencing.
        </p>
      </div>

      <div className="relative mb-5 sm:mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <input 
          type="text" 
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search symptoms (e.g. Fever, Headache)..." 
          className="w-full p-3 pl-9 rounded-xl border border-input bg-muted/30 focus:bg-background transition-colors text-base md:text-sm"
        />
      </div>

      <div className="flex-1 overflow-y-auto pr-2 -mr-2 custom-scrollbar">
        <div className="flex flex-wrap gap-2.5">
          {filtered.map(symptom => {
            const isSelected = selected.includes(symptom);
            return (
              <button
                key={symptom}
                onClick={() => toggleSymptom(symptom)}
                className={`
                  group flex items-center gap-2 px-4 py-2.5 rounded-full border text-sm font-semibold transition-all duration-200 cursor-pointer hover:scale-105 active:scale-95
                  ${isSelected 
                    ? 'border-primary bg-primary/15 text-primary ring-1 ring-primary/40 shadow-sm shadow-primary/20 font-bold scale-[1.02]' 
                    : 'border-border/60 bg-card/60 hover:bg-card hover:border-primary/40 hover:shadow-xs text-foreground'}
                `}
              >
                {isSelected ? (
                  <Check className="h-3.5 w-3.5 animate-in zoom-in-50 duration-200" />
                ) : (
                  <span className="h-2 w-2 rounded-full bg-muted-foreground/40 group-hover:bg-primary/60 transition-colors" />
                )}
                {symptom}
              </button>
            );
          })}
          {filtered.length === 0 && (
            <p className="text-sm text-muted-foreground p-4 text-center w-full">No symptoms found. Try another term.</p>
          )}
        </div>
      </div>

      <div className="pt-5 sm:pt-6 mt-auto flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between border-t border-border/50">
        <p className="text-sm text-muted-foreground font-medium text-center sm:text-left">
          <span className="text-primary font-bold">{selected.length}</span> symptom{selected.length !== 1 ? 's' : ''} selected
        </p>
        <Button 
          size="lg" 
          onClick={onNext} 
          disabled={selected.length === 0}
          className="w-full sm:w-auto rounded-xl font-bold bg-gradient-to-r from-blue-600 to-primary hover:from-blue-500 hover:to-primary text-white shadow-md shadow-primary/20 hover:shadow-primary/40 transition-all hover:scale-105 active:scale-95 px-6 gap-2"
        >
          <span>Next Step</span>
          <Check className="h-4 w-4 transition-transform duration-200 group-hover/button:scale-110" />
        </Button>
      </div>
    </div>
  );
}
