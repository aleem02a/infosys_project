import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Loader2, Weight, Moon, Footprints, Flame, Ruler } from "lucide-react";
import { Button } from "@/components/ui/button";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useNotifications } from "@/context/NotificationContext";

interface UpdateMetricsModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  existingMetrics: any;
}

export default function UpdateMetricsModal({ isOpen, onClose, userId, existingMetrics }: UpdateMetricsModalProps) {
  const { addNotification } = useNotifications();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    weight: "",
    height: "",
    avgSleep: "",
    dailySteps: "",
    calories: "",
  });

  useEffect(() => {
    if (existingMetrics) {
      setFormData({
        weight: existingMetrics.weight?.toString() || "",
        height: existingMetrics.height?.toString() || "",
        avgSleep: existingMetrics.avgSleep?.toString() || "",
        dailySteps: existingMetrics.dailySteps?.toString() || "",
        calories: existingMetrics.calories?.toString() || "",
      });
    }
  }, [existingMetrics, isOpen]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const calculateBMI = (weightKg: number, heightCm: number) => {
    if (!weightKg || !heightCm) return 0;
    const heightM = heightCm / 100;
    return (weightKg / (heightM * heightM)).toFixed(1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db || !userId) return;
    
    setLoading(true);
    try {
      const weightNum = parseFloat(formData.weight) || 0;
      const heightNum = parseFloat(formData.height) || 0;
      const bmi = parseFloat(calculateBMI(weightNum, heightNum).toString());

      await setDoc(doc(db, `users/${userId}/healthMetrics`, "latest"), {
        weight: weightNum,
        height: heightNum,
        bmi: bmi,
        avgSleep: parseFloat(formData.avgSleep) || 0,
        dailySteps: parseInt(formData.dailySteps, 10) || 0,
        calories: parseInt(formData.calories, 10) || 0,
        updatedAt: serverTimestamp(),
      }, { merge: true });
      
      addNotification("Health Insights Updated", "Your daily health metrics have been successfully saved.");

      onClose(); // Close modal on success
    } catch (error) {
      console.error("Error saving metrics: ", error);
      alert("Failed to save metrics. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-background/80 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-lg max-h-[90dvh] flex flex-col bg-card border border-border shadow-2xl rounded-2xl overflow-hidden z-10"
          >
            <div className="flex items-center justify-between p-4 sm:p-6 border-b border-border/50 bg-muted/30 shrink-0">
              <h2 className="text-lg sm:text-xl font-bold">Update Health Metrics</h2>
              <Button variant="ghost" size="icon" className="h-10 w-10 rounded-full hover:bg-destructive/10 hover:text-destructive" onClick={onClose}>
                <X className="h-5 w-5" />
              </Button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 sm:space-y-5 overflow-y-auto scroll-ios">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                <div className="space-y-2">
                  <label className="text-sm font-medium flex items-center gap-2">
                    <Weight className="w-4 h-4 text-muted-foreground" /> Weight (kg)
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    name="weight"
                    required
                    value={formData.weight}
                    onChange={handleChange}
                    className="w-full p-3 rounded-xl border border-border bg-background text-base md:text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium flex items-center gap-2">
                    <Ruler className="w-4 h-4 text-muted-foreground" /> Height (cm)
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    name="height"
                    required
                    value={formData.height}
                    onChange={handleChange}
                    className="w-full p-3 rounded-xl border border-border bg-background text-base md:text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                <div className="space-y-2">
                  <label className="text-sm font-medium flex items-center gap-2">
                    <Moon className="w-4 h-4 text-muted-foreground" /> Avg Sleep (hours)
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    name="avgSleep"
                    required
                    value={formData.avgSleep}
                    onChange={handleChange}
                    className="w-full p-3 rounded-xl border border-border bg-background text-base md:text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium flex items-center gap-2">
                    <Footprints className="w-4 h-4 text-muted-foreground" /> Daily Steps
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    name="dailySteps"
                    required
                    value={formData.dailySteps}
                    onChange={handleChange}
                    className="w-full p-3 rounded-xl border border-border bg-background text-base md:text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium flex items-center gap-2">
                  <Flame className="w-4 h-4 text-muted-foreground" /> Avg Daily Calories
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  name="calories"
                  required
                  value={formData.calories}
                  onChange={handleChange}
                  className="w-full p-3 rounded-xl border border-border bg-background text-base md:text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                />
              </div>

              <div className="pt-2 sm:pt-4 flex flex-col-reverse sm:flex-row justify-end gap-2.5 sm:gap-3">
                <Button type="button" variant="outline" onClick={onClose} className="rounded-xl h-11 px-6 w-full sm:w-auto">
                  Cancel
                </Button>
                <Button type="submit" className="rounded-xl h-11 px-8 w-full sm:w-auto" disabled={loading}>
                  {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                  {loading ? "Saving..." : "Save Metrics"}
                </Button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
