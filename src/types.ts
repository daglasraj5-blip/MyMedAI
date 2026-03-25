export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  specialty?: string;
  createdAt: any;
}

export interface LabReport {
  id?: string;
  uid: string;
  title: string;
  imageUrl: string;
  analysis: string;
  type: 'xray' | 'histology' | 'bloodwork' | 'other';
  createdAt: any;
}

export interface StudyNote {
  id?: string;
  uid: string;
  topic: string;
  content: string;
  tags: string[];
  createdAt: any;
}

export interface Vitals {
  id?: string;
  uid: string;
  heartRate: number;
  bloodPressure: string;
  spo2: number;
  steps: number;
  sleepHours: number;
  timestamp: any;
}

export interface EmergencyContact {
  id?: string;
  uid: string;
  name: string;
  relationship: string;
  phone: string;
}

export type UserRole = 'doctor' | 'student' | 'patient';

export interface HealthData {
  id?: string;
  uid: string;
  heartRate: number;
  bloodPressure: { systolic: number; diastolic: number };
  bloodSugar?: number;
  spo2: number;
  steps: number;
  sleepHours: number;
  weight?: number;
  timestamp: any;
}

export interface Medication {
  id?: string;
  uid: string;
  name: string;
  dosage: string;
  frequency: string;
  time: string[]; // e.g. ["08:00", "20:00"]
  startDate: any;
  endDate?: any;
  reminders: boolean;
  interactions?: string[];
  sideEffects?: string[];
}

export interface DietPlan {
  id?: string;
  uid: string;
  title: string;
  goal: string;
  dailyCalories: number;
  allowedFoods: string[];
  avoidFoods: string[];
  meals: { time: string; items: string[] }[];
  createdAt: any;
}

export interface FamilyMember {
  id?: string;
  uid: string; // owner's uid
  name: string;
  age: number;
  relation: string;
  healthSummary?: string;
}

export type AppTab = 
  | 'dashboard' 
  | 'ai-doctor'
  | 'records'
  | 'pharmacy'
  | 'planner'
  | 'diet'
  | 'family'
  | 'analytics'
  | 'emergency'
  | 'mental-health'
  | 'imaging'
  | 'study-materials'
  | 'test-series'
  | 'flashcards'
  | 'simulation'
  | 'clinical'
  | 'live'
  | 'surgical'
  | 'research'
  | 'rounds'
  | 'facilities'
  | 'diagrams'
  | 'appointments'
  | 'prescriptions'
  | 'patients'
  | 'symptoms'
  | 'scribe'
  | 'skills'
  | 'community'
  | 'wellness';

export interface MCQ {
  id?: string;
  subject: string;
  topic: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

export interface Flashcard {
  id?: string;
  uid: string;
  front: string;
  back: string;
  subject: string;
  nextReview: any;
  interval: number; // for spaced repetition
}

export interface StudyPlan {
  id?: string;
  uid: string;
  title: string;
  tasks: { task: string; completed: boolean; deadline: any }[];
  examDate: any;
}

export interface PerformanceData {
  uid: string;
  subjectScores: { [subject: string]: number };
  weakTopics: string[];
  strongTopics: string[];
  accuracy: number;
  totalQuestions: number;
}

export interface ScribeSession {
  id?: string;
  uid: string;
  patientId: string;
  transcript: string;
  soapNote: string;
  createdAt: any;
}

export interface HealthRisk {
  id?: string;
  uid: string;
  riskScore: number;
  riskLevel: 'low' | 'moderate' | 'high' | 'critical';
  factors: string[];
  recommendations: string[];
  timestamp: any;
}

export interface Patient {
  id?: string;
  uid: string;
  name: string;
  age: number;
  gender: string;
  bloodGroup: string;
  allergies: string[];
  history: string;
  contact: string;
}

export interface Appointment {
  id?: string;
  patientId: string;
  doctorId: string;
  date: any;
  slot: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  reason: string;
}

export interface Prescription {
  id?: string;
  patientId: string;
  doctorId: string;
  date: any;
  medications: { name: string; dosage: string; frequency: string; duration: string }[];
  notes: string;
  diagnosis: string;
}
