import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Loader2, Pill, Clock, Activity, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { collection, addDoc, updateDoc, doc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useNotifications } from "@/context/NotificationContext";

interface AddMedicationModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  editingMed?: any;
}

export default function AddMedicationModal({ isOpen, onClose, userId, editingMed }: AddMedicationModalProps) {
  const { addNotification } = useNotifications();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    dosage: "",
    frequency: "",
    time: "",
    purpose: "",
  });

  useEffect(() => {
    if (editingMed) {
      setFormData({
        name: editingMed.name || "",
        dosage: editingMed.dosage || "",
        frequency: editingMed.frequency || "",
        time: editingMed.time || "",
        purpose: editingMed.purpose || "",
      });
    } else {
      setFormData({ name: "", dosage: "", frequency: "", time: "", purpose: "" });
    }
  }, [editingMed, isOpen]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db || !userId || !formData.name) return;
    
    setLoading(true);
    try {
      if (editingMed) {
        await updateDoc(doc(db, `users/${userId}/medications`, editingMed.id), {
          ...formData,
          updatedAt: serverTimestamp(),
        });
      } else {
        await addDoc(collection(db, `users/${userId}/medications`), {
          ...formData,
          taken: false, // Default to not taken
          createdAt: serverTimestamp(),
        });
        addNotification("Medication Added", "Your new medication has been added to your schedule.");
      }
      onClose();
      setFormData({ name: "", dosage: "", frequency: "", time: "", purpose: "" });
    } catch (error) {
      console.error("Error saving medication: ", error);
      alert("Failed to save medication. Please try again.");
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
              <h2 className="text-xl font-bold">{editingMed ? "Edit Medication" : "Add Medication"}</h2>
              <Button variant="ghost" size="icon" className="rounded-full hover:bg-destructive/10 hover:text-destructive" onClick={onClose}>
                <X className="h-5 w-5" />
              </Button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div className="space-y-2">
                <label className="text-sm font-medium flex items-center gap-2">
                  <Pill className="w-4 h-4 text-muted-foreground" /> Medication Name
                </label>
                <input
                  type="text"
                  name="name"
                  required
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="e.g. Lisinopril, Vitamin D3"
                  className="w-full p-3 rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-5">
                <div className="space-y-2">
                  <label className="text-sm font-medium flex items-center gap-2">
                    <Activity className="w-4 h-4 text-muted-foreground" /> Dosage
                  </label>
                  <input
                    type="text"
                    name="dosage"
                    required
                    value={formData.dosage}
                    onChange={handleChange}
                    placeholder="e.g. 10mg"
                    className="w-full p-3 rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium flex items-center gap-2">
                    <FileText className="w-4 h-4 text-muted-foreground" /> Frequency
                  </label>
                  <input
                    type="text"
                    name="frequency"
                    required
                    value={formData.frequency}
                    onChange={handleChange}
                    placeholder="e.g. 1 pill daily"
                    className="w-full p-3 rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-5">
                <div className="space-y-2">
                  <label className="text-sm font-medium flex items-center gap-2">
                    <Clock className="w-4 h-4 text-muted-foreground" /> Time
                  </label>
                  <input
                    type="text"
                    name="time"
                    required
                    value={formData.time}
                    onChange={handleChange}
                    placeholder="e.g. 08:00 AM"
                    className="w-full p-3 rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium flex items-center gap-2">
                    <FileText className="w-4 h-4 text-muted-foreground" /> Purpose
                  </label>
                  <input
                    type="text"
                    name="purpose"
                    required
                    value={formData.purpose}
                    onChange={handleChange}
                    placeholder="e.g. Blood Pressure"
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
                  {loading ? "Saving..." : "Save Medication"}
                </Button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
