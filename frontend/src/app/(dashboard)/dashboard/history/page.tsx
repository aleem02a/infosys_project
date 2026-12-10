"use client";

import { useState, useEffect } from "react";
import { History, Plus, FileText, Activity, Stethoscope, Pill, Syringe, TestTube2, Loader2, FolderOpen, Edit2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { collection, query, orderBy, onSnapshot, deleteDoc, doc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useAuth } from "@/context/AuthContext";
import AddRecordModal from "@/components/dashboard/history/add-record-modal";

export default function MedicalHistory() {
  const { user } = useAuth();
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<any>(null);
  const [recordToDelete, setRecordToDelete] = useState<any>(null);

  useEffect(() => {
    if (!user || !db) return;
    const q = query(
      collection(db, `users/${user.uid}/medicalHistory`),
      orderBy("date", "desc")
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setRecords(docs);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching history: ", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const handleDeleteClick = (record: any) => {
    setRecordToDelete(record);
  };

  const confirmDelete = async () => {
    if (!user || !recordToDelete) return;
    try {
      await deleteDoc(doc(db, `users/${user.uid}/medicalHistory`, recordToDelete.id));
      setRecordToDelete(null);
    } catch (err) {
      console.error("Error deleting document:", err);
    }
  };

  const getIconForType = (type: string) => {
    switch (type) {
      case 'visit': return <Stethoscope className="w-5 h-5 text-primary" />;
      case 'surgery': return <Activity className="w-5 h-5 text-primary" />;
      case 'diagnosis': return <FileText className="w-5 h-5 text-primary" />;
      case 'medication': return <Pill className="w-5 h-5 text-primary" />;
      case 'lab': return <TestTube2 className="w-5 h-5 text-primary" />;
      case 'vaccine': return <Syringe className="w-5 h-5 text-primary" />;
      default: return <FileText className="w-5 h-5 text-primary" />;
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.15 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Medical History</h1>
          <p className="text-muted-foreground mt-1">A comprehensive timeline of your health records.</p>
        </div>
        <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
          <Button className="shrink-0 rounded-xl px-6 gap-2 h-11 shadow-md hover:shadow-lg transition-all" onClick={() => {
            setEditingRecord(null);
            setIsModalOpen(true);
          }}>
            <Plus className="w-4 h-4" /> Add Record
          </Button>
        </motion.div>
      </div>

      <div className="glass-card rounded-3xl p-4 sm:p-6 md:p-8 relative min-h-[50vh]">
        {loading ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : records.length === 0 ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 space-y-4">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
              <FolderOpen className="w-8 h-8 text-primary" />
            </div>
            <div>
              <h3 className="text-xl font-bold">No Records Found</h3>
              <p className="text-muted-foreground mt-2 max-w-md mx-auto">You haven't added any medical history records yet. Click "Add Record" to start building your timeline.</p>
            </div>
          </div>
        ) : (
          <>
            <div className="absolute left-7 sm:left-[40px] md:left-[50%] top-6 sm:top-8 bottom-6 sm:bottom-8 w-0.5 bg-border/50" />
            
            <motion.div 
              variants={containerVariants} 
              initial="hidden" 
              animate="show"
              className="space-y-8 sm:space-y-12"
            >
              {records.map((event, i) => {
                const dateObj = event.date?.toDate ? event.date.toDate() : new Date(event.date);
                const monthDay = dateObj.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
                const year = dateObj.getFullYear();
                
                return (
                  <motion.div variants={itemVariants} key={event.id} className={`relative flex items-center md:justify-between w-full ${i % 2 === 0 ? 'md:flex-row-reverse' : ''}`}>
                    {/* Center Dot */}
                    <motion.div 
                      whileHover={{ scale: 1.2, rotate: 10 }}
                      className="absolute left-7 sm:left-[40px] md:left-[50%] w-10 h-10 -ml-5 sm:w-12 sm:h-12 sm:-ml-6 rounded-full bg-background border-4 border-primary flex items-center justify-center z-10 shadow-lg cursor-pointer"
                    >
                      {getIconForType(event.type)}
                    </motion.div>
                    
                    <div className={`w-[calc(100%-56px)] ml-[56px] sm:w-[calc(100%-80px)] sm:ml-[80px] md:w-[calc(50%-40px)] md:ml-0 ${i % 2 === 0 ? 'md:pl-10' : 'md:pr-10 text-left md:text-right'}`}>
                      <motion.div 
                        whileHover={{ scale: 1.02, y: -2 }}
                        className="p-4 sm:p-6 rounded-2xl bg-card border border-border/50 shadow-sm hover:border-primary/50 hover:shadow-primary/10 hover:shadow-xl transition-all group relative overflow-hidden"
                      >
                        {/* Action buttons always accessible on mobile touchscreens, hover-revealed on desktop */}
                        <div className="flex justify-end gap-2 mb-2 md:mb-0 md:absolute md:top-4 md:right-4 md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-200">
                          <button onClick={() => { setEditingRecord(event); setIsModalOpen(true); }} aria-label="Edit record" className="p-2.5 sm:p-2 bg-background/80 backdrop-blur rounded-full hover:text-primary transition-colors hover:bg-background shadow-sm border border-border/50">
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleDeleteClick(event)} aria-label="Delete record" className="p-2.5 sm:p-2 bg-background/80 backdrop-blur rounded-full hover:text-destructive transition-colors hover:bg-background shadow-sm border border-border/50">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <span className="text-primary font-bold text-xs sm:text-sm tracking-wider uppercase mb-1.5 sm:mb-2 block">
                          {monthDay}, {year}
                        </span>
                        <h3 className="text-lg sm:text-xl font-bold mb-1.5 sm:mb-2">{event.title}</h3>
                        <p className="text-sm sm:text-base text-muted-foreground">{event.description}</p>
                      </motion.div>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          </>
        )}
      </div>

      <AddRecordModal 
        isOpen={isModalOpen} 
        onClose={() => {
          setIsModalOpen(false);
          setEditingRecord(null);
        }} 
        userId={user?.uid || ""}
        editingRecord={editingRecord}
      />

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {recordToDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-background/80 backdrop-blur-sm"
              onClick={() => setRecordToDelete(null)}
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
              <h2 className="text-xl font-bold mb-2">Delete Record?</h2>
              <p className="text-muted-foreground mb-6">
                Are you sure you want to delete <span className="font-semibold text-foreground">"{recordToDelete.title}"</span>? This action cannot be undone.
              </p>
              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={() => setRecordToDelete(null)} className="rounded-xl px-6">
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
