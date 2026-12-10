import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { UploadCloud, FileText, Image as ImageIcon, X } from "lucide-react";

export function StepUpload({ onAnalyze }: { onAnalyze: () => void }) {
  const [files, setFiles] = useState<{name: string, type: string}[]>([]);

  const handleSimulateUpload = () => {
    // In a real app, this would use an input type="file"
    setFiles(prev => [...prev, { name: `Blood_Report_${prev.length + 1}.pdf`, type: 'pdf' }]);
  };

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 h-full flex flex-col">
      <div className="mb-5 sm:mb-6">
        <h2 className="text-xl sm:text-2xl font-bold mb-2">Upload Medical Reports</h2>
        <p className="text-sm sm:text-base text-muted-foreground">
          Optional: Upload any recent lab results, X-rays, or prescriptions. Our AI extracts text using OCR to improve diagnosis accuracy.
        </p>
      </div>

      <div className="flex-1 overflow-y-auto pr-1 sm:pr-2 -mr-1 sm:-mr-2">
        <div 
          onClick={handleSimulateUpload}
          className="group border-2 border-dashed border-primary/30 hover:border-primary/70 hover:bg-primary/5 transition-all duration-200 rounded-2xl p-6 sm:p-10 flex flex-col items-center justify-center text-center cursor-pointer mb-6 hover:scale-[1.01] active:scale-[0.99]"
        >
          <div className="w-16 h-16 bg-primary/10 text-primary rounded-full flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-110 group-hover:bg-primary/20">
            <UploadCloud className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-semibold mb-1 text-foreground group-hover:text-primary transition-colors">Click or drag files to upload</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Supports PDF, JPG, PNG (Blood Reports, X-Ray, MRI, ECG, Prescriptions)
          </p>
          <Button variant="secondary" size="sm" className="pointer-events-none rounded-xl group-hover:bg-secondary/30">
            Select Files
          </Button>
        </div>

        {files.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Uploaded Files</h4>
            {files.map((file, i) => (
              <div key={i} className="flex items-center justify-between p-3 rounded-xl border bg-card hover:bg-muted/40 transition-colors animate-in fade-in slide-in-from-top-1">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-900/30 text-blue-600 flex items-center justify-center">
                    {file.type === 'pdf' ? <FileText className="w-5 h-5" /> : <ImageIcon className="w-5 h-5" />}
                  </div>
                  <div>
                    <p className="text-sm font-medium">{file.name}</p>
                    <p className="text-xs text-muted-foreground">OCR Processing Ready</p>
                  </div>
                </div>
                <button onClick={() => removeFile(i)} className="p-2 text-muted-foreground hover:text-red-500 transition-colors hover:scale-110 active:scale-90">
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="pt-5 sm:pt-6 mt-auto flex flex-col sm:flex-row gap-3 justify-between items-stretch sm:items-center border-t border-border/50">
        <p className="text-sm text-muted-foreground font-medium text-center sm:text-left">
          {files.length === 0 ? "You can skip this step if you have no reports." : `${files.length} file(s) attached.`}
        </p>
        <Button 
          size="lg" 
          onClick={onAnalyze} 
          className="w-full sm:w-auto rounded-xl font-bold bg-gradient-to-r from-blue-600 via-primary to-indigo-600 hover:from-blue-500 hover:via-primary hover:to-indigo-500 text-white shadow-lg shadow-primary/25 hover:shadow-primary/45 transition-all duration-200 hover:scale-105 active:scale-95 px-7"
        >
          Start AI Analysis ✨
        </Button>
      </div>
    </div>
  );
}
