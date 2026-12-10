import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Calendar, Type, FileText, Loader2, List } from "lucide-react";
import { Button } from "@/components/ui/button";
import { collection, addDoc, updateDoc, doc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect } from "react";
import { useNotifications } from "@/context/NotificationContext";

interface AddRecordModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  editingRecord?: any;
}

export default function AddRecordModal({ isOpen, onClose, userId, editingRecord }: AddRecordModalProps) {
  const { addNotification } = useNotifications();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    date: "",
    type: "visit",
    description: "",
  });

  useEffect(() => {
    if (editingRecord) {
      const d = editingRecord.date?.toDate ? editingRecord.date.toDate() : new Date(editingRecord.date);
      const formattedDate = d.toISOString().split("T")[0]; // YYYY-MM-DD
      setFormData({
        title: editingRecord.title || "",
        date: formattedDate,
        type: editingRecord.type || "visit",
        description: editingRecord.description || "",
      });
    } else {
      setFormData({ title: "", date: "", type: "visit", description: "" });
    }
  }, [editingRecord, isOpen]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db || !userId || !formData.title || !formData.date) return;
    
    setLoading(true);
    try {
      if (editingRecord) {
        // Update existing record
        await updateDoc(doc(db, `users/${userId}/medicalHistory`, editingRecord.id), {
          title: formData.title,
          date: new Date(formData.date),
          type: formData.type,
          description: formData.description,
          updatedAt: serverTimestamp(),
        });
      } else {
        // Add new record
        await addDoc(collection(db, `users/${userId}/medicalHistory`), {
          title: formData.title,
          date: new Date(formData.date),
          type: formData.type,
          description: formData.description,
          createdAt: serverTimestamp(),
        });
        addNotification("Record Added", "Your medical history has been updated successfully.");
      }
      onClose(); // Close modal on success
      setFormData({ title: "", date: "", type: "visit", description: "" }); // Reset
    } catch (error) {
      console.error("Error saving document: ", error);
      alert("Failed to save record. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-0">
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
              <h2 className="text-lg sm:text-xl font-bold">{editingRecord ? "Edit Medical Record" : "Add Medical Record"}</h2>
              <Button variant="ghost" size="icon" className="h-10 w-10 rounded-full hover:bg-destructive/10 hover:text-destructive" onClick={onClose}>
                <X className="h-5 w-5" />
              </Button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 sm:space-y-5 overflow-y-auto scroll-ios">
              <div className="space-y-2">
                <label className="text-sm font-medium flex items-center gap-2">
                  <Type className="w-4 h-4 text-muted-foreground" /> Title
                </label>
                <input
                  type="text"
                  name="title"
                  required
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="e.g. Routine Checkup, Appendectomy"
                  className="w-full p-3 rounded-xl border border-border bg-background text-base md:text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                <div className="space-y-2">
                  <label className="text-sm font-medium flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-muted-foreground" /> Date
                  </label>
                  <input
                    type="date"
                    name="date"
                    required
                    value={formData.date}
                    onChange={handleChange}
                    className="w-full p-3 rounded-xl border border-border bg-background text-base md:text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium flex items-center gap-2">
                    <List className="w-4 h-4 text-muted-foreground" /> Type
                  </label>
                  <select
                    name="type"
                    value={formData.type}
                    onChange={handleChange}
                    className="w-full p-3 rounded-xl border border-border bg-background text-base md:text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none appearance-none"
                  >
                    <option value="visit">Clinical Visit</option>
                    <option value="surgery">Surgery / Procedure</option>
                    <option value="diagnosis">Diagnosis</option>
                    <option value="medication">Medication Prescribed</option>
                    <option value="lab">Lab Result</option>
                    <option value="vaccine">Vaccination</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium flex items-center gap-2">
                  <FileText className="w-4 h-4 text-muted-foreground" /> Description
                </label>
                <textarea
                  name="description"
                  required
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Add details about the event, outcomes, or notes..."
                  rows={4}
                  className="w-full p-3 rounded-xl border border-border bg-background text-base md:text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none resize-none"
                />
              </div>

              <div className="pt-2 sm:pt-4 flex flex-col-reverse sm:flex-row justify-end gap-2.5 sm:gap-3">
                <Button type="button" variant="outline" onClick={onClose} className="rounded-xl h-11 px-6 w-full sm:w-auto">
                  Cancel
                </Button>
                <Button type="submit" className="rounded-xl h-11 px-8 w-full sm:w-auto" disabled={loading}>
                  {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                  {loading ? "Saving..." : "Save Record"}
                </Button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
