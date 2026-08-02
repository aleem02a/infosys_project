// Medical Dataset for RAG (Retrieval-Augmented Generation)

export const MEDICAL_DATASET = {
  general_guidelines: {
    disclaimer: "I am an AI assistant, not a doctor. Always consult a healthcare professional for medical advice.",
    emergency: "If you are experiencing severe chest pain, sudden numbness, severe difficulty breathing, or severe bleeding, please call emergency services immediately.",
  },
  symptoms: {
    headache: {
      common_causes: ["Dehydration", "Stress", "Lack of sleep", "Eye strain", "Tension"],
      red_flags: ["Sudden severe onset", "Accompanied by stiff neck", "Fever", "Confusion", "Vision changes"],
      home_care: ["Drink plenty of water", "Rest in a quiet, dark room", "Take over-the-counter pain relievers if appropriate"],
    },
    fever: {
      common_causes: ["Viral infection", "Bacterial infection", "Flu", "Common cold"],
      red_flags: ["Temperature over 103°F (39.4°C)", "Lasting more than 3 days", "Accompanied by severe headache, stiff neck, or rash"],
      home_care: ["Stay hydrated", "Rest", "Take fever-reducing medication like acetaminophen or ibuprofen"],
    },
    fatigue: {
      common_causes: ["Lack of sleep", "Stress", "Poor diet", "Anemia", "Thyroid issues"],
      red_flags: ["Unexplained weight loss", "Accompanied by severe pain", "Inability to stay awake during normal activities"],
      home_care: ["Ensure 7-9 hours of sleep", "Eat a balanced diet", "Exercise regularly", "Manage stress"],
    }
  },
  health_metrics: {
    blood_pressure: {
      normal: "Less than 120/80 mmHg",
      elevated: "120-129 / less than 80 mmHg",
      high_stage_1: "130-139 / 80-89 mmHg",
      high_stage_2: "140 or higher / 90 or higher mmHg",
    },
    bmi: {
      underweight: "Less than 18.5",
      normal: "18.5 - 24.9",
      overweight: "25.0 - 29.9",
      obese: "30.0 or higher",
    }
  },
  medassist_platform: {
    features: ["AI Symptom Analysis", "Disease Prediction", "Smart Health Reports", "Medical History Timeline", "Health Metrics & Vitals", "Medication Management"],
    how_to_upload: "To upload a document or lab report, please navigate to the 'Reports' section in your dashboard.",
    how_to_predict: "To use the disease prediction module, navigate to 'Disease Prediction' and fill out your current health metrics.",
  }
};

/**
 * Helper function to convert the dataset into a readable string for the AI prompt
 */
export function getDatasetContextString(): string {
  return JSON.stringify(MEDICAL_DATASET, null, 2);
}
