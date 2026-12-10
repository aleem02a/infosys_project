"use client";

import { useState, useEffect } from "react";
import { Pill, Clock, AlertCircle, Plus, CheckCircle2, Loader2, Edit2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { collection, query, orderBy, onSnapshot, doc, updateDoc, deleteDoc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useAuth } from "@/context/AuthContext";
import AddMedicationModal from "@/components/dashboard/medications/add-medication-modal";

export default function Medications() {
  const { user } = useAuth();
  const [medications, setMedications] = useState<any[]>([]);
  const [settings, setSettings] = useState({ morningReminders: true, eveningReminders: true });
  const [loading, setLoading] = useState(true);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMed, setEditingMed] = useState<any>(null);
  const [medToDelete, setMedToDelete] = useState<any>(null);

  useEffect(() => {
    if (!user) return;

    // Listen to Medications
    const q = query(collection(db, `users/${user.uid}/medications`), orderBy("createdAt", "desc"));
    const unsubMeds = onSnapshot(q, (snapshot) => {
      setMedications(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }, (err) => {
      console.warn("medications list snapshot error (auth/permissions):", err);
      setLoading(false);
    });

    // Listen to Settings
    const unsubSettings = onSnapshot(doc(db, `users/${user.uid}/settings`, "medications"), (docSnap) => {
      if (docSnap.exists()) {
        setSettings(docSnap.data() as any);
      }
    }, (err) => {
      console.warn("medication settings snapshot error (auth/permissions):", err);
    });

    return () => {
      unsubMeds();
      unsubSettings();
    };
  }, [user]);

  const handleToggleTaken = async (med: any) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, `users/${user.uid}/medications`, med.id), {
        taken: !med.taken
      });
    } catch (err) {
      console.error("Error updating taken status:", err);
    }
  };

  const handleToggleReminder = async (type: "morningReminders" | "eveningReminders") => {
    if (!user) return;
    const newSettings = { ...settings, [type]: !settings[type] };
    setSettings(newSettings); // Optimistic UI update
    try {
      await setDoc(doc(db, `users/${user.uid}/settings`, "medications"), newSettings, { merge: true });
    } catch (err) {
      console.error("Error updating settings:", err);
    }
  };

  const confirmDelete = async () => {
    if (!user || !medToDelete) return;
    try {
      await deleteDoc(doc(db, `users/${user.uid}/medications`, medToDelete.id));
      setMedToDelete(null);
    } catch (err) {
      console.error("Error deleting document:", err);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Medications</h1>
          <p className="text-muted-foreground mt-1">Track your prescriptions and set pill reminders.</p>
        </div>
        <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
          <Button className="shrink-0 h-11 px-6 rounded-xl shadow-md gap-2" onClick={() => { setEditingMed(null); setIsModalOpen(true); }}>
            <Plus className="w-4 h-4" /> Add Medication
          </Button>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <h2 className="text-xl font-bold">Active Prescriptions</h2>
          <div className="space-y-4">
            {medications.length === 0 ? (
              <div className="glass-card p-8 rounded-3xl border-border/50 text-center space-y-3">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto text-primary">
                  <Pill className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold">No Medications</h3>
                <p className="text-muted-foreground">You don't have any active prescriptions. Click "Add Medication" to start tracking.</p>
              </div>
            ) : (
              medications.map((med, i) => (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  key={med.id} 
                  className={`relative group overflow-hidden glass-card p-4 sm:p-6 rounded-3xl border-l-4 transition-all ${med.taken ? 'border-l-success bg-success/5' : 'border-l-warning bg-warning/5 hover:border-warning/50'}`}
                >
                  <div className="flex justify-end gap-2 mb-2 md:mb-0 md:absolute md:top-4 md:right-4 md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-200">
                    <button onClick={() => { setEditingMed(med); setIsModalOpen(true); }} aria-label="Edit medication" className="p-2.5 sm:p-2 bg-background/80 backdrop-blur rounded-full hover:text-primary transition-colors hover:bg-background shadow-sm border border-border/50">
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button onClick={() => setMedToDelete(med)} aria-label="Delete medication" className="p-2.5 sm:p-2 bg-background/80 backdrop-blur rounded-full hover:text-destructive transition-colors hover:bg-background shadow-sm border border-border/50">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                      <div className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center shrink-0 ${med.taken ? 'bg-success/20 text-success' : 'bg-warning/20 text-warning'}`}>
                        <Pill className="w-5 h-5 sm:w-6 sm:h-6" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-base sm:text-lg font-bold flex flex-wrap items-center gap-2">
                          {med.name} <span className="text-xs sm:text-sm font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded-md">{med.dosage}</span>
                        </h3>
                        <p className="text-xs sm:text-sm text-muted-foreground">{med.purpose} &bull; {med.frequency}</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between md:justify-end gap-4 md:flex-col md:items-end mt-2 md:mt-0">
                      <div className="flex items-center gap-1.5 text-sm font-semibold">
                        <Clock className="w-4 h-4 text-muted-foreground" /> {med.time}
                      </div>
                      {med.taken ? (
                        <button type="button" onClick={() => handleToggleTaken(med)} className="cursor-pointer flex items-center gap-1.5 text-xs font-bold text-success px-3.5 min-h-[36px] py-1.5 rounded-full border border-success/30 bg-success/10 hover:bg-success/20 transition-colors">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Taken
                        </button>
                      ) : (
                        <Button size="sm" onClick={() => handleToggleTaken(med)} className="rounded-full h-9 px-4 text-xs font-bold">Mark as Taken</Button>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="glass-card rounded-3xl p-6 bg-primary/5 border-primary/20 sticky top-24">
            <h3 className="font-bold mb-4 flex items-center gap-2 text-primary"><AlertCircle className="w-5 h-5" /> Reminder Setup</h3>
            <p className="text-sm text-muted-foreground mb-6">Enable push notifications to never miss a dose.</p>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-xl bg-background/50 border border-border/50">
                <span className="text-sm font-medium">Morning Pills (8 AM)</span>
                <div 
                  onClick={() => handleToggleReminder("morningReminders")}
                  className={`w-10 h-5 rounded-full relative cursor-pointer shadow-inner transition-colors ${settings.morningReminders ? 'bg-primary' : 'bg-muted'}`}
                >
                  <div className={`absolute top-0.5 w-4 h-4 bg-background rounded-full shadow-sm transition-transform ${settings.morningReminders ? 'right-0.5' : 'left-0.5'}`}></div>
                </div>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-background/50 border border-border/50">
                <span className="text-sm font-medium">Evening Pills (8 PM)</span>
                <div 
                  onClick={() => handleToggleReminder("eveningReminders")}
                  className={`w-10 h-5 rounded-full relative cursor-pointer shadow-inner transition-colors ${settings.eveningReminders ? 'bg-primary' : 'bg-muted'}`}
                >
                  <div className={`absolute top-0.5 w-4 h-4 bg-background rounded-full shadow-sm transition-transform ${settings.eveningReminders ? 'right-0.5' : 'left-0.5'}`}></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <AddMedicationModal 
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); setEditingMed(null); }}
        userId={user?.uid || ""}
        editingMed={editingMed}
      />

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {medToDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-background/80 backdrop-blur-sm"
              onClick={() => setMedToDelete(null)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-card border border-border shadow-2xl rounded-2xl p-6 z-10"
            >
              <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center mb-4">
                <Trash2 className="w-6 h-6 text-destructive" />
              </div>
              <h2 className="text-xl font-bold mb-2">Delete Prescription?</h2>
              <p className="text-muted-foreground mb-6">
                Are you sure you want to delete <span className="font-semibold text-foreground">"{medToDelete.name}"</span>? This action cannot be undone.
              </p>
              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={() => setMedToDelete(null)} className="rounded-xl px-6">
                  Cancel
                </Button>
                <Button variant="destructive" onClick={confirmDelete} className="rounded-xl px-6">
                  Delete
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
