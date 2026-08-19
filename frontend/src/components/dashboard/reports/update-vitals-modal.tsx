import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Loader2, HeartPulse, Thermometer, Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useNotifications } from "@/context/NotificationContext";

interface UpdateVitalsModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  existingVitals: any;
}

export default function UpdateVitalsModal({ isOpen, onClose, userId, existingVitals }: UpdateVitalsModalProps) {
  const { addNotification } = useNotifications();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    bloodPressure: "",
    heartRate: "",
    temperature: "",
  });

  useEffect(() => {
    if (existingVitals) {
      setFormData({
        bloodPressure: existingVitals.bloodPressure || "",
        heartRate: existingVitals.heartRate?.toString() || "",
        temperature: existingVitals.temperature?.toString() || "",
      });
    }
  }, [existingVitals, isOpen]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db || !userId) return;
    
    setLoading(true);
    try {
      await setDoc(doc(db, `users/${userId}/healthMetrics`, "latest"), {
        bloodPressure: formData.bloodPressure,
        heartRate: parseInt(formData.heartRate, 10) || 0,
        temperature: parseFloat(formData.temperature) || 0,
        vitalsUpdatedAt: serverTimestamp(),
      }, { merge: true });
      addNotification("Health Insights Updated", "Your clinical vitals have been successfully updated.");
      onClose();
    } catch (error) {
      console.error("Error saving vitals: ", error);
      alert("Failed to save vitals. Please try again.");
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
            className="relative w-full max-w-lg bg-card border border-border shadow-2xl rounded-2xl overflow-hidden z-10"
          >
            <div className="flex items-center justify-between p-6 border-b border-border/50 bg-muted/30">
              <h2 className="text-xl font-bold">Update Clinical Vitals</h2>
              <Button variant="ghost" size="icon" className="rounded-full hover:bg-destructive/10 hover:text-destructive" onClick={onClose}>
                <X className="h-5 w-5" />
              </Button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div className="space-y-2">
                <label className="text-sm font-medium flex items-center gap-2">
                  <Activity className="w-4 h-4 text-muted-foreground" /> Blood Pressure (mmHg)
                </label>
                <input
                  type="text"
                  name="bloodPressure"
                  required
                  value={formData.bloodPressure}
                  onChange={handleChange}
                  placeholder="e.g. 120/80"
                  className="w-full p-3 rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-5">
                <div className="space-y-2">
                  <label className="text-sm font-medium flex items-center gap-2">
                    <HeartPulse className="w-4 h-4 text-muted-foreground" /> Heart Rate (bpm)
                  </label>
                  <input
                    type="number"
                    name="heartRate"
                    required
                    value={formData.heartRate}
                    onChange={handleChange}
                    placeholder="e.g. 72"
                    className="w-full p-3 rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium flex items-center gap-2">
                    <Thermometer className="w-4 h-4 text-muted-foreground" /> Temperature (°C)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    name="temperature"
                    required
                    value={formData.temperature}
                    onChange={handleChange}
                    placeholder="e.g. 37.0"
                    className="w-full p-3 rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                  />
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <Button type="button" variant="outline" onClick={onClose} className="rounded-xl px-6">
                  Cancel
                </Button>
                <Button type="submit" className="rounded-xl px-8" disabled={loading}>
                  {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                  {loading ? "Saving..." : "Save Vitals"}
                </Button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
