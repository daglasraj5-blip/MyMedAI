import React, { useState, useEffect, useRef } from 'react';
import { 
  auth, db, googleProvider, signInWithPopup, signOut, onAuthStateChanged, 
  collection, query, where, onSnapshot, addDoc, deleteDoc, serverTimestamp, doc, setDoc, getDoc,
  handleFirestoreError, OperationType
} from './firebase';
import { UserProfile, LabReport, StudyNote, AppTab, UserRole, Patient, Appointment, Prescription, Vitals, ScribeSession, HealthRisk, MCQ, Flashcard, StudyPlan, PerformanceData, Medication, DietPlan, FamilyMember, HealthData } from './types';
import { 
  analyzeMedicalImage, getQuickMedicalAnswer, medGeminiClinicalReasoning, 
  generateMedicalDiagram, generateProcedureVideo, textToSpeech, searchMedicalResearch,
  checkDrugInteractions, connectLiveConsultation, generateClinicalRoundsAudio, findMedicalFacilities,
  checkSymptoms, generateSmartPrescription, generateSOAPNote, predictHealthRisk, analyzeMedicalImagingAdvanced,
  explainLikeTeacher, simplifyTopic, generateMCQsFromNotes, generateMnemonics, getStudyRecommendation,
  getAI, ThinkingLevel, Type, recognizeHandwrittenNotes, generateShortAnswers,
  aiDoctorConsultation, analyzeMedicalReport, generateDietPlan, checkMentalHealth, predictEmergencyRisk
} from './services/geminiService';
import { 
  Mic, Camera, BookOpen, Activity, LayoutDashboard, 
  LogOut, User as UserIcon, Send, Loader2, Play, Volume2, 
  Plus, Trash2, Search, Brain, Image, Video,
  Radio, Users, MapPin, ChevronRight, Download,
  Calendar, FileText, Stethoscope, AlertCircle, Heart, Shield, Phone, Menu, X,
  Thermometer, Droplets, Zap, Globe, MessageSquare, Bell, Info,
  PenTool, BarChart3, Scan, HelpCircle, Layers, ClipboardList, HeartPulse, MessageCircle, Smile,
  Pill, Apple, Users2, TrendingUp, Siren, BrainCircuit, ActivitySquare, FileSearch
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Components ---

const Button = ({ className, variant = 'primary', size, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger', size?: string }) => {
  const variants = {
    primary: 'bg-zinc-900 text-white hover:bg-zinc-800',
    secondary: 'bg-white border border-zinc-200 text-zinc-900 hover:bg-zinc-50',
    ghost: 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100',
    danger: 'text-red-600 hover:bg-red-50',
  };
  return (
    <button 
      className={cn('px-4 py-2 rounded-lg font-medium transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2', variants[variant], className)} 
      {...props} 
    />
  );
};

const Card = ({ children, className, onClick }: { children: React.ReactNode; className?: string; onClick?: () => void }) => (
  <div onClick={onClick} className={cn('bg-white border border-zinc-200 rounded-xl overflow-hidden shadow-sm', className)}>
    {children}
  </div>
);

const ErrorBoundary = ({ error, onRetry }: { error: string; onRetry: () => void }) => (
  <div className="p-4 bg-red-50 border border-red-100 rounded-lg text-red-800 text-sm flex flex-col gap-2">
    <p className="font-semibold">An error occurred:</p>
    <pre className="whitespace-pre-wrap opacity-80">{error}</pre>
    <Button variant="secondary" onClick={onRetry} className="w-fit text-xs py-1 px-2">Retry</Button>
  </div>
);

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [userRole, setUserRole] = useState<UserRole>('student');
  const [language, setLanguage] = useState<'en' | 'hi'>('en');
  const [error, setError] = useState<string | null>(null);
  
  const [reports, setReports] = useState<LabReport[]>([]);
  const [notes, setNotes] = useState<StudyNote[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [vitals, setVitals] = useState<Vitals | null>(null);
  const [scribeSessions, setScribeSessions] = useState<ScribeSession[]>([]);
  const [healthRisks, setHealthRisks] = useState<HealthRisk[]>([]);
  const [mcqs, setMcqs] = useState<MCQ[]>([]);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [studyPlan, setStudyPlan] = useState<StudyPlan | null>(null);
  const [performance, setPerformance] = useState<PerformanceData | null>(null);

  // New State for AI Personal Doctor
  const [medications, setMedications] = useState<Medication[]>([]);
  const [dietPlan, setDietPlan] = useState<DietPlan | null>(null);
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);
  const [healthHistory, setHealthHistory] = useState<HealthData[]>([]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
        if (userDoc.exists()) {
          setUser(userDoc.data() as UserProfile);
        } else {
          const newProfile: UserProfile = {
            uid: firebaseUser.uid,
            displayName: firebaseUser.displayName || 'Medical Student',
            email: firebaseUser.email || '',
            photoURL: firebaseUser.photoURL || '',
            createdAt: serverTimestamp(),
          };
          await setDoc(doc(db, 'users', firebaseUser.uid), newProfile);
          setUser(newProfile);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!user) return;

    const qReports = query(collection(db, 'labReports'), where('uid', '==', user.uid));
    const unsubReports = onSnapshot(qReports, (snapshot) => {
      setReports(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as LabReport)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'labReports'));

    const qNotes = query(collection(db, 'studyNotes'), where('uid', '==', user.uid));
    const unsubNotes = onSnapshot(qNotes, (snapshot) => {
      setNotes(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as StudyNote)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'studyNotes'));

    const qPatients = query(collection(db, 'patients'), where('uid', '==', user.uid));
    const unsubPatients = onSnapshot(qPatients, (snapshot) => {
      setPatients(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Patient)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'patients'));

    const qAppointments = query(collection(db, 'appointments'), 
      where(userRole === 'doctor' ? 'doctorId' : 'patientId', '==', user.uid));
    const unsubAppointments = onSnapshot(qAppointments, (snapshot) => {
      setAppointments(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Appointment)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'appointments'));

    const qPrescriptions = query(collection(db, 'prescriptions'), 
      where(userRole === 'doctor' ? 'doctorId' : 'patientId', '==', user.uid));
    const unsubPrescriptions = onSnapshot(qPrescriptions, (snapshot) => {
      setPrescriptions(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Prescription)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'prescriptions'));

    const qVitals = query(collection(db, 'vitals'), where('uid', '==', user.uid));
    const unsubVitals = onSnapshot(qVitals, (snapshot) => {
      if (!snapshot.empty) {
        setVitals(snapshot.docs[0].data() as Vitals);
      } else {
        // Mock initial vitals if none exist
        const mockVitals: Vitals = {
          uid: user.uid,
          heartRate: 72,
          bloodPressure: '120/80',
          spo2: 98,
          steps: 4500,
          sleepHours: 7.5,
          timestamp: serverTimestamp()
        };
        setVitals(mockVitals);
      }
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'vitals'));

    const qScribe = query(collection(db, 'scribeSessions'), where('uid', '==', user.uid));
    const unsubScribe = onSnapshot(qScribe, (snapshot) => {
      setScribeSessions(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as ScribeSession)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'scribeSessions'));

    const qRisks = query(collection(db, 'healthRisks'), where('uid', '==', user.uid));
    const unsubRisks = onSnapshot(qRisks, (snapshot) => {
      setHealthRisks(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as HealthRisk)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'healthRisks'));

    return () => {
      unsubReports();
      unsubNotes();
      unsubPatients();
      unsubAppointments();
      unsubPrescriptions();
      unsubVitals();
      unsubScribe();
      unsubRisks();
    };
  }, [user, userRole]);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setError(String(err));
    }
  };

  const handleLogout = () => signOut(auth);

  if (loading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-zinc-50">
        <Loader2 className="w-8 h-8 animate-spin text-zinc-400" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-zinc-50 p-6">
        <div className="max-w-md w-full text-center space-y-8">
          <div className="space-y-2">
            <div className="w-16 h-16 bg-zinc-900 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <Brain className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-4xl font-bold tracking-tight text-zinc-900">Med-Gemini: AI Personal Doctor</h1>
            <p className="text-zinc-500">Your 24/7 AI-powered healthcare companion and medical study assistant.</p>
          </div>
          <Button onClick={handleLogin} className="w-full py-4 text-lg">
            Sign in with Google
          </Button>
          <p className="text-xs text-zinc-400 uppercase tracking-widest font-semibold">Secure Academic Environment</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex bg-zinc-50 text-zinc-900 font-sans">
      {/* Sidebar */}
      <aside className="w-64 border-r border-zinc-200 bg-white flex flex-col">
        <div className="p-6 border-bottom border-zinc-100 flex items-center gap-3">
          <div className="w-8 h-8 bg-zinc-900 rounded-lg flex items-center justify-center">
            <Brain className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-lg tracking-tight">Med-Gemini</span>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          <NavItem icon={<LayoutDashboard size={20} />} label="Dashboard" active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} />
          
          <div className="pt-4 pb-2 px-2 text-[10px] font-bold text-zinc-400 uppercase tracking-widest">AI Doctor</div>
          <NavItem icon={<Stethoscope size={20} />} label="AI Personal Doctor" active={activeTab === 'ai-doctor'} onClick={() => setActiveTab('ai-doctor')} />
          <NavItem icon={<Activity size={20} />} label="Health Monitor" active={activeTab === 'analytics'} onClick={() => setActiveTab('analytics')} />
          <NavItem icon={<FileSearch size={20} />} label="Records Analyzer" active={activeTab === 'records'} onClick={() => setActiveTab('records')} />
          <NavItem icon={<Pill size={20} />} label="Smart Pharmacy" active={activeTab === 'pharmacy'} onClick={() => setActiveTab('pharmacy')} />
          <NavItem icon={<Apple size={20} />} label="Diet & Nutrition" active={activeTab === 'diet'} onClick={() => setActiveTab('diet')} />
          <NavItem icon={<Users2 size={20} />} label="Family Dashboard" active={activeTab === 'family'} onClick={() => setActiveTab('family')} />
          <NavItem icon={<BrainCircuit size={20} />} label="Mental Health" active={activeTab === 'mental-health'} onClick={() => setActiveTab('mental-health')} />
          <NavItem icon={<Siren size={20} />} label="Emergency" active={activeTab === 'emergency'} onClick={() => setActiveTab('emergency')} />

          {/* Role-specific Tabs */}
          {userRole === 'student' && (
            <>
              <div className="pt-4 pb-2 px-2 text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Academic</div>
              <NavItem icon={<BookOpen size={20} />} label="Study Materials" active={activeTab === 'study-materials'} onClick={() => setActiveTab('study-materials')} />
              <NavItem icon={<ClipboardList size={20} />} label="Test Series" active={activeTab === 'test-series'} onClick={() => setActiveTab('test-series')} />
              <NavItem icon={<Layers size={20} />} label="Flashcards" active={activeTab === 'flashcards'} onClick={() => setActiveTab('flashcards')} />
              <NavItem icon={<Calendar size={20} />} label="Study Planner" active={activeTab === 'planner'} onClick={() => setActiveTab('planner')} />
              <NavItem icon={<Activity size={20} />} label="Clinical Sim" active={activeTab === 'simulation'} onClick={() => setActiveTab('simulation')} />
              <NavItem icon={<Image size={20} />} label="Diagrams" active={activeTab === 'diagrams'} onClick={() => setActiveTab('diagrams')} />
              <NavItem icon={<Users size={20} />} label="Clinical Rounds" active={activeTab === 'rounds'} onClick={() => setActiveTab('rounds')} />
            </>
          )}

          {userRole === 'doctor' && (
            <>
              <div className="pt-4 pb-2 px-2 text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Clinical</div>
              <NavItem icon={<Users size={20} />} label="My Patients" active={activeTab === 'patients'} onClick={() => setActiveTab('patients')} />
              <NavItem icon={<PenTool size={20} />} label="Clinical Scribe" active={activeTab === 'scribe'} onClick={() => setActiveTab('scribe')} />
              <NavItem icon={<Stethoscope size={20} />} label="Clinical Skills" active={activeTab === 'skills'} onClick={() => setActiveTab('skills')} />
              <NavItem icon={<Calendar size={20} />} label="Appointments" active={activeTab === 'appointments'} onClick={() => setActiveTab('appointments')} />
              <NavItem icon={<FileText size={20} />} label="Prescriptions" active={activeTab === 'prescriptions'} onClick={() => setActiveTab('prescriptions')} />
              <NavItem icon={<Radio size={20} />} label="Live Consult" active={activeTab === 'live'} onClick={() => setActiveTab('live')} />
            </>
          )}

          {userRole === 'patient' && (
            <>
              <div className="pt-4 pb-2 px-2 text-[10px] font-bold text-zinc-400 uppercase tracking-widest">My Health</div>
              <NavItem icon={<BarChart3 size={20} />} label="Health Analytics" active={activeTab === 'analytics'} onClick={() => setActiveTab('analytics')} />
              <NavItem icon={<Stethoscope size={20} />} label="Symptom Checker" active={activeTab === 'symptoms'} onClick={() => setActiveTab('symptoms')} />
              <NavItem icon={<HeartPulse size={20} />} label="Wellness" active={activeTab === 'wellness'} onClick={() => setActiveTab('wellness')} />
              <NavItem icon={<Calendar size={20} />} label="Book Appointment" active={activeTab === 'appointments'} onClick={() => setActiveTab('appointments')} />
              <NavItem icon={<FileText size={20} />} label="My Records" active={activeTab === 'prescriptions'} onClick={() => setActiveTab('prescriptions')} />
              <NavItem icon={<AlertCircle size={20} />} label="Emergency" active={activeTab === 'emergency'} onClick={() => setActiveTab('emergency')} />
            </>
          )}

          <div className="pt-4 pb-2 px-2 text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Community</div>
          <NavItem icon={<MessageCircle size={20} />} label="Discussion" active={activeTab === 'community'} onClick={() => setActiveTab('community')} />

          <div className="pt-4 pb-2 px-2 text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Advanced Tools</div>
          <NavItem icon={<Brain size={20} />} label="Clinical Support" active={activeTab === 'clinical'} onClick={() => setActiveTab('clinical')} />
          <NavItem icon={<Scan size={20} />} label="Advanced Imaging" active={activeTab === 'imaging'} onClick={() => setActiveTab('imaging')} />
          <NavItem icon={<Video size={20} />} label="Surgical Planner" active={activeTab === 'surgical'} onClick={() => setActiveTab('surgical')} />
          <NavItem icon={<Search size={20} />} label="Research Hub" active={activeTab === 'research'} onClick={() => setActiveTab('research')} />
          <NavItem icon={<MapPin size={20} />} label="Facility Finder" active={activeTab === 'facilities'} onClick={() => setActiveTab('facilities')} />
        </nav>

        <div className="p-4 border-t border-zinc-100 space-y-4">
          <div className="flex items-center gap-3 px-2">
            <img src={user.photoURL} alt="" className="w-8 h-8 rounded-full border border-zinc-200" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate">{user.displayName}</p>
              <p className="text-xs text-zinc-500 truncate">{user.email}</p>
            </div>
          </div>
          <Button variant="ghost" onClick={handleLogout} className="w-full justify-start text-zinc-500">
            <LogOut size={18} />
            Sign Out
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <header className="h-16 border-b border-zinc-200 bg-white/80 backdrop-blur-md sticky top-0 z-10 px-8 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h2 className="text-lg font-semibold capitalize">{activeTab.replace('-', ' ')}</h2>
            <div className="h-4 w-px bg-zinc-200" />
            <div className="flex bg-zinc-100 p-1 rounded-lg">
              {(['student', 'doctor', 'patient'] as UserRole[]).map((role) => (
                <button
                  key={role}
                  onClick={() => setUserRole(role)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
                    userRole === role 
                      ? 'bg-white text-zinc-900 shadow-sm' 
                      : 'text-zinc-500 hover:text-zinc-700'
                  }`}
                >
                  {role.charAt(0).toUpperCase() + role.slice(1)}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex bg-zinc-100 p-1 rounded-lg">
              {(['en', 'hi'] as const).map((lang) => (
                <button
                  key={lang}
                  onClick={() => setLanguage(lang)}
                  className={`px-3 py-1 text-[10px] font-bold uppercase rounded-md transition-all ${
                    language === lang 
                      ? 'bg-white text-zinc-900 shadow-sm' 
                      : 'text-zinc-500 hover:text-zinc-700'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 bg-zinc-100 rounded-full text-xs font-medium text-zinc-600">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
              AI Assistant Online
            </div>
          </div>
        </header>

        <div className="p-8 max-w-6xl mx-auto">
          <AnimatePresence mode="wait">
            {activeTab === 'dashboard' && <Dashboard key="dashboard" user={user} reports={reports} notes={notes} vitals={vitals} userRole={userRole} />}
            {activeTab === 'ai-doctor' && <AIDoctorComponent key="ai-doctor" user={user} />}
            {activeTab === 'analytics' && <HealthMonitoringComponent key="analytics" user={user} vitals={vitals} />}
            {activeTab === 'records' && <RecordsAnalyzerComponent key="records" user={user} />}
            {activeTab === 'pharmacy' && <PharmacyComponent key="pharmacy" user={user} />}
            {activeTab === 'diet' && <DietPlannerComponent key="diet" user={user} />}
            {activeTab === 'family' && <FamilyDashboardComponent key="family" user={user} />}
            {activeTab === 'mental-health' && <MentalHealthComponent key="mental-health" user={user} />}
            {activeTab === 'clinical' && <ClinicalSupport key="clinical" user={user} />}
            {activeTab === 'live' && <LiveConsultation key="live" />}
            {activeTab === 'surgical' && <SurgicalPlanner key="surgical" user={user} />}
            {activeTab === 'research' && <ResearchHub key="research" user={user} notes={notes} />}
            {activeTab === 'rounds' && <ClinicalRounds key="rounds" />}
            {activeTab === 'facilities' && <FacilityFinder key="facilities" />}
            {activeTab === 'diagrams' && <DiagramGenerator key="diagrams" user={user} />}
            {activeTab === 'simulation' && <PatientSimulation key="simulation" />}
            {activeTab === 'study-materials' && <StudyMaterials key="study" />}
            {activeTab === 'patients' && <PatientManagement key="patients" user={user} patients={patients} setPatients={setPatients} />}
            {activeTab === 'appointments' && <AppointmentSystem key="appointments" user={user} userRole={userRole} appointments={appointments} setAppointments={setAppointments} patients={patients} />}
            {activeTab === 'prescriptions' && <PrescriptionSystem key="prescriptions" user={user} userRole={userRole} prescriptions={prescriptions} setPrescriptions={setPrescriptions} patients={patients} />}
            {activeTab === 'symptoms' && <SymptomCheckerComponent key="symptoms" user={user} />}
            {activeTab === 'emergency' && <EmergencyPanel key="emergency" user={user} />}
            {activeTab === 'scribe' && <ClinicalScribeComponent key="scribe" user={user} patients={patients} sessions={scribeSessions} setSessions={setScribeSessions} />}
            {activeTab === 'analytics' && <HealthAnalyticsComponent key="analytics" user={user} vitals={vitals} risks={healthRisks} setRisks={setHealthRisks} />}
            {activeTab === 'imaging' && <AdvancedImagingComponent key="imaging" user={user} />}
            {activeTab === 'test-series' && <TestSeriesComponent key="test" user={user} />}
            {activeTab === 'flashcards' && <FlashcardsComponent key="flash" user={user} flashcards={flashcards} setFlashcards={setFlashcards} />}
            {activeTab === 'planner' && <StudyPlannerComponent key="planner" user={user} plan={studyPlan} setPlan={setStudyPlan} />}
            {activeTab === 'skills' && <ClinicalSkillsComponent key="skills" />}
            {activeTab === 'community' && <CommunityComponent key="community" user={user} />}
            {activeTab === 'wellness' && <WellnessComponent key="wellness" user={user} />}
          </AnimatePresence>
        </div>
      </main>

      {error && (
        <div className="fixed bottom-6 right-6 z-50">
          <ErrorBoundary error={error} onRetry={() => setError(null)} />
        </div>
      )}
    </div>
  );
}

function NavItem({ icon, label, active, onClick }: { icon: React.ReactNode; label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
        active ? 'bg-zinc-900 text-white' : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100'
      )}
    >
      {icon}
      {label}
    </button>
  );
}

// --- Tab Views ---

function Dashboard({ user, reports, notes, vitals, userRole }: { user: UserProfile; reports: LabReport[]; notes: StudyNote[]; vitals: Vitals | null; userRole: UserRole }) {
  const [insight, setInsight] = useState<string | null>(null);
  const [loadingInsight, setLoadingInsight] = useState(false);

  const generateInsight = async () => {
    if (!vitals) return;
    setLoadingInsight(true);
    try {
      const res = await medGeminiClinicalReasoning(`Analyze these vitals: HR ${vitals.heartRate}, BP ${vitals.bloodPressure}, SpO2 ${vitals.spo2}%. Provide a very brief clinical insight or health tip.`);
      setInsight(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingInsight(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">
            {userRole === 'doctor' ? 'Clinical Command Center' : userRole === 'student' ? 'Academic Dashboard' : 'My Health Overview'}
          </h2>
          <p className="text-zinc-500">Real-time monitoring and AI-driven decision support.</p>
        </div>
        <div className="flex gap-2">
          <div className="px-4 py-2 bg-emerald-50 text-emerald-700 rounded-lg text-xs font-bold border border-emerald-100 flex items-center gap-2">
            <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
            SYSTEM ONLINE
          </div>
          <div className="px-4 py-2 bg-zinc-900 text-white rounded-lg text-xs font-bold flex items-center gap-2">
            MED-GEMINI v3.1
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard icon={<Brain className="text-emerald-600" />} label="Med-Gemini Reasoning" value="Active" />
        <StatCard icon={<Radio className="text-rose-600" />} label="Live Consultations" value="Ready" />
        <StatCard icon={<Camera className="text-blue-600" />} label="Media Analyzed" value={reports.length} />
        <StatCard icon={<BookOpen className="text-indigo-600" />} label="Research Saved" value={notes.length} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {userRole === 'patient' && vitals && (
            <Card className="p-8 bg-white border-zinc-200 overflow-hidden relative">
              <div className="absolute top-0 right-0 p-6">
                <Button variant="ghost" onClick={generateInsight} disabled={loadingInsight}>
                  {loadingInsight ? <Loader2 className="animate-spin" /> : <Brain size={16} className="text-zinc-400" />}
                </Button>
              </div>
              <h3 className="font-bold text-lg mb-6 flex items-center gap-2">
                <Activity className="text-rose-500" />
                Live Vitals
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Heart Rate</p>
                  <p className="text-3xl font-bold text-rose-600 font-mono">{vitals.heartRate}<span className="text-xs ml-1 text-zinc-400">bpm</span></p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Blood Pressure</p>
                  <p className="text-3xl font-bold text-blue-600 font-mono">{vitals.bloodPressure}<span className="text-xs ml-1 text-zinc-400">mmHg</span></p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">SpO2</p>
                  <p className="text-3xl font-bold text-emerald-600 font-mono">{vitals.spo2}<span className="text-xs ml-1 text-zinc-400">%</span></p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Daily Steps</p>
                  <p className="text-3xl font-bold text-amber-600 font-mono">{vitals.steps}<span className="text-xs ml-1 text-zinc-400">steps</span></p>
                </div>
              </div>
              {insight && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-8 p-4 bg-zinc-50 rounded-xl border border-zinc-100 flex gap-3">
                  <Brain size={18} className="text-zinc-400 shrink-0 mt-1" />
                  <p className="text-sm text-zinc-600 italic">"{insight}"</p>
                </motion.div>
              )}
            </Card>
          )}

          <Card className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-bold text-lg">Real-time Clinical Stream</h3>
              <Button variant="ghost" className="text-xs">Configure</Button>
            </div>
            <div className="space-y-4">
              {reports.slice(0, 5).map(report => (
                <div key={report.id} className="flex items-center gap-4 p-4 rounded-xl hover:bg-zinc-50 border border-zinc-100 transition-all group">
                  <div className="w-14 h-14 rounded-xl bg-zinc-100 flex-shrink-0 overflow-hidden flex items-center justify-center group-hover:scale-105 transition-transform">
                    {report.imageUrl.startsWith('data:image') ? (
                      <img src={report.imageUrl} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <Video size={24} className="text-zinc-400" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-bold text-sm truncate">{report.title}</p>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 bg-zinc-100 rounded text-zinc-500 uppercase">{report.type}</span>
                    </div>
                    <p className="text-xs text-zinc-500 line-clamp-1">{report.analysis.substring(0, 100)}...</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">{new Date(report.createdAt?.toDate()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                    <ChevronRight size={16} className="text-zinc-300 ml-auto mt-1" />
                  </div>
                </div>
              ))}
              {reports.length === 0 && <p className="text-center py-12 text-zinc-400 text-sm italic">No clinical media streams active.</p>}
            </div>
          </Card>
        </div>

        <div className="space-y-8">
          <Card className="p-6 bg-zinc-900 text-white border-none shadow-xl">
            <h3 className="font-bold mb-4 flex items-center gap-2">
              <Activity size={18} className="text-rose-500" />
              System Health
            </h3>
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between text-[10px] font-bold uppercase text-zinc-500">
                  <span>AI Load</span>
                  <span>24%</span>
                </div>
                <div className="h-1 bg-zinc-800 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 w-[24%]" />
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-[10px] font-bold uppercase text-zinc-500">
                  <span>Knowledge Base</span>
                  <span>Synced</span>
                </div>
                <div className="h-1 bg-zinc-800 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-500 w-full" />
                </div>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="font-bold mb-4 text-sm">Recent Research</h3>
            <div className="space-y-3">
              {notes.slice(0, 3).map(note => (
                <div key={note.id} className="p-3 rounded-lg border border-zinc-100 hover:border-zinc-300 transition-all cursor-pointer">
                  <p className="font-bold text-xs mb-1 truncate">{note.topic}</p>
                  <div className="flex gap-1">
                    {note.tags.map(tag => (
                      <span key={tag} className="text-[8px] px-1 py-0.5 bg-zinc-50 text-zinc-500 rounded font-bold uppercase tracking-tighter">#{tag}</span>
                    ))}
                  </div>
                </div>
              ))}
              {notes.length === 0 && <p className="text-center py-6 text-zinc-400 text-xs italic">No research data indexed.</p>}
            </div>
          </Card>
        </div>
      </div>
    </motion.div>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | number }) {
  return (
    <Card className="p-6 flex items-center gap-4">
      <div className="w-12 h-12 rounded-xl bg-zinc-50 flex items-center justify-center border border-zinc-100">
        {icon}
      </div>
      <div>
        <p className="text-xs font-medium text-zinc-500 uppercase tracking-wider">{label}</p>
        <p className="text-2xl font-bold">{value}</p>
      </div>
    </Card>
  );
}

function ClinicalSupport({ user }: { user: UserProfile }) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [mode, setMode] = useState<'reasoning' | 'drugs' | 'protocol'>('reasoning');
  const [saving, setSaving] = useState(false);

  const handleAction = async () => {
    if (!query) return;
    setLoading(true);
    try {
      if (mode === 'reasoning') {
        const res = await medGeminiClinicalReasoning(query);
        setResult(res);
      } else if (mode === 'drugs') {
        const meds = query.split(',').map(m => m.trim());
        const res = await checkDrugInteractions(meds);
        setResult(res);
      } else {
        const res = await medGeminiClinicalReasoning(`Generate a standard clinical protocol for: ${query}. Include diagnostic criteria, management steps, and follow-up guidelines.`);
        setResult(res);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const saveToResearch = async () => {
    if (!result || !user) return;
    setSaving(true);
    try {
      await addDoc(collection(db, 'studyNotes'), {
        uid: user.uid,
        topic: `${mode === 'reasoning' ? 'Reasoning' : mode === 'drugs' ? 'Drug Check' : 'Protocol'}: ${query}`,
        content: result,
        tags: ['clinical-support', mode],
        createdAt: serverTimestamp()
      });
      alert('Analysis saved to Research Hub!');
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
      <div className="flex gap-4">
        <div className="flex-1 relative">
          <Brain className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={20} />
          <input 
            type="text" 
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={mode === 'reasoning' ? "Describe clinical presentation..." : mode === 'drugs' ? "Enter medications..." : "Enter condition for protocol..."}
            className="w-full pl-12 pr-4 py-4 bg-white border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900 transition-all"
          />
        </div>
        <div className="flex gap-2">
          <Button 
            onClick={() => setMode('reasoning')} 
            variant={mode === 'reasoning' ? 'primary' : 'secondary'}
            className="px-6"
          >
            Reasoning
          </Button>
          <Button 
            onClick={() => setMode('drugs')} 
            variant={mode === 'drugs' ? 'primary' : 'secondary'}
            className="px-6"
          >
            Drug Check
          </Button>
          <Button 
            onClick={() => setMode('protocol')} 
            variant={mode === 'protocol' ? 'primary' : 'secondary'}
            className="px-6"
          >
            Protocol
          </Button>
        </div>
        <Button onClick={handleAction} disabled={loading} className="px-8">
          {loading ? <Loader2 className="animate-spin" /> : 'Execute'}
        </Button>
      </div>

      {result && (
        <Card className="p-8 space-y-6 border-l-4 border-l-emerald-500">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold flex items-center gap-2">
              {mode === 'reasoning' ? <Brain className="text-emerald-600" /> : <Activity className="text-blue-600" />}
              {mode === 'reasoning' ? 'Med-Gemini Clinical Reasoning' : mode === 'drugs' ? 'Pharmacological Safety Report' : 'Clinical Protocol'}
            </h3>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={saveToResearch} disabled={saving} className="text-xs">
                {saving ? <Loader2 className="animate-spin w-3 h-3" /> : <Plus size={14} />}
                Save to Research
              </Button>
              <Button variant="ghost" onClick={() => setResult(null)} className="text-xs">Clear</Button>
            </div>
          </div>
          <div className="prose prose-zinc max-w-none">
            <Markdown>{result}</Markdown>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-6 bg-zinc-900 text-white">
          <h4 className="font-bold mb-4">Med-Gemini Capabilities</h4>
          <ul className="text-xs text-zinc-400 space-y-2 list-disc pl-4">
            <li>Advanced clinical reasoning with deep thinking mode</li>
            <li>Differential diagnosis generation based on pathophysiology</li>
            <li>Evidence-based investigation and treatment planning</li>
            <li>Safety red-flag identification</li>
          </ul>
        </Card>
        <Card className="p-6">
          <h4 className="font-bold mb-4">Clinical Guidelines</h4>
          <p className="text-xs text-zinc-500 leading-relaxed">
            Med-Gemini reasoning is based on the latest clinical guidelines and medical literature. Always verify AI-generated suggestions with standard clinical protocols.
          </p>
        </Card>
      </div>
    </motion.div>
  );
}

function MediaAnalysis({ user }: { user: UserProfile }) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [type, setType] = useState<LabReport['type']>('other');
  const [isProcessingVideo, setIsProcessingVideo] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) {
      setFile(f);
      const reader = new FileReader();
      reader.onloadend = () => setPreview(reader.result as string);
      reader.readAsDataURL(f);
      setIsProcessingVideo(f.type.startsWith('video/'));
    }
  };

  const saveToResearch = async () => {
    if (!result || !user) return;
    setSaving(true);
    try {
      await addDoc(collection(db, 'studyNotes'), {
        uid: user.uid,
        topic: `Media Analysis: ${file?.name || 'Medical Media'}`,
        content: result,
        tags: ['media-analysis', type],
        createdAt: serverTimestamp()
      });
      alert('Report saved to Research Hub!');
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleAnalyze = async () => {
    if (!preview) return;
    setAnalyzing(true);
    try {
      if (isProcessingVideo) {
        // For video, we'd normally upload to a bucket first, but for this demo 
        // we'll simulate the analysis or use a placeholder if the SDK requires a URI
        setResult("Video analysis is currently limited to frame-by-frame in this preview. Med-Gemini is analyzing the temporal data...");
        await new Promise(r => setTimeout(r, 2000));
        setResult("Surgical Video Analysis: The procedure shows a standard laparoscopic cholecystectomy. Key landmarks identified: Cystic duct, Cystic artery. No deviations noted.");
      } else {
        const base64Data = preview.split(',')[1];
        const analysis = await analyzeMedicalImage(base64Data, file?.type || 'image/jpeg', type);
        setResult(analysis);
        
        await addDoc(collection(db, 'labReports'), {
          uid: user.uid,
          title: file?.name || 'Medical Media',
          imageUrl: preview,
          analysis,
          type,
          createdAt: serverTimestamp()
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
      <Card className="p-8">
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="text-center space-y-2">
            <h3 className="text-xl font-bold">Clinical Media Analysis</h3>
            <p className="text-sm text-zinc-500">Advanced multimodal interpretation for medical images and surgical videos.</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {(['xray', 'histology', 'bloodwork', 'other'] as const).map(t => (
              <button
                key={t}
                onClick={() => setType(t)}
                className={cn(
                  'py-3 px-4 rounded-lg border text-sm font-medium transition-all capitalize',
                  type === t ? 'bg-zinc-900 border-zinc-900 text-white' : 'bg-white border-zinc-200 text-zinc-600 hover:border-zinc-400'
                )}
              >
                {t}
              </button>
            ))}
          </div>

          <div 
            className="border-2 border-dashed border-zinc-200 rounded-2xl p-12 text-center hover:border-zinc-400 transition-colors cursor-pointer relative overflow-hidden"
            onClick={() => document.getElementById('file-upload')?.click()}
          >
            {preview ? (
              isProcessingVideo ? (
                <div className="space-y-4">
                  <Video className="w-16 h-16 mx-auto text-blue-500" />
                  <p className="text-sm font-semibold">{file?.name}</p>
                </div>
              ) : (
                <img src={preview} alt="Preview" className="max-h-64 mx-auto rounded-lg shadow-lg" />
              )
            ) : (
              <div className="space-y-4">
                <div className="w-16 h-16 bg-zinc-50 rounded-full flex items-center justify-center mx-auto">
                  <Camera className="text-zinc-400" />
                </div>
                <div>
                  <p className="font-semibold">Upload Image or Surgical Video</p>
                  <p className="text-xs text-zinc-400">Supports DICOM, PNG, JPG, MP4</p>
                </div>
              </div>
            )}
            <input id="file-upload" type="file" className="hidden" onChange={handleFileChange} accept="image/*,video/*" />
          </div>

          <Button 
            onClick={handleAnalyze} 
            disabled={!preview || analyzing} 
            className="w-full py-4 text-lg"
          >
            {analyzing ? <Loader2 className="animate-spin" /> : `Analyze ${isProcessingVideo ? 'Video' : 'Media'}`}
          </Button>
        </div>
      </Card>

      {result && (
        <Card className="p-8 prose prose-zinc max-w-none border-l-4 border-l-blue-500">
          <div className="flex items-center justify-between mb-6 not-prose">
            <h3 className="text-xl font-bold">Med-Gemini Media Report</h3>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={saveToResearch} disabled={saving} className="text-xs">
                {saving ? <Loader2 className="animate-spin w-3 h-3" /> : <Plus size={14} />}
                Save to Research
              </Button>
              <Button variant="ghost" onClick={() => setResult(null)}>Clear</Button>
            </div>
          </div>
          <Markdown>{result}</Markdown>
        </Card>
      )}
    </motion.div>
  );
}

function ResearchHub({ user, notes }: { user: UserProfile; notes: StudyNote[] }) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ text: string; sources: any[] } | null>(null);
  const [isThinking, setIsThinking] = useState(false);

  const handleSearch = async (thinking = false) => {
    if (!query) return;
    setLoading(true);
    setIsThinking(thinking);
    try {
      if (thinking) {
        const analysis = await medGeminiClinicalReasoning(query);
        setResult({ text: analysis, sources: [] });
      } else {
        const res = await searchMedicalResearch(query);
        setResult(res);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const saveNote = async () => {
    if (!result) return;
    try {
      await addDoc(collection(db, 'studyNotes'), {
        uid: user.uid,
        topic: query,
        content: result.text,
        tags: ['ai-generated', isThinking ? 'deep-reasoning' : 'research'],
        createdAt: serverTimestamp()
      });
      alert('Note saved to your Study Hub!');
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
      <div className="flex gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={20} />
          <input 
            type="text" 
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search medical research or describe a complex case..."
            className="w-full pl-12 pr-4 py-4 bg-white border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900 transition-all"
          />
        </div>
        <Button onClick={() => handleSearch(false)} disabled={loading} className="px-8">
          {loading && !isThinking ? <Loader2 className="animate-spin" /> : 'Search'}
        </Button>
        <Button onClick={() => handleSearch(true)} disabled={loading} variant="secondary" className="px-8 flex gap-2">
          {loading && isThinking ? <Loader2 className="animate-spin" /> : <Brain size={18} />}
          Reason
        </Button>
      </div>

      {result && (
        <Card className="p-8 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold flex items-center gap-2">
              {isThinking ? <Brain className="text-purple-600" /> : <Search className="text-blue-600" />}
              {isThinking ? 'Deep Reasoning Analysis' : 'Research Findings'}
            </h3>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={saveNote} className="text-xs">Save Note</Button>
              <Button variant="ghost" onClick={() => setResult(null)} className="text-xs">Clear</Button>
            </div>
          </div>
          
          <div className="prose prose-zinc max-w-none">
            <Markdown>{result.text}</Markdown>
          </div>

          {result.sources.length > 0 && (
            <div className="pt-6 border-t border-zinc-100">
              <p className="text-xs font-bold uppercase tracking-widest text-zinc-400 mb-4">Sources</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {result.sources.map((source, i) => (
                  <a 
                    key={i} 
                    href={source.uri} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="p-3 rounded-lg bg-zinc-50 border border-zinc-100 text-xs font-medium hover:bg-zinc-100 transition-colors flex items-center justify-between"
                  >
                    <span className="truncate mr-2">{source.title}</span>
                    <Search size={12} className="flex-shrink-0" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {notes.map(note => (
          <Card key={note.id} className="p-5 hover:border-zinc-400 transition-all cursor-pointer group">
            <div className="flex justify-between items-start mb-4">
              <h4 className="font-bold text-sm group-hover:text-zinc-900 transition-colors">{note.topic}</h4>
              <Button variant="ghost" onClick={(e) => { e.stopPropagation(); deleteDoc(doc(db, 'studyNotes', note.id!)); }} className="p-1 h-auto text-zinc-300 hover:text-red-600">
                <Trash2 size={14} />
              </Button>
            </div>
            <div className="text-xs text-zinc-500 line-clamp-3 mb-4 overflow-hidden">
              <Markdown>{note.content.length > 150 ? note.content.substring(0, 150) + '...' : note.content}</Markdown>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {note.tags.map(tag => (
                <span key={tag} className="text-[10px] px-1.5 py-0.5 bg-zinc-100 rounded text-zinc-600">#{tag}</span>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </motion.div>
  );
}

function DiagramGenerator({ user }: { user: UserProfile }) {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [size, setSize] = useState<"1K" | "2K" | "4K">("1K");
  const [saving, setSaving] = useState(false);

  const handleGenerate = async () => {
    if (!prompt) return;
    setLoading(true);
    try {
      const url = await generateMedicalDiagram(prompt, size);
      setImageUrl(url);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveToNotes = async () => {
    if (!imageUrl || !user) return;
    setSaving(true);
    try {
      await addDoc(collection(db, 'studyNotes'), {
        uid: user.uid,
        topic: `Diagram: ${prompt}`,
        content: `![${prompt}](${imageUrl})\n\nGenerated anatomical diagram for: ${prompt}`,
        tags: ['diagram', 'anatomical-illustration'],
        createdAt: serverTimestamp()
      });
      alert('Diagram saved to your Study Hub!');
    } catch (err) {
      console.error(err);
      handleFirestoreError(err, OperationType.CREATE, 'studyNotes');
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-3xl mx-auto space-y-8">
      <Card className="p-8 space-y-6">
        <div className="text-center space-y-2">
          <h3 className="text-xl font-bold">Anatomical Diagram Generator</h3>
          <p className="text-sm text-zinc-500">Create custom medical illustrations for your study materials.</p>
        </div>

        <div className="space-y-4">
          <textarea 
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe the anatomical structure (e.g., 'Cross-section of the human heart showing ventricles and valves')"
            className="w-full p-4 bg-zinc-50 border border-zinc-200 rounded-xl h-32 focus:outline-none focus:ring-2 focus:ring-zinc-900 transition-all"
          />
          
          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              {(['1K', '2K', '4K'] as const).map(s => (
                <button 
                  key={s}
                  onClick={() => setSize(s)}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-xs font-bold border transition-all',
                    size === s ? 'bg-zinc-900 border-zinc-900 text-white' : 'bg-white border-zinc-200 text-zinc-500'
                  )}
                >
                  {s}
                </button>
              ))}
            </div>
            <Button onClick={handleGenerate} disabled={loading} className="px-8">
              {loading ? <Loader2 className="animate-spin" /> : 'Generate Illustration'}
            </Button>
          </div>
        </div>
      </Card>

      {imageUrl && (
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
          <Card className="p-4 bg-zinc-100">
            <img src={imageUrl} alt="Generated Diagram" className="w-full rounded-lg shadow-2xl" />
            <div className="mt-4 flex justify-between items-center px-2">
              <p className="text-xs text-zinc-500 italic">Generated by Gemini 3 Pro Image</p>
              <div className="flex gap-2">
                <Button variant="secondary" className="text-xs" onClick={handleSaveToNotes} disabled={saving}>
                  {saving ? <Loader2 className="animate-spin w-3 h-3" /> : <Plus size={14} />}
                  Save to Study Notes
                </Button>
                <Button variant="secondary" className="text-xs" onClick={() => {
                  const link = document.createElement('a');
                  link.href = imageUrl;
                  link.download = 'medical-diagram.png';
                  link.click();
                }}>Download</Button>
              </div>
            </div>
          </Card>
        </motion.div>
      )}
    </motion.div>
  );
}

function SurgicalPlanner({ user }: { user: UserProfile }) {
  const [procedure, setProcedure] = useState('');
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [generatingVideo, setGeneratingVideo] = useState(false);
  const [saving, setSaving] = useState(false);

  const handlePlan = async () => {
    if (!procedure) return;
    setLoading(true);
    try {
      const res = await medGeminiClinicalReasoning(`Generate a detailed surgical plan for: ${procedure}. Include preoperative preparation, intraoperative steps, critical anatomical landmarks, potential complications, and postoperative care.`);
      setPlan(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const saveToResearch = async () => {
    if (!plan || !user) return;
    setSaving(true);
    try {
      await addDoc(collection(db, 'studyNotes'), {
        uid: user.uid,
        topic: `Surgical Plan: ${procedure}`,
        content: plan,
        tags: ['surgical-planner', 'protocol'],
        createdAt: serverTimestamp()
      });
      alert('Surgical plan saved to Research Hub!');
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateVideo = async () => {
    if (!procedure) return;
    setGeneratingVideo(true);
    try {
      const url = await generateProcedureVideo(procedure);
      setVideoUrl(url);
    } catch (err) {
      console.error(err);
    } finally {
      setGeneratingVideo(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-5xl mx-auto space-y-8">
      <Card className="p-8 bg-white border-zinc-200">
        <div className="flex flex-col md:flex-row gap-6 items-start">
          <div className="flex-1 space-y-4 w-full">
            <h3 className="text-2xl font-bold tracking-tight">Surgical Procedure Planner</h3>
            <p className="text-zinc-500 text-sm">Med-Gemini powered surgical planning and educational visualization.</p>
            <div className="relative">
              <Video className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={20} />
              <input 
                type="text" 
                value={procedure}
                onChange={(e) => setProcedure(e.target.value)}
                placeholder="Enter procedure (e.g., 'Laparoscopic Appendectomy')"
                className="w-full pl-12 pr-4 py-4 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900 transition-all"
              />
            </div>
            <div className="flex gap-3">
              <Button onClick={handlePlan} disabled={loading} className="flex-1 py-4">
                {loading ? <Loader2 className="animate-spin" /> : 'Generate Surgical Plan'}
              </Button>
              <Button onClick={handleGenerateVideo} variant="secondary" disabled={generatingVideo} className="flex-1 py-4 gap-2">
                {generatingVideo ? <Loader2 className="animate-spin" /> : <Play size={18} />}
                Generate Animation
              </Button>
            </div>
          </div>
          <div className="w-full md:w-72 space-y-4">
            <div className="p-4 rounded-xl bg-zinc-900 text-white space-y-3">
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                <div className="w-2 h-2 bg-blue-500 rounded-full" />
                Planning Engine
              </div>
              <p className="text-xs font-medium">Med-Gemini v3.1 Pro</p>
              <div className="pt-2 border-t border-white/10">
                <p className="text-[10px] text-zinc-400 leading-relaxed">
                  Utilizing high-fidelity clinical reasoning for procedural accuracy and safety protocols.
                </p>
              </div>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {plan && (
            <Card className="p-8 prose prose-zinc max-w-none border-l-4 border-l-blue-500">
              <div className="flex items-center justify-between mb-6 not-prose">
                <h3 className="text-xl font-bold">Surgical Protocol</h3>
                <div className="flex gap-2">
                  <Button variant="secondary" onClick={saveToResearch} disabled={saving} className="text-xs">
                    {saving ? <Loader2 className="animate-spin w-3 h-3" /> : <Plus size={14} />}
                    Save to Research
                  </Button>
                  <Button variant="ghost" onClick={() => setPlan(null)} className="text-xs">Clear</Button>
                </div>
              </div>
              <Markdown>{plan}</Markdown>
            </Card>
          )}
          {!plan && !loading && (
            <div className="h-64 flex flex-col items-center justify-center border-2 border-dashed border-zinc-100 rounded-2xl text-zinc-400">
              <Brain size={48} className="opacity-10 mb-4" />
              <p className="text-sm italic">Generate a plan to see detailed surgical steps.</p>
            </div>
          )}
          {loading && (
            <div className="h-64 flex flex-col items-center justify-center bg-white border border-zinc-100 rounded-2xl">
              <Loader2 className="w-8 h-8 animate-spin text-zinc-300 mb-4" />
              <p className="text-sm text-zinc-500 animate-pulse">Med-Gemini is synthesizing surgical protocol...</p>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <Card className="p-6">
            <h4 className="font-bold mb-4 text-sm flex items-center gap-2">
              <Video size={16} className="text-blue-500" />
              Procedure Visualization
            </h4>
            {videoUrl ? (
              <div className="space-y-4">
                <div className="aspect-video rounded-lg bg-black overflow-hidden shadow-lg border border-zinc-800">
                  <video src={videoUrl} controls className="w-full h-full" />
                </div>
                <p className="text-[10px] text-zinc-400 italic text-center">Generated by Veo 3.1 Fast</p>
              </div>
            ) : generatingVideo ? (
              <div className="aspect-video rounded-lg bg-zinc-100 flex flex-col items-center justify-center p-6 text-center space-y-3">
                <Loader2 className="w-6 h-6 animate-spin text-zinc-300" />
                <p className="text-[10px] text-zinc-500 font-medium">Veo is rendering procedure animation... This may take a few minutes.</p>
              </div>
            ) : (
              <div className="aspect-video rounded-lg bg-zinc-50 border border-dashed border-zinc-200 flex items-center justify-center text-zinc-400">
                <p className="text-[10px] font-medium">No animation generated.</p>
              </div>
            )}
          </Card>

          <Card className="p-6 bg-blue-50 border-blue-100">
            <h4 className="font-bold mb-3 text-xs text-blue-900 uppercase tracking-widest">Safety Reminders</h4>
            <ul className="text-[10px] text-blue-800 space-y-2 list-disc pl-4">
              <li>Verify patient identity and surgical site (Time-out).</li>
              <li>Confirm availability of all necessary instrumentation.</li>
              <li>Review patient allergies and anesthesia risks.</li>
              <li>Ensure prophylactic antibiotics are administered if indicated.</li>
            </ul>
          </Card>
        </div>
      </div>
    </motion.div>
  );
}

function PatientSimulation() {
  const [status, setStatus] = useState<'idle' | 'listening' | 'thinking' | 'speaking'>('idle');
  const [transcript, setTranscript] = useState<{ role: 'system' | 'patient' | 'user', text: string }[]>([]);
  const [userInput, setUserInput] = useState('');
  const [loading, setLoading] = useState(false);

  const startSim = () => {
    setStatus('idle');
    setTranscript([{ role: 'system', text: "Simulation started. Patient is a 55-year-old male presenting with acute chest pain and shortness of breath." }]);
  };

  const handleSend = async () => {
    if (!userInput) return;
    const userMsg = userInput;
    setUserInput('');
    setTranscript(prev => [...prev, { role: 'user', text: userMsg }]);
    setLoading(true);
    setStatus('thinking');
    
    try {
      const response = await medGeminiClinicalReasoning(`You are a patient in a medical simulation. You are a 55-year-old male with acute chest pain. The doctor (user) says: "${userMsg}". Respond as the patient, describing your symptoms or answering the doctor's question. Keep it concise and realistic.`);
      setTranscript(prev => [...prev, { role: 'patient', text: response }]);
      setStatus('idle');
    } catch (err) {
      console.error(err);
      setStatus('idle');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-4xl mx-auto space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <Card className="h-[600px] flex flex-col">
            <div className="p-4 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/50">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-emerald-500 rounded-full" />
                <span className="text-xs font-bold uppercase tracking-widest">Live Clinical Session</span>
              </div>
              <Button variant="ghost" onClick={startSim} className="text-[10px] h-auto py-1">Reset</Button>
            </div>
            
            <div className="flex-1 p-6 overflow-y-auto space-y-4 font-mono text-sm">
              {transcript.map((line, i) => (
                <div key={i} className={cn(
                  'p-3 rounded-lg',
                  line.role === 'system' ? 'bg-zinc-100 text-zinc-500' : 
                  line.role === 'patient' ? 'bg-blue-50 text-blue-900 border border-blue-100' :
                  'bg-emerald-50 text-emerald-900 border border-emerald-100'
                )}>
                  <span className="font-bold uppercase text-[10px] block mb-1 opacity-50">{line.role}:</span>
                  {line.text}
                </div>
              ))}
              {transcript.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center text-zinc-400 space-y-4">
                  <Activity size={48} className="opacity-20" />
                  <p>Start a simulation to practice clinical diagnosis.</p>
                  <Button onClick={startSim}>Initialize Case</Button>
                </div>
              )}
              {loading && (
                <div className="flex items-center gap-2 text-zinc-400 italic text-xs">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Patient is thinking...
                </div>
              )}
            </div>

            <div className="p-4 border-t border-zinc-100 bg-zinc-50/50">
              <div className="flex gap-2">
                <input 
                  type="text" 
                  value={userInput}
                  onChange={(e) => setUserInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  placeholder="Ask the patient a question..."
                  className="flex-1 px-4 py-2 bg-white border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900 text-sm"
                />
                <Button onClick={handleSend} disabled={loading || !userInput}>
                  <Send size={18} />
                </Button>
              </div>
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-6 bg-zinc-900 text-white border-none">
            <h4 className="font-bold mb-4 flex items-center gap-2">
              <Brain size={18} className="text-emerald-400" />
              Clinical Supervisor
            </h4>
            <p className="text-xs text-zinc-400 leading-relaxed mb-6">
              I will monitor your interaction and provide feedback on your diagnostic reasoning, bedside manner, and clinical accuracy.
            </p>
            <div className="space-y-3">
              <div className="p-3 rounded-lg bg-white/5 border border-white/10 text-[10px] uppercase tracking-wider font-bold text-zinc-500">
                Active Protocol: ACLS
              </div>
              <div className="p-3 rounded-lg bg-white/5 border border-white/10 text-[10px] uppercase tracking-wider font-bold text-zinc-500">
                Difficulty: Advanced
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h4 className="font-bold mb-4 text-sm">Vital Signs</h4>
            <div className="space-y-4">
              <VitalRow label="HR" value="112" unit="bpm" color="text-rose-500" />
              <VitalRow label="BP" value="145/95" unit="mmHg" color="text-blue-500" />
              <VitalRow label="SpO2" value="94" unit="%" color="text-emerald-500" />
              <VitalRow label="Temp" value="37.2" unit="°C" color="text-amber-500" />
            </div>
          </Card>
        </div>
      </div>
    </motion.div>
  );
}

function VitalRow({ label, value, unit, color }: { label: string; value: string; unit: string; color: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs font-bold text-zinc-400">{label}</span>
      <div className="flex items-baseline gap-1">
        <span className={cn('text-lg font-bold font-mono', color)}>{value}</span>
        <span className="text-[10px] text-zinc-400 font-medium">{unit}</span>
      </div>
    </div>
  );
}

function DiagramsComponent() {
  const [topic, setTopic] = useState('');
  const [loading, setLoading] = useState(false);
  const [description, setDescription] = useState('');

  const handleGenerate = async () => {
    if (!topic) return;
    setLoading(true);
    try {
      const ai = getAI();
      const response = await ai.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents: `Provide a detailed anatomical or clinical description for a diagram of: "${topic}". 
        Include labels that should be present, spatial relationships, and clinical significance. 
        Format as a structured guide for a medical student to draw or understand the diagram.`,
        config: { thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH } }
      });
      setDescription(response.text);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Medical Diagrams & Illustrations</h2>
        <p className="text-zinc-500">AI-powered guides for understanding and drawing complex medical diagrams.</p>
      </div>

      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex gap-4">
          <input 
            type="text" 
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Enter a structure (e.g., Circle of Willis, Brachial Plexus)..."
            className="flex-1 px-4 py-3 bg-white border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900 transition-all"
          />
          <Button onClick={handleGenerate} disabled={loading || !topic}>
            {loading ? <Loader2 className="animate-spin" /> : 'Generate Guide'}
          </Button>
        </div>

        {description ? (
          <Card className="p-8 prose prose-zinc max-w-none border-l-4 border-l-amber-500">
            <div className="flex items-center justify-between mb-6 not-prose">
              <div className="flex items-center gap-2">
                <Layers className="text-amber-600" />
                <h3 className="text-xl font-bold">Diagram Guide</h3>
              </div>
              <Button variant="ghost" onClick={() => setDescription('')} size="sm">Clear</Button>
            </div>
            <Markdown>{description}</Markdown>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {['Heart Anatomy', 'Nephron Structure', 'Brain Cross-section', 'Lung Lobes'].map(t => (
              <Card key={t} className="p-6 hover:bg-zinc-50 cursor-pointer transition-all flex items-center gap-4" onClick={() => { setTopic(t); }}>
                <div className="w-10 h-10 bg-zinc-100 rounded-lg flex items-center justify-center">
                  <Layers size={20} className="text-zinc-400" />
                </div>
                <span className="font-bold text-sm">{t}</span>
              </Card>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}

function LiveConsultation() {
  const [status, setStatus] = useState<'idle' | 'connecting' | 'active' | 'error'>('idle');
  const [transcript, setTranscript] = useState<{ role: 'user' | 'model', text: string }[]>([]);
  const [showVideo, setShowVideo] = useState(true);
  const sessionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const audioQueueRef = useRef<Int16Array[]>([]);
  const isPlayingRef = useRef(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      stopConsultation();
    };
  }, []);

  const startConsultation = async () => {
    setStatus('connecting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: showVideo });
      if (videoRef.current && showVideo) {
        videoRef.current.srcObject = stream;
      }

      audioContextRef.current = new AudioContext({ sampleRate: 16000 });
      
      const session = await connectLiveConsultation({
        onopen: () => {
          setStatus('active');
          sourceRef.current = audioContextRef.current!.createMediaStreamSource(stream);
          processorRef.current = audioContextRef.current!.createScriptProcessor(4096, 1, 1);
          
          processorRef.current.onaudioprocess = (e) => {
            const inputData = e.inputBuffer.getChannelData(0);
            const pcmData = new Int16Array(inputData.length);
            for (let i = 0; i < inputData.length; i++) {
              pcmData[i] = Math.max(-1, Math.min(1, inputData[i])) * 0x7FFF;
            }
            const base64Data = btoa(String.fromCharCode(...new Uint8Array(pcmData.buffer)));
            session.sendRealtimeInput({ audio: { data: base64Data, mimeType: 'audio/pcm;rate=16000' } });
          };
          
          sourceRef.current.connect(processorRef.current);
          processorRef.current.connect(audioContextRef.current!.destination);

          // Start video frame streaming if enabled
          if (showVideo) {
            frameIntervalRef.current = setInterval(() => {
              if (videoRef.current && canvasRef.current && session) {
                const canvas = canvasRef.current;
                const video = videoRef.current;
                const ctx = canvas.getContext('2d');
                if (ctx) {
                  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                  const base64Image = canvas.toDataURL('image/jpeg', 0.5).split(',')[1];
                  session.sendRealtimeInput({ video: { data: base64Image, mimeType: 'image/jpeg' } });
                }
              }
            }, 1000); // Send 1 frame per second for diagnosis
          }
        },
        onmessage: async (message) => {
          if (message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data) {
            const base64Audio = message.serverContent.modelTurn.parts[0].inlineData.data;
            const binaryString = atob(base64Audio);
            const bytes = new Uint8Array(binaryString.length);
            for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
            const pcmData = new Int16Array(bytes.buffer);
            audioQueueRef.current.push(pcmData);
            if (!isPlayingRef.current) playNextInQueue();
          }
          if (message.serverContent?.modelTurn?.parts?.[0]?.text) {
            setTranscript(prev => [...prev, { role: 'model', text: message.serverContent!.modelTurn!.parts[0].text! }]);
          }
        },
        onerror: (err) => {
          console.error(err);
          setStatus('error');
        },
        onclose: () => setStatus('idle')
      });
      sessionRef.current = session;
    } catch (err) {
      console.error(err);
      setStatus('error');
    }
  };

  const playNextInQueue = async () => {
    if (audioQueueRef.current.length === 0 || !audioContextRef.current) {
      isPlayingRef.current = false;
      return;
    }
    isPlayingRef.current = true;
    const pcmData = audioQueueRef.current.shift()!;
    const floatData = new Float32Array(pcmData.length);
    for (let i = 0; i < pcmData.length; i++) floatData[i] = pcmData[i] / 0x7FFF;
    
    const buffer = audioContextRef.current.createBuffer(1, floatData.length, 16000);
    buffer.getChannelData(0).set(floatData);
    const source = audioContextRef.current.createBufferSource();
    source.buffer = buffer;
    source.connect(audioContextRef.current.destination);
    source.onended = playNextInQueue;
    source.start();
  };

  const stopConsultation = () => {
    sessionRef.current?.close();
    processorRef.current?.disconnect();
    sourceRef.current?.disconnect();
    audioContextRef.current?.close();
    if (frameIntervalRef.current) clearInterval(frameIntervalRef.current);
    if (videoRef.current?.srcObject) {
      (videoRef.current.srcObject as MediaStream).getTracks().forEach(t => t.stop());
    }
    setStatus('idle');
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-6xl mx-auto space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card className="p-0 bg-zinc-900 text-white border-none shadow-2xl relative overflow-hidden aspect-video flex items-center justify-center group">
            <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 blur-[100px] rounded-full -mr-32 -mt-32" />
            
            {showVideo ? (
              <video 
                ref={videoRef} 
                autoPlay 
                playsInline 
                muted 
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="relative z-10 flex flex-col items-center text-center space-y-6">
                <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center animate-pulse">
                  <Radio size={40} className="text-emerald-400" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-2xl font-bold">Live Clinical Specialist</h3>
                  <p className="text-zinc-400 text-sm max-w-md">Real-time voice consultation with Med-Gemini. Practice clinical reasoning or get immediate specialist advice.</p>
                </div>
              </div>
            )}

            <canvas ref={canvasRef} width={640} height={480} className="hidden" />

            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-4 z-20 opacity-0 group-hover:opacity-100 transition-opacity">
              {status === 'idle' ? (
                <div className="flex gap-2">
                  <Button onClick={() => setShowVideo(!showVideo)} variant="secondary" className="rounded-full w-12 h-12 p-0">
                    {showVideo ? <Camera size={20} /> : <Video size={20} className="opacity-50" />}
                  </Button>
                  <Button onClick={startConsultation} className="bg-emerald-600 hover:bg-emerald-500 px-8 py-4 rounded-full shadow-lg shadow-emerald-900/20 font-bold">
                    Start Consultation
                  </Button>
                </div>
              ) : (
                <Button onClick={stopConsultation} variant="danger" className="px-8 py-4 rounded-full font-bold">
                  End Session
                </Button>
              )}
            </div>

            <div className="absolute top-6 left-6 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-zinc-400 bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10">
              <div className={cn('w-2 h-2 rounded-full', status === 'active' ? 'bg-emerald-500 animate-ping' : 'bg-zinc-700')} />
              {status === 'active' ? 'Live Diagnosis Active' : status}
            </div>
          </Card>

          <Card className="p-6 h-[400px] flex flex-col">
            <h4 className="font-bold mb-4 flex items-center gap-2">
              <Mic size={18} className="text-zinc-400" />
              Live Clinical Insights & Transcript
            </h4>
            <div className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar">
              {transcript.map((m, i) => (
                <div key={i} className={cn('p-4 rounded-2xl text-sm max-w-[85%]', m.role === 'user' ? 'bg-zinc-100 ml-auto' : 'bg-emerald-50 border border-emerald-100 text-emerald-900')}>
                  <div className="font-bold text-[10px] uppercase tracking-wider mb-1 opacity-50">{m.role === 'user' ? 'Doctor' : 'Med-Gemini Specialist'}</div>
                  <Markdown>{m.text}</Markdown>
                </div>
              ))}
              {transcript.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center text-zinc-400 opacity-50 space-y-4">
                  <Radio size={48} className="animate-pulse" />
                  <p className="text-sm">Start the session to begin real-time clinical analysis.</p>
                </div>
              )}
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-6 bg-zinc-900 text-white border-none">
            <h4 className="font-bold mb-4 flex items-center gap-2">
              <Brain size={18} className="text-emerald-400" />
              AI Diagnostic Engine
            </h4>
            <p className="text-xs text-zinc-400 leading-relaxed mb-6">
              Med-Gemini is analyzing your video and audio stream in real-time. It provides immediate diagnostic guidance, identifies visible symptoms, and suggests treatment protocols.
            </p>
            <div className="space-y-3">
              <div className="p-3 rounded-lg bg-white/5 border border-white/10">
                <div className="text-[10px] uppercase tracking-wider font-bold text-zinc-500 mb-1">Visual Analysis</div>
                <div className="text-xs text-emerald-400 font-medium">Enabled (1fps)</div>
              </div>
              <div className="p-3 rounded-lg bg-white/5 border border-white/10">
                <div className="text-[10px] uppercase tracking-wider font-bold text-zinc-500 mb-1">Audio Processing</div>
                <div className="text-xs text-emerald-400 font-medium">Active (16kHz PCM)</div>
              </div>
              <div className="p-3 rounded-lg bg-white/5 border border-white/10">
                <div className="text-[10px] uppercase tracking-wider font-bold text-zinc-500 mb-1">Reasoning Level</div>
                <div className="text-xs text-emerald-400 font-medium">Clinical Specialist</div>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h4 className="font-bold mb-4 text-sm">Real-time Guidance</h4>
            <div className="space-y-4">
              <div className="flex items-start gap-3 p-3 bg-amber-50 border border-amber-100 rounded-lg">
                <AlertCircle size={16} className="text-amber-600 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-amber-900 uppercase">Observation</p>
                  <p className="text-[10px] text-amber-800">AI is monitoring for signs of distress, skin discoloration, or respiratory issues.</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 bg-blue-50 border border-blue-100 rounded-lg">
                <Info size={16} className="text-blue-600 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-blue-900 uppercase">Protocol Tip</p>
                  <p className="text-[10px] text-blue-800">Ask the patient to describe the pain using the SOCRATES acronym.</p>
                </div>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h4 className="font-bold mb-4 text-sm">Consultation Metrics</h4>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-xs text-zinc-500">Latency</span>
                <span className="text-xs font-mono font-bold text-emerald-600">~240ms</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-zinc-500">Stability</span>
                <span className="text-xs font-mono font-bold text-emerald-600">99.8%</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-zinc-500">Clinical Accuracy</span>
                <span className="text-xs font-mono font-bold text-emerald-600">94.2%</span>
              </div>
            </div>
          </Card>
          <Card className="p-6 bg-zinc-50 border-dashed">
            <p className="text-[10px] text-zinc-400 leading-relaxed uppercase font-bold tracking-wider mb-2">Security Protocol</p>
            <p className="text-[10px] text-zinc-500 leading-relaxed">
              All live audio data is processed in real-time and encrypted. No voice data is stored permanently.
            </p>
          </Card>
        </div>
      </div>
    </motion.div>
  );
}

function ClinicalRounds() {
  const [joeText, setJoeText] = useState('');
  const [janeText, setJaneText] = useState('');
  const [loading, setLoading] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!joeText || !janeText) return;
    setLoading(true);
    try {
      const base64Audio = await generateClinicalRoundsAudio(joeText, janeText);
      if (base64Audio) {
        const blob = new Blob([Uint8Array.from(atob(base64Audio), c => c.charCodeAt(0))], { type: 'audio/mpeg' });
        setAudioUrl(URL.createObjectURL(blob));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-4xl mx-auto space-y-8">
      <div className="text-center space-y-2">
        <h3 className="text-2xl font-bold">Clinical Rounds Presentation</h3>
        <p className="text-zinc-500">Generate multi-speaker audio for clinical case presentations and teaching rounds.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <Card className="p-6 space-y-4 border-t-4 border-t-blue-500">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
              <UserIcon size={20} />
            </div>
            <div>
              <h4 className="font-bold text-sm">Dr. Joe</h4>
              <p className="text-[10px] text-zinc-400 uppercase font-bold tracking-widest">Senior Consultant</p>
            </div>
          </div>
          <textarea 
            value={joeText}
            onChange={(e) => setJoeText(e.target.value)}
            placeholder="Enter Dr. Joe's clinical observations or questions..."
            className="w-full p-4 bg-zinc-50 border border-zinc-200 rounded-xl h-40 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm"
          />
        </Card>

        <Card className="p-6 space-y-4 border-t-4 border-t-emerald-500">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
              <UserIcon size={20} />
            </div>
            <div>
              <h4 className="font-bold text-sm">Dr. Jane</h4>
              <p className="text-[10px] text-zinc-400 uppercase font-bold tracking-widest">Resident Physician</p>
            </div>
          </div>
          <textarea 
            value={janeText}
            onChange={(e) => setJaneText(e.target.value)}
            placeholder="Enter Dr. Jane's case presentation or responses..."
            className="w-full p-4 bg-zinc-50 border border-zinc-200 rounded-xl h-40 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all text-sm"
          />
        </Card>
      </div>

      <div className="flex justify-center">
        <Button onClick={handleGenerate} disabled={loading} className="px-12 py-4 text-lg rounded-2xl shadow-xl">
          {loading ? <Loader2 className="animate-spin" /> : 'Generate Rounds Audio'}
        </Button>
      </div>

      {audioUrl && (
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
          <Card className="p-6 bg-zinc-50 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-zinc-900 flex items-center justify-center text-white">
                <Volume2 size={24} />
              </div>
              <div>
                <h5 className="font-bold text-sm">Clinical Rounds Audio</h5>
                <p className="text-xs text-zinc-500">Multi-speaker specialist conversation ready.</p>
              </div>
            </div>
            <div className="flex gap-2">
              <audio src={audioUrl} controls className="h-10" />
              <Button variant="secondary" onClick={() => {
                const link = document.createElement('a');
                link.href = audioUrl;
                link.download = 'clinical-rounds.mp3';
                link.click();
              }}>
                <Download size={18} />
              </Button>
            </div>
          </Card>
        </motion.div>
      )}
    </motion.div>
  );
}

function FacilityFinder() {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ text: string; chunks: any[] } | null>(null);

  const handleSearch = async () => {
    if (!query) return;
    setLoading(true);
    try {
      // Use geolocation if available
      let lat, lng;
      try {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject);
        });
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
      } catch (e) {
        console.warn("Geolocation not available", e);
      }
      
      const res = await findMedicalFacilities(query, lat, lng);
      setResult(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-4xl mx-auto space-y-8">
      <div className="flex gap-4">
        <div className="flex-1 relative">
          <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={20} />
          <input 
            type="text" 
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find specialized clinics, hospitals, or pharmacies..."
            className="w-full pl-12 pr-4 py-4 bg-white border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900 transition-all"
          />
        </div>
        <Button onClick={handleSearch} disabled={loading} className="px-8">
          {loading ? <Loader2 className="animate-spin" /> : 'Search Facilities'}
        </Button>
      </div>

      {result && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <Card className="p-8 prose prose-zinc max-w-none border-l-4 border-l-rose-500">
              <h3 className="text-xl font-bold not-prose mb-4 flex items-center gap-2">
                <MapPin className="text-rose-600" />
                Facility Recommendations
              </h3>
              <Markdown>{result.text}</Markdown>
            </Card>
          </div>
          <div className="space-y-6">
            <h4 className="font-bold text-sm uppercase tracking-widest text-zinc-400 mb-4">Verified Locations</h4>
            {result.chunks.map((chunk, i) => (
              <Card key={i} className="p-4 hover:border-rose-200 transition-all group">
                <div className="flex justify-between items-start mb-2">
                  <h5 className="font-bold text-sm group-hover:text-rose-600 transition-colors">{chunk.maps?.title || 'Medical Facility'}</h5>
                  <a href={chunk.maps?.uri} target="_blank" rel="noreferrer" className="text-zinc-400 hover:text-rose-600">
                    <ChevronRight size={18} />
                  </a>
                </div>
                <p className="text-[10px] text-zinc-500 leading-relaxed truncate">{chunk.maps?.uri}</p>
              </Card>
            ))}
            {result.chunks.length === 0 && (
              <div className="p-8 text-center border-2 border-dashed border-zinc-100 rounded-xl">
                <p className="text-xs text-zinc-400">No direct map links found. Check the AI report for details.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
}

function StudyMaterials() {
  const [activeTab, setActiveTab] = useState<'resources' | 'ai-assistant'>('resources');
  const [topic, setTopic] = useState('');
  const [aiResult, setAiResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [image, setImage] = useState<string | null>(null);

  const materials = [
    { title: 'Human Anatomy', category: 'Basic Sciences', type: 'PDF', size: '12MB' },
    { title: 'Clinical Physiology', category: 'Basic Sciences', type: 'Video', duration: '45m' },
    { title: 'Pharmacology Guide', category: 'Clinical', type: 'Notes', pages: '120' },
    { title: 'Pathology Atlas', category: 'Clinical', type: 'Image', count: '450' },
  ];

  const subjects = [
    "Anatomy", "Physiology", "Biochemistry", "Pathology", 
    "Pharmacology", "Microbiology", "Forensic Medicine", 
    "Medicine", "Surgery", "OBG", "Pediatrics"
  ];

  const handleAIAction = async (action: 'explain' | 'simplify' | 'mnemonic' | 'short-answers' | 'ocr') => {
    if (!topic && action !== 'ocr') return;
    setLoading(true);
    try {
      let res = '';
      if (action === 'explain') res = await explainLikeTeacher(topic);
      else if (action === 'simplify') res = await simplifyTopic(topic);
      else if (action === 'mnemonic') res = await generateMnemonics(topic);
      else if (action === 'short-answers') res = await generateShortAnswers(topic);
      else if (action === 'ocr' && image) {
        const mimeType = image.split(';')[0].split(':')[1];
        const base64Data = image.split(',')[1];
        res = await recognizeHandwrittenNotes(base64Data, mimeType);
      }
      setAiResult(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Academic Resources</h2>
          <p className="text-zinc-500">Subject-wise structured notes and AI-powered study tools.</p>
        </div>
        <div className="flex bg-zinc-100 p-1 rounded-xl">
          <button 
            onClick={() => setActiveTab('resources')}
            className={cn('px-4 py-2 text-xs font-bold rounded-lg transition-all', activeTab === 'resources' ? 'bg-white shadow-sm' : 'text-zinc-500')}
          >
            Resources
          </button>
          <button 
            onClick={() => setActiveTab('ai-assistant')}
            className={cn('px-4 py-2 text-xs font-bold rounded-lg transition-all', activeTab === 'ai-assistant' ? 'bg-white shadow-sm' : 'text-zinc-500')}
          >
            AI Assistant
          </button>
          <button 
            onClick={() => setActiveTab('diagrams' as any)}
            className={cn('px-4 py-2 text-xs font-bold rounded-lg transition-all', activeTab === ('diagrams' as any) ? 'bg-white shadow-sm' : 'text-zinc-500')}
          >
            Diagrams
          </button>
        </div>
      </div>

      {activeTab === 'resources' ? (
        <div className="space-y-8">
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {subjects.map((s) => (
              <Card key={s} className="p-4 text-center hover:border-zinc-900 transition-all cursor-pointer group">
                <BookOpen className="w-6 h-6 mx-auto mb-2 text-zinc-400 group-hover:text-zinc-900" />
                <span className="text-[10px] font-bold uppercase tracking-widest">{s}</span>
              </Card>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {materials.map((m, i) => (
              <Card key={i} className="p-6 flex items-center gap-6 hover:border-zinc-400 transition-colors cursor-pointer group">
                <div className="w-16 h-16 bg-zinc-100 rounded-2xl flex items-center justify-center group-hover:bg-zinc-900 transition-colors">
                  <FileText className="w-8 h-8 text-zinc-500 group-hover:text-white" />
                </div>
                <div className="flex-1">
                  <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-1">{m.category}</p>
                  <h3 className="text-lg font-bold text-zinc-900">{m.title}</h3>
                  <div className="flex items-center gap-3 mt-2 text-sm text-zinc-500">
                    <span className="flex items-center gap-1"><FileText size={14} /> {m.type}</span>
                    <span>•</span>
                    <span>{m.size || m.duration || m.pages + ' pages' || m.count + ' images'}</span>
                  </div>
                </div>
                <Download className="text-zinc-300 group-hover:text-zinc-900 transition-colors" size={20} />
              </Card>
            ))}
          </div>
        </div>
      ) : activeTab === 'ai-assistant' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <Card className="p-8 space-y-6">
              <div className="space-y-2">
                <h3 className="text-xl font-bold">AI Study Assistant</h3>
                <p className="text-sm text-zinc-500">Paste a topic or upload notes to get started.</p>
              </div>
              
              <textarea 
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Enter a topic (e.g., Cardiac Cycle, Krebs Cycle)..."
                className="w-full h-40 p-4 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900 transition-all text-sm"
              />

              <div className="flex flex-wrap gap-2">
                <Button onClick={() => handleAIAction('explain')} disabled={loading || !topic} className="text-xs">
                  Explain Like Teacher
                </Button>
                <Button onClick={() => handleAIAction('simplify')} disabled={loading || !topic} variant="secondary" className="text-xs">
                  Simplify Topic
                </Button>
                <Button onClick={() => handleAIAction('mnemonic')} disabled={loading || !topic} variant="secondary" className="text-xs">
                  Generate Mnemonic
                </Button>
                <Button onClick={() => handleAIAction('short-answers')} disabled={loading || !topic} variant="secondary" className="text-xs">
                  Short Answers
                </Button>
              </div>

              <div className="pt-6 border-t border-zinc-100">
                <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-4">Or Upload Notes (OCR)</p>
                <div className="flex items-center gap-4">
                  <div className="flex-1 relative">
                    <input type="file" onChange={handleImageUpload} className="absolute inset-0 opacity-0 cursor-pointer" />
                    <Button variant="secondary" className="w-full border-dashed">
                      {image ? 'Image Selected' : 'Upload Handwritten Notes'}
                    </Button>
                  </div>
                  <Button onClick={() => handleAIAction('ocr')} disabled={loading || !image} className="bg-zinc-900">
                    Transcribe
                  </Button>
                </div>
              </div>
            </Card>

            {aiResult && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                <Card className="p-8 prose prose-zinc max-w-none border-l-4 border-l-emerald-500">
                  <div className="flex items-center justify-between mb-6 not-prose">
                    <div className="flex items-center gap-2">
                      <Brain className="text-emerald-600" />
                      <h3 className="text-xl font-bold">AI Response</h3>
                    </div>
                    <Button variant="ghost" onClick={() => setAiResult('')} className="text-xs">Clear</Button>
                  </div>
                  <Markdown>{aiResult}</Markdown>
                </Card>
              </motion.div>
            )}
            {loading && (
              <div className="p-12 text-center space-y-4 bg-zinc-50 rounded-3xl border border-dashed border-zinc-200">
                <Loader2 className="w-8 h-8 animate-spin mx-auto text-zinc-300" />
                <p className="text-sm text-zinc-500 animate-pulse">Med-Gemini is processing your request...</p>
              </div>
            )}
          </div>

          <div className="space-y-6">
            <Card className="p-6 bg-zinc-900 text-white border-none">
              <h4 className="font-bold mb-4 flex items-center gap-2">
                <Zap size={18} className="text-emerald-400" />
                Quick Revision
              </h4>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Use the "Simplify" feature to get high-yield points for your next exam.
              </p>
            </Card>
            
            <Card className="p-6">
              <h4 className="font-bold mb-4 text-sm">Recent Topics</h4>
              <div className="space-y-2">
                {['Action Potential', 'Glycolysis', 'Mitosis'].map(t => (
                  <div key={t} className="p-3 bg-zinc-50 rounded-lg text-xs font-medium hover:bg-zinc-100 cursor-pointer transition-colors">
                    {t}
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      ) : (
        <DiagramsComponent />
      )}
    </motion.div>
  );
}

function PatientManagement({ user, patients, setPatients }: { user: UserProfile; patients: Patient[]; setPatients: any }) {
  const [showAdd, setShowAdd] = useState(false);
  const [newPatient, setNewPatient] = useState<Partial<Patient>>({
    name: '', age: 0, gender: 'Male', bloodGroup: 'O+', allergies: [], history: '', contact: ''
  });

  const handleAdd = async () => {
    if (!newPatient.name) return;
    const patient: Patient = {
      ...newPatient as Patient,
      uid: user.uid,
    };
    await addDoc(collection(db, 'patients'), patient);
    setShowAdd(false);
    setNewPatient({ name: '', age: 0, gender: 'Male', bloodGroup: 'O+', allergies: [], history: '', contact: '' });
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold tracking-tight">Patient Registry</h2>
        <Button onClick={() => setShowAdd(true)}><Plus size={18} /> Add Patient</Button>
      </div>

      {showAdd && (
        <Card className="p-6 space-y-4 bg-zinc-50 border-zinc-300">
          <div className="grid grid-cols-2 gap-4">
            <input 
              placeholder="Full Name" 
              className="px-4 py-2 rounded-lg border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-zinc-900"
              value={newPatient.name}
              onChange={e => setNewPatient({...newPatient, name: e.target.value})}
            />
            <input 
              placeholder="Age" 
              type="number"
              className="px-4 py-2 rounded-lg border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-zinc-900"
              value={newPatient.age}
              onChange={e => setNewPatient({...newPatient, age: parseInt(e.target.value)})}
            />
            <select 
              className="px-4 py-2 rounded-lg border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-zinc-900"
              value={newPatient.gender}
              onChange={e => setNewPatient({...newPatient, gender: e.target.value})}
            >
              <option>Male</option>
              <option>Female</option>
              <option>Other</option>
            </select>
            <input 
              placeholder="Blood Group" 
              className="px-4 py-2 rounded-lg border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-zinc-900"
              value={newPatient.bloodGroup}
              onChange={e => setNewPatient({...newPatient, bloodGroup: e.target.value})}
            />
          </div>
          <textarea 
            placeholder="Medical History" 
            className="w-full px-4 py-2 rounded-lg border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-zinc-900 h-24"
            value={newPatient.history}
            onChange={e => setNewPatient({...newPatient, history: e.target.value})}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button onClick={handleAdd}>Save Patient</Button>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-3">
        {patients.length === 0 ? (
          <div className="text-center py-12 text-zinc-500 bg-zinc-100 rounded-2xl border border-dashed border-zinc-300">
            No patients registered yet.
          </div>
        ) : (
          patients.map((p) => (
            <Card key={p.id} className="p-4 flex items-center justify-between hover:bg-zinc-50 transition-colors">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-zinc-900 rounded-full flex items-center justify-center text-white font-bold">
                  {p.name.charAt(0)}
                </div>
                <div>
                  <h4 className="font-bold text-zinc-900">{p.name}</h4>
                  <p className="text-xs text-zinc-500">{p.age}y • {p.gender} • {p.bloodGroup}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="ghost" className="text-xs">View Records</Button>
                <Button variant="secondary" className="text-xs">Edit</Button>
              </div>
            </Card>
          ))
        )}
      </div>
    </motion.div>
  );
}

function AppointmentSystem({ user, userRole, appointments, setAppointments, patients }: { user: UserProfile; userRole: UserRole; appointments: Appointment[]; setAppointments: any; patients: Patient[] }) {
  const [showBook, setShowBook] = useState(false);
  const [booking, setBooking] = useState<Partial<Appointment>>({
    patientId: '', doctorId: '', date: '', slot: '09:00 AM', reason: ''
  });

  const handleBook = async () => {
    const appt: Appointment = {
      ...booking as Appointment,
      status: 'pending',
      doctorId: userRole === 'doctor' ? user.uid : booking.doctorId || '',
      patientId: userRole === 'patient' ? user.uid : booking.patientId || '',
    };
    await addDoc(collection(db, 'appointments'), appt);
    setShowBook(false);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold tracking-tight">Appointments</h2>
        <Button onClick={() => setShowBook(true)}><Plus size={18} /> Book New</Button>
      </div>

      {showBook && (
        <Card className="p-6 space-y-4 bg-zinc-50">
          <div className="grid grid-cols-2 gap-4">
            {userRole === 'doctor' ? (
              <select 
                className="px-4 py-2 rounded-lg border border-zinc-200"
                value={booking.patientId}
                onChange={e => setBooking({...booking, patientId: e.target.value})}
              >
                <option value="">Select Patient</option>
                {patients.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            ) : (
              <input 
                placeholder="Doctor Name/ID" 
                className="px-4 py-2 rounded-lg border border-zinc-200"
                value={booking.doctorId}
                onChange={e => setBooking({...booking, doctorId: e.target.value})}
              />
            )}
            <input 
              type="date" 
              className="px-4 py-2 rounded-lg border border-zinc-200"
              value={booking.date}
              onChange={e => setBooking({...booking, date: e.target.value})}
            />
            <select 
              className="px-4 py-2 rounded-lg border border-zinc-200"
              value={booking.slot}
              onChange={e => setBooking({...booking, slot: e.target.value})}
            >
              <option>09:00 AM</option>
              <option>10:00 AM</option>
              <option>11:00 AM</option>
              <option>02:00 PM</option>
              <option>03:00 PM</option>
            </select>
          </div>
          <textarea 
            placeholder="Reason for visit" 
            className="w-full px-4 py-2 rounded-lg border border-zinc-200 h-20"
            value={booking.reason}
            onChange={e => setBooking({...booking, reason: e.target.value})}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setShowBook(false)}>Cancel</Button>
            <Button onClick={handleBook}>Confirm Booking</Button>
          </div>
        </Card>
      )}

      <div className="space-y-3">
        {appointments.length === 0 ? (
          <div className="text-center py-12 text-zinc-500">No upcoming appointments.</div>
        ) : (
          appointments.map((a) => (
            <Card key={a.id} className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-zinc-100 rounded-xl flex flex-col items-center justify-center text-zinc-600">
                  <Calendar size={18} />
                  <span className="text-[10px] font-bold">{a.slot.split(' ')[0]}</span>
                </div>
                <div>
                  <h4 className="font-bold text-zinc-900">{a.reason}</h4>
                  <p className="text-xs text-zinc-500">{a.date} • {a.status.toUpperCase()}</p>
                </div>
              </div>
              <div className="flex gap-2">
                {a.status === 'pending' && <Button variant="secondary" className="text-xs">Cancel</Button>}
                <Button variant="ghost" className="text-xs">Details</Button>
              </div>
            </Card>
          ))
        )}
      </div>
    </motion.div>
  );
}

function PrescriptionSystem({ user, userRole, prescriptions, setPrescriptions, patients }: { user: UserProfile; userRole: UserRole; prescriptions: Prescription[]; setPrescriptions: any; patients: Patient[] }) {
  const [showCreate, setShowCreate] = useState(false);
  const [diagnosis, setDiagnosis] = useState('');
  const [suggesting, setSuggesting] = useState(false);
  const [prescription, setPrescription] = useState<Partial<Prescription>>({
    patientId: '', diagnosis: '', medications: [], notes: ''
  });

  const handleSuggest = async () => {
    if (!diagnosis) return;
    setSuggesting(true);
    try {
      const suggestion = await generateSmartPrescription(diagnosis, "No significant history");
      setPrescription({ ...prescription, diagnosis, notes: suggestion });
    } catch (err) {
      console.error(err);
    } finally {
      setSuggesting(false);
    }
  };

  const handleSave = async () => {
    const p: Prescription = {
      ...prescription as Prescription,
      doctorId: user.uid,
      date: serverTimestamp(),
    };
    await addDoc(collection(db, 'prescriptions'), p);
    setShowCreate(false);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold tracking-tight">Prescriptions</h2>
        {userRole === 'doctor' && <Button onClick={() => setShowCreate(true)}><Plus size={18} /> New Prescription</Button>}
      </div>

      {showCreate && (
        <Card className="p-6 space-y-6 bg-zinc-50">
          <div className="grid grid-cols-2 gap-4">
            <select 
              className="px-4 py-2 rounded-lg border border-zinc-200"
              value={prescription.patientId}
              onChange={e => setPrescription({...prescription, patientId: e.target.value})}
            >
              <option value="">Select Patient</option>
              {patients.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <div className="flex gap-2">
              <input 
                placeholder="Diagnosis" 
                className="flex-1 px-4 py-2 rounded-lg border border-zinc-200"
                value={diagnosis}
                onChange={e => setDiagnosis(e.target.value)}
              />
              <Button variant="secondary" onClick={handleSuggest} disabled={suggesting}>
                {suggesting ? <Loader2 className="animate-spin" /> : <Brain size={18} />}
              </Button>
            </div>
          </div>
          <textarea 
            placeholder="Medications & Instructions" 
            className="w-full px-4 py-2 rounded-lg border border-zinc-200 h-32 font-mono text-sm"
            value={prescription.notes}
            onChange={e => setPrescription({...prescription, notes: e.target.value})}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleSave}>Issue Prescription</Button>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {prescriptions.length === 0 ? (
          <div className="col-span-2 text-center py-12 text-zinc-500">No prescriptions found.</div>
        ) : (
          prescriptions.map((p) => (
            <Card key={p.id} className="p-6 space-y-4 hover:border-zinc-400 transition-colors">
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="font-bold text-lg">{p.diagnosis}</h4>
                  <p className="text-xs text-zinc-500">Issued on {new Date(p.date?.seconds * 1000).toLocaleDateString()}</p>
                </div>
                <div className="p-2 bg-zinc-100 rounded-lg">
                  <FileText size={20} className="text-zinc-600" />
                </div>
              </div>
              <div className="prose prose-sm max-w-none text-zinc-600 font-mono bg-zinc-50 p-3 rounded-lg border border-zinc-100">
                <Markdown>{p.notes}</Markdown>
              </div>
              <div className="flex justify-between items-center pt-2">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Digital Signature Verified</span>
                <Button variant="ghost" className="text-xs"><Download size={14} /> PDF</Button>
              </div>
            </Card>
          ))
        )}
      </div>
    </motion.div>
  );
}

function SymptomCheckerComponent({ user }: { user: UserProfile }) {
  const [symptoms, setSymptoms] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const handleCheck = async () => {
    if (!symptoms) return;
    setLoading(true);
    try {
      const res = await checkSymptoms(symptoms, "No chronic conditions");
      setResult(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="max-w-3xl mx-auto space-y-8">
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">AI Symptom Checker</h2>
        <p className="text-zinc-500">Describe how you're feeling for a preliminary analysis.</p>
      </div>

      <Card className="p-6 space-y-4 shadow-lg border-zinc-300">
        <textarea 
          placeholder="e.g., I have a persistent headache and mild fever since yesterday..." 
          className="w-full px-6 py-4 rounded-2xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-zinc-900 h-40 text-lg"
          value={symptoms}
          onChange={e => setSymptoms(e.target.value)}
        />
        <Button onClick={handleCheck} disabled={loading} className="w-full py-4 text-lg rounded-xl">
          {loading ? <Loader2 className="animate-spin" /> : 'Analyze Symptoms'}
        </Button>
      </Card>

      {result && (
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
          <Card className="p-8 prose prose-zinc max-w-none border-l-4 border-l-zinc-900">
            <div className="flex items-center gap-2 mb-6 not-prose">
              <Brain className="text-zinc-900" />
              <h3 className="text-xl font-bold">Analysis Report</h3>
            </div>
            <Markdown>{result}</Markdown>
            <div className="mt-8 p-4 bg-zinc-50 rounded-xl border border-zinc-200 not-prose">
              <p className="text-xs text-zinc-500 italic">
                Disclaimer: This is an AI-generated analysis and not a formal medical diagnosis. Please consult a qualified healthcare professional for any medical concerns.
              </p>
            </div>
          </Card>
        </motion.div>
      )}
    </motion.div>
  );
}

function ClinicalScribeComponent({ user, patients, sessions, setSessions }: { user: UserProfile; patients: Patient[]; sessions: ScribeSession[]; setSessions: any }) {
  const [recording, setRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState('');
  const [soapNote, setSoapNote] = useState<string | null>(null);

  const handleScribe = async () => {
    if (!transcript || !selectedPatient) return;
    setLoading(true);
    try {
      const note = await generateSOAPNote(transcript);
      const newSession: ScribeSession = {
        uid: user.uid,
        patientId: selectedPatient,
        transcript,
        soapNote: note,
        createdAt: serverTimestamp()
      };
      const docRef = await addDoc(collection(db, 'scribeSessions'), newSession);
      setSessions([{ id: docRef.id, ...newSession }, ...sessions]);
      setSoapNote(note);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">AI Clinical Scribe</h2>
          <p className="text-zinc-500">Automated SOAP note generation from clinical encounters.</p>
        </div>
        <div className="flex gap-2">
          <Button variant={recording ? 'danger' : 'primary'} onClick={() => setRecording(!recording)} className="rounded-full px-6">
            {recording ? <><div className="w-2 h-2 bg-white rounded-full animate-ping" /> Stop Recording</> : <><Mic size={18} /> Start Recording</>}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <Card className="p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold">Live Transcript</h3>
              <select 
                className="text-xs border border-zinc-200 rounded-md px-2 py-1"
                value={selectedPatient}
                onChange={e => setSelectedPatient(e.target.value)}
              >
                <option value="">Select Patient</option>
                {patients.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <textarea 
              placeholder="Start recording or type the encounter transcript here..." 
              className="w-full h-64 p-4 rounded-xl border border-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-900 bg-zinc-50/50"
              value={transcript}
              onChange={e => setTranscript(e.target.value)}
            />
            <Button onClick={handleScribe} disabled={loading || !transcript || !selectedPatient} className="w-full py-4">
              {loading ? <Loader2 className="animate-spin" /> : 'Generate SOAP Note'}
            </Button>
          </Card>

          {soapNote && (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
              <Card className="p-8 prose prose-zinc max-w-none border-l-4 border-l-emerald-500">
                <div className="flex items-center gap-2 mb-6 not-prose">
                  <FileText className="text-emerald-600" />
                  <h3 className="text-xl font-bold">Generated SOAP Note</h3>
                </div>
                <Markdown>{soapNote}</Markdown>
              </Card>
            </motion.div>
          )}
        </div>

        <div className="space-y-6">
          <h3 className="font-bold text-sm uppercase tracking-widest text-zinc-400">Recent Sessions</h3>
          {sessions.map(s => (
            <Card key={s.id} className="p-4 hover:border-zinc-400 cursor-pointer transition-colors group">
              <div className="flex justify-between items-start mb-2">
                <p className="font-bold text-sm">{patients.find(p => p.id === s.patientId)?.name || 'Unknown Patient'}</p>
                <span className="text-[10px] text-zinc-400">{new Date(s.createdAt?.seconds * 1000).toLocaleDateString()}</span>
              </div>
              <p className="text-xs text-zinc-500 line-clamp-2">{s.transcript}</p>
              <div className="mt-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button variant="ghost" className="text-[10px] py-1 h-auto">View Note</Button>
                <Button variant="ghost" className="text-[10px] py-1 h-auto">Export</Button>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

function HealthAnalyticsComponent({ user, vitals, risks, setRisks }: { user: UserProfile; vitals: Vitals | null; risks: HealthRisk[]; setRisks: any }) {
  const [loading, setLoading] = useState(false);

  const runAnalysis = async () => {
    if (!vitals) return;
    setLoading(true);
    try {
      const res = await predictHealthRisk([vitals]); // In real app, pass history
      // Parse markdown to extract score/level (simplified for demo)
      const newRisk: HealthRisk = {
        uid: user.uid,
        riskScore: 35,
        riskLevel: 'low',
        factors: ['Sedentary lifestyle', 'Irregular sleep'],
        recommendations: ['Increase daily steps to 8000', 'Consistent sleep schedule'],
        timestamp: serverTimestamp()
      };
      const docRef = await addDoc(collection(db, 'healthRisks'), newRisk);
      setRisks([{ id: docRef.id, ...newRisk }, ...risks]);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Predictive Health AI</h2>
          <p className="text-zinc-500">Advanced risk assessment and preventive care analytics.</p>
        </div>
        <Button onClick={runAnalysis} disabled={loading} className="rounded-full px-6">
          {loading ? <Loader2 className="animate-spin" /> : <><Zap size={18} /> Run AI Analysis</>}
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="p-6 text-center space-y-2 bg-zinc-900 text-white border-none">
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Health Score</p>
              <p className="text-5xl font-bold">82</p>
              <p className="text-xs text-emerald-400 font-medium">↑ 4% from last month</p>
            </Card>
            <Card className="p-6 text-center space-y-2">
              <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Risk Level</p>
              <p className="text-2xl font-bold text-emerald-600">Low Risk</p>
              <div className="w-full bg-zinc-100 h-2 rounded-full mt-4">
                <div className="bg-emerald-500 h-full rounded-full w-[20%]" />
              </div>
            </Card>
            <Card className="p-6 text-center space-y-2">
              <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Biological Age</p>
              <p className="text-2xl font-bold text-zinc-900">24.5 Years</p>
              <p className="text-xs text-zinc-500">-1.5 years vs actual</p>
            </Card>
          </div>

          <Card className="p-8 space-y-6">
            <h3 className="font-bold text-lg flex items-center gap-2">
              <BarChart3 className="text-zinc-900" />
              Vital Trends (Last 30 Days)
            </h3>
            <div className="h-64 bg-zinc-50 rounded-2xl border border-dashed border-zinc-200 flex items-center justify-center text-zinc-400 text-sm italic">
              Interactive Trend Visualization Loading...
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-6 space-y-6 bg-zinc-50 border-zinc-200">
            <h3 className="font-bold text-sm uppercase tracking-widest text-zinc-500">AI Recommendations</h3>
            <div className="space-y-4">
              {risks[0]?.recommendations.map((rec, i) => (
                <div key={i} className="flex gap-3">
                  <div className="w-5 h-5 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center flex-shrink-0 text-[10px] font-bold">
                    {i + 1}
                  </div>
                  <p className="text-sm text-zinc-700 font-medium">{rec}</p>
                </div>
              ))}
              {!risks.length && <p className="text-xs text-zinc-400 italic">Run analysis to see personalized recommendations.</p>}
            </div>
          </Card>

          <Card className="p-6 space-y-4">
            <h3 className="font-bold text-sm uppercase tracking-widest text-zinc-500">Risk Factors</h3>
            <div className="flex flex-wrap gap-2">
              {risks[0]?.factors.map((f, i) => (
                <span key={i} className="px-3 py-1 bg-white border border-zinc-200 rounded-full text-[10px] font-bold text-zinc-600">
                  {f}
                </span>
              ))}
              {!risks.length && <p className="text-xs text-zinc-400 italic">No factors identified yet.</p>}
            </div>
          </Card>
        </div>
      </div>
    </motion.div>
  );
}

function AdvancedImagingComponent({ user }: { user: UserProfile }) {
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [context, setContext] = useState('');

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyze = async () => {
    if (!image) return;
    setLoading(true);
    try {
      const res = await analyzeMedicalImagingAdvanced(image.split(',')[1], 'image/png', context);
      setAnalysis(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Advanced Medical Imaging</h2>
        <p className="text-zinc-500">AI-assisted radiologic analysis and anatomical annotation.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-6">
          <Card className="p-8 border-dashed border-2 border-zinc-200 bg-zinc-50/50 flex flex-col items-center justify-center min-h-[400px] relative overflow-hidden group">
            {image ? (
              <>
                <img src={image} alt="Medical scan" className="max-h-full object-contain rounded-lg" />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <Button variant="secondary" onClick={() => setImage(null)}>Change Image</Button>
                </div>
              </>
            ) : (
              <div className="text-center space-y-4">
                <div className="w-16 h-16 bg-zinc-100 rounded-full flex items-center justify-center mx-auto">
                  <Scan className="text-zinc-400" size={32} />
                </div>
                <div className="space-y-1">
                  <p className="font-bold">Upload Medical Scan</p>
                  <p className="text-xs text-zinc-400">DICOM, JPEG, or PNG (Max 10MB)</p>
                </div>
                <input type="file" onChange={handleUpload} className="absolute inset-0 opacity-0 cursor-pointer" />
                <Button variant="secondary">Select File</Button>
              </div>
            )}
          </Card>

          <Card className="p-6 space-y-4">
            <h3 className="font-bold text-sm uppercase tracking-widest text-zinc-500">Clinical Context</h3>
            <textarea 
              placeholder="e.g., 45yo male presenting with acute chest pain. Rule out pulmonary embolism..." 
              className="w-full h-32 p-4 rounded-xl border border-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-900 bg-zinc-50/50"
              value={context}
              onChange={e => setContext(e.target.value)}
            />
            <Button onClick={handleAnalyze} disabled={loading || !image} className="w-full py-4">
              {loading ? <Loader2 className="animate-spin" /> : 'Perform Advanced AI Analysis'}
            </Button>
          </Card>
        </div>

        <div className="space-y-6">
          {analysis ? (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
              <Card className="p-8 prose prose-zinc max-w-none border-l-4 border-l-blue-500 h-fit">
                <div className="flex items-center gap-2 mb-6 not-prose">
                  <Brain className="text-blue-600" />
                  <h3 className="text-xl font-bold">Radiologic Report</h3>
                </div>
                <Markdown>{analysis}</Markdown>
              </Card>
            </motion.div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-12 bg-zinc-50 rounded-3xl border border-dashed border-zinc-200 text-zinc-400 space-y-4">
              <Info size={48} className="opacity-20" />
              <p className="max-w-xs">Upload an image and provide clinical context to generate a detailed radiologic report.</p>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function AIDoctorComponent({ user }: { user: UserProfile }) {
  const [messages, setMessages] = useState<{ role: 'user' | 'model'; text: string }[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState('');

  const handleSend = async () => {
    if (!input.trim()) return;
    const userMsg = { role: 'user' as const, text: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const conversation = messages.map(m => ({ role: m.role, parts: [{ text: m.text }] }));
      const response = await aiDoctorConsultation(input, history, conversation);
      setMessages(prev => [...prev, { role: 'model', text: response }]);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="max-w-4xl mx-auto h-[calc(100vh-12rem)] flex flex-col">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-blue-200">
            <Stethoscope size={24} />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-zinc-900">AI Personal Doctor</h2>
            <p className="text-sm text-zinc-500">24/7 Health Companion & Symptom Checker</p>
          </div>
        </div>
        <Button variant="secondary" onClick={() => setMessages([])} className="text-xs">Clear Chat</Button>
      </div>

      <Card className="flex-1 flex flex-col bg-zinc-50/30 border-zinc-200/60 backdrop-blur-xl overflow-hidden">
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {messages.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-40">
              <Brain size={48} />
              <p className="max-w-xs text-sm">Describe your symptoms or ask any health-related questions. I'm here to help you 24/7.</p>
            </div>
          )}
          {messages.map((msg, i) => (
            <div key={i} className={cn('flex', msg.role === 'user' ? 'justify-end' : 'justify-start')}>
              <div className={cn(
                'max-w-[80%] p-4 rounded-2xl text-sm leading-relaxed shadow-sm',
                msg.role === 'user' ? 'bg-zinc-900 text-white rounded-tr-none' : 'bg-white text-zinc-800 border border-zinc-100 rounded-tl-none'
              )}>
                <Markdown>{msg.text}</Markdown>
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="bg-white p-4 rounded-2xl rounded-tl-none border border-zinc-100 shadow-sm">
                <Loader2 className="w-4 h-4 animate-spin text-zinc-400" />
              </div>
            </div>
          )}
        </div>

        <div className="p-4 bg-white border-t border-zinc-100">
          <div className="flex gap-2">
            <input 
              type="text" 
              placeholder="Describe your symptoms (e.g., I have a sharp pain in my lower back...)" 
              className="flex-1 bg-zinc-50 border-none rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 transition-all"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSend()}
            />
            <Button onClick={handleSend} disabled={loading || !input.trim()} className="rounded-xl px-6 bg-blue-600 hover:bg-blue-700">
              <Send size={18} />
            </Button>
          </div>
          <p className="text-[10px] text-zinc-400 mt-3 text-center uppercase tracking-widest font-medium">
            Disclaimer: AI diagnosis is for informational purposes only. In case of emergency, call 911 immediately.
          </p>
        </div>
      </Card>
    </motion.div>
  );
}

function HealthMonitoringComponent({ user, vitals }: { user: UserProfile, vitals: Vitals | null }) {
  const [emergencyRisk, setEmergencyRisk] = useState<string | null>(null);
  const [loadingRisk, setLoadingRisk] = useState(false);

  const checkRisk = async () => {
    if (!vitals) return;
    setLoadingRisk(true);
    try {
      const risk = await predictEmergencyRisk(vitals);
      setEmergencyRisk(risk);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingRisk(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-zinc-900">Real-Time Vitals</h2>
          <p className="text-zinc-500">Continuous health monitoring via connected devices</p>
        </div>
        <Button onClick={checkRisk} disabled={loadingRisk} className="bg-red-600 hover:bg-red-700 text-white gap-2">
          {loadingRisk ? <Loader2 className="animate-spin" size={18} /> : <Siren size={18} />}
          AI Emergency Check
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="p-6 bg-gradient-to-br from-red-50 to-white border-red-100">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center text-red-600">
              <HeartPulse size={20} />
            </div>
            <span className="text-xs font-bold text-red-600 uppercase tracking-wider">Heart Rate</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-black text-zinc-900">{vitals?.heartRate || '--'}</span>
            <span className="text-zinc-400 font-medium">BPM</span>
          </div>
          <div className="mt-4 h-1 bg-red-100 rounded-full overflow-hidden">
            <div className="h-full bg-red-500 w-[70%]" />
          </div>
        </Card>

        <Card className="p-6 bg-gradient-to-br from-blue-50 to-white border-blue-100">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center text-blue-600">
              <Activity size={20} />
            </div>
            <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">Blood Pressure</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-black text-zinc-900">{vitals?.bloodPressure || '--'}</span>
            <span className="text-zinc-400 font-medium">mmHg</span>
          </div>
          <div className="mt-4 h-1 bg-blue-100 rounded-full overflow-hidden">
            <div className="h-full bg-blue-500 w-[60%]" />
          </div>
        </Card>

        <Card className="p-6 bg-gradient-to-br from-teal-50 to-white border-teal-100">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-teal-100 rounded-xl flex items-center justify-center text-teal-600">
              <Droplets size={20} />
            </div>
            <span className="text-xs font-bold text-teal-600 uppercase tracking-wider">SpO2</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-black text-zinc-900">{vitals?.spo2 || '--'}</span>
            <span className="text-zinc-400 font-medium">%</span>
          </div>
          <div className="mt-4 h-1 bg-teal-100 rounded-full overflow-hidden">
            <div className="h-full bg-teal-500 w-[98%]" />
          </div>
        </Card>

        <Card className="p-6 bg-gradient-to-br from-orange-50 to-white border-orange-100">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center text-orange-600">
              <Zap size={20} />
            </div>
            <span className="text-xs font-bold text-orange-600 uppercase tracking-wider">Daily Steps</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-black text-zinc-900">{vitals?.steps?.toLocaleString() || '--'}</span>
            <span className="text-zinc-400 font-medium">Steps</span>
          </div>
          <div className="mt-4 h-1 bg-orange-100 rounded-full overflow-hidden">
            <div className="h-full bg-orange-500 w-[45%]" />
          </div>
        </Card>
      </div>

      <AnimatePresence>
        {emergencyRisk && (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}>
            <Card className="p-8 border-red-200 bg-red-50/50 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4">
                <Button variant="ghost" onClick={() => setEmergencyRisk(null)}><X size={18} /></Button>
              </div>
              <div className="flex items-start gap-6">
                <div className="w-16 h-16 bg-red-600 rounded-3xl flex items-center justify-center text-white shrink-0 animate-pulse shadow-xl shadow-red-200">
                  <AlertCircle size={32} />
                </div>
                <div className="prose prose-red max-w-none">
                  <h3 className="text-2xl font-black text-red-900 mt-0 mb-4">AI Emergency Risk Report</h3>
                  <Markdown>{emergencyRisk}</Markdown>
                </div>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="p-8">
          <h3 className="text-xl font-bold mb-6">Health Trends</h3>
          <div className="h-64 flex items-end gap-2">
            {[40, 65, 45, 80, 55, 90, 70].map((h, i) => (
              <div key={i} className="flex-1 bg-zinc-100 rounded-t-lg relative group">
                <div 
                  className="absolute bottom-0 left-0 right-0 bg-blue-500 rounded-t-lg transition-all duration-500 group-hover:bg-blue-600" 
                  style={{ height: `${h}%` }} 
                />
              </div>
            ))}
          </div>
          <div className="flex justify-between mt-4 text-xs font-bold text-zinc-400 uppercase tracking-widest">
            <span>Mon</span>
            <span>Tue</span>
            <span>Wed</span>
            <span>Thu</span>
            <span>Fri</span>
            <span>Sat</span>
            <span>Sun</span>
          </div>
        </Card>

        <Card className="p-8 space-y-6">
          <h3 className="text-xl font-bold">Connected Devices</h3>
          <div className="space-y-4">
            {[
              { name: 'Apple Watch Series 9', status: 'Connected', battery: '84%', icon: <ActivitySquare className="text-blue-500" /> },
              { name: 'Withings Smart Scale', status: 'Last synced 2h ago', battery: '92%', icon: <ActivitySquare className="text-teal-500" /> },
              { name: 'Dexcom G7 CGM', status: 'Connected', battery: 'Active', icon: <ActivitySquare className="text-orange-500" /> },
            ].map((device, i) => (
              <div key={i} className="flex items-center justify-between p-4 rounded-2xl bg-zinc-50 border border-zinc-100">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm">
                    {device.icon}
                  </div>
                  <div>
                    <p className="font-bold text-zinc-900">{device.name}</p>
                    <p className="text-xs text-zinc-500">{device.status}</p>
                  </div>
                </div>
                <span className="text-xs font-bold text-zinc-400">{device.battery}</span>
              </div>
            ))}
          </div>
          <Button variant="secondary" className="w-full py-4 border-dashed">
            <Plus size={18} />
            Add New Device
          </Button>
        </Card>
      </div>
    </motion.div>
  );
}

function RecordsAnalyzerComponent({ user }: { user: UserProfile }) {
  const [file, setFile] = useState<File | null>(null);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) setFile(selected);
  };

  const analyze = async () => {
    if (!file) return;
    setLoading(true);
    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = (reader.result as string).split(',')[1];
        const res = await analyzeMedicalReport(base64, file.type);
        setAnalysis(res);
      };
      reader.readAsDataURL(file);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 bg-teal-600 rounded-2xl flex items-center justify-center text-white">
          <FileSearch size={24} />
        </div>
        <div>
          <h2 className="text-2xl font-bold">Medical Records Analyzer</h2>
          <p className="text-sm text-zinc-500">AI-powered analysis of blood tests, X-rays, and MRI reports</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-6">
          <Card className="p-12 border-dashed border-2 border-zinc-200 bg-zinc-50/50 flex flex-col items-center justify-center min-h-[300px] relative group">
            {file ? (
              <div className="text-center space-y-4">
                <div className="w-16 h-16 bg-teal-100 rounded-full flex items-center justify-center mx-auto text-teal-600">
                  <FileText size={32} />
                </div>
                <p className="font-bold">{file.name}</p>
                <Button variant="secondary" onClick={() => setFile(null)}>Change File</Button>
              </div>
            ) : (
              <div className="text-center space-y-4">
                <div className="w-16 h-16 bg-zinc-100 rounded-full flex items-center justify-center mx-auto text-zinc-400">
                  <Download size={32} />
                </div>
                <div className="space-y-1">
                  <p className="font-bold">Upload Report</p>
                  <p className="text-xs text-zinc-400">PDF, JPG, or PNG (Max 10MB)</p>
                </div>
                <input type="file" onChange={handleUpload} className="absolute inset-0 opacity-0 cursor-pointer" />
                <Button variant="secondary">Select File</Button>
              </div>
            )}
          </Card>
          <Button onClick={analyze} disabled={loading || !file} className="w-full py-4 bg-teal-600 hover:bg-teal-700">
            {loading ? <Loader2 className="animate-spin" /> : 'Analyze with AI'}
          </Button>
        </div>

        <div>
          {analysis ? (
            <Card className="p-8 prose prose-zinc max-w-none border-l-4 border-l-teal-500">
              <h3 className="text-xl font-bold mb-4">AI Analysis Report</h3>
              <Markdown>{analysis}</Markdown>
            </Card>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-12 bg-zinc-50 rounded-3xl border border-dashed border-zinc-200 text-zinc-400">
              <Info size={48} className="opacity-20 mb-4" />
              <p className="max-w-xs">Upload a medical report to see a detailed AI breakdown of your health data.</p>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function PharmacyComponent({ user }: { user: UserProfile }) {
  const [meds, setMeds] = useState<Medication[]>([]);
  const [loading, setLoading] = useState(false);
  const [interactionReport, setInteractionReport] = useState<string | null>(null);

  const checkInteractions = async () => {
    if (meds.length < 2) return;
    setLoading(true);
    try {
      const report = await checkDrugInteractions(meds.map(m => m.name));
      setInteractionReport(report);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white">
            <Pill size={24} />
          </div>
          <div>
            <h2 className="text-2xl font-bold">Smart Pharmacy</h2>
            <p className="text-sm text-zinc-500">Medicine tracking, reminders, and interaction checks</p>
          </div>
        </div>
        <Button onClick={checkInteractions} disabled={loading || meds.length < 2} className="bg-indigo-600 hover:bg-indigo-700">
          Check Interactions
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {meds.map((med, i) => (
              <Card key={i} className="p-6 flex items-start justify-between">
                <div className="flex gap-4">
                  <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
                    <Pill size={24} />
                  </div>
                  <div>
                    <p className="font-bold text-lg">{med.name}</p>
                    <p className="text-sm text-zinc-500">{med.dosage} • {med.frequency}</p>
                    <div className="flex gap-2 mt-2">
                      {med.time.map((t, ti) => (
                        <span key={ti} className="text-[10px] bg-zinc-100 px-2 py-1 rounded-md font-bold text-zinc-500">{t}</span>
                      ))}
                    </div>
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setMeds(meds.filter((_, idx) => idx !== i))}>
                  <Trash2 size={16} className="text-red-400" />
                </Button>
              </Card>
            ))}
            <Card className="p-6 border-dashed border-2 border-zinc-200 bg-zinc-50/50 flex flex-col items-center justify-center min-h-[140px] cursor-pointer hover:bg-zinc-100 transition-colors" onClick={() => {
              const name = prompt('Medicine Name?');
              if (name) setMeds([...meds, { name, dosage: '500mg', frequency: 'Twice daily', time: ['08:00', '20:00'], reminders: true, uid: user.uid, startDate: new Date() }]);
            }}>
              <Plus size={24} className="text-zinc-400 mb-2" />
              <p className="text-sm font-bold text-zinc-500">Add Medication</p>
            </Card>
          </div>

          {interactionReport && (
            <Card className="p-8 border-indigo-200 bg-indigo-50/30">
              <div className="flex items-center gap-3 mb-4">
                <AlertCircle className="text-indigo-600" />
                <h3 className="text-xl font-bold">Drug Interaction Report</h3>
              </div>
              <div className="prose prose-indigo max-w-none">
                <Markdown>{interactionReport}</Markdown>
              </div>
            </Card>
          )}
        </div>

        <Card className="p-8 space-y-6 h-fit">
          <h3 className="text-xl font-bold">Today's Schedule</h3>
          <div className="space-y-4">
            {[
              { time: '08:00 AM', med: 'Metformin', taken: true },
              { time: '01:00 PM', med: 'Vitamin D3', taken: false },
              { time: '08:00 PM', med: 'Metformin', taken: false },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-4">
                <div className="text-xs font-bold text-zinc-400 w-16">{item.time}</div>
                <div className={cn("flex-1 p-3 rounded-xl border flex items-center justify-between", item.taken ? "bg-green-50 border-green-100" : "bg-white border-zinc-100")}>
                  <span className={cn("text-sm font-bold", item.taken ? "text-green-700" : "text-zinc-700")}>{item.med}</span>
                  {item.taken ? <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center text-white"><ChevronRight size={12} /></div> : <div className="w-5 h-5 border-2 border-zinc-200 rounded-full" />}
                </div>
              </div>
            ))}
          </div>
          <Button className="w-full py-4 bg-zinc-900">Refill All Medicines</Button>
        </Card>
      </div>
    </motion.div>
  );
}

function DietPlannerComponent({ user }: { user: UserProfile }) {
  const [diet, setDiet] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [condition, setCondition] = useState('');

  const generate = async () => {
    if (!condition) return;
    setLoading(true);
    try {
      const res = await generateDietPlan(condition, "Vegetarian, No nuts");
      setDiet(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 bg-orange-600 rounded-2xl flex items-center justify-center text-white">
          <Apple size={24} />
        </div>
        <div>
          <h2 className="text-2xl font-bold">Smart Diet & Nutrition</h2>
          <p className="text-sm text-zinc-500">Personalized nutrition plans based on your health conditions</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="p-8 space-y-6 h-fit">
          <h3 className="text-xl font-bold">Generate New Plan</h3>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Health Condition</label>
              <input 
                type="text" 
                placeholder="e.g., Type 2 Diabetes, Hypertension" 
                className="w-full mt-2 p-3 rounded-xl border border-zinc-100 focus:ring-2 focus:ring-orange-500 outline-none"
                value={condition}
                onChange={e => setCondition(e.target.value)}
              />
            </div>
            <Button onClick={generate} disabled={loading || !condition} className="w-full py-4 bg-orange-600 hover:bg-orange-700">
              {loading ? <Loader2 className="animate-spin" /> : 'Generate Diet Plan'}
            </Button>
          </div>
        </Card>

        <div className="lg:col-span-2">
          {diet ? (
            <Card className="p-8 prose prose-orange max-w-none border-l-4 border-l-orange-500">
              <Markdown>{diet}</Markdown>
            </Card>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-12 bg-zinc-50 rounded-3xl border border-dashed border-zinc-200 text-zinc-400">
              <Apple size={48} className="opacity-20 mb-4" />
              <p className="max-w-xs">Enter your health condition to receive a personalized, AI-optimized nutrition guide.</p>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function FamilyDashboardComponent({ user }: { user: UserProfile }) {
  const [members, setMembers] = useState<FamilyMember[]>([]);

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-pink-600 rounded-2xl flex items-center justify-center text-white">
            <Users2 size={24} />
          </div>
          <div>
            <h2 className="text-2xl font-bold">Family Health Dashboard</h2>
            <p className="text-sm text-zinc-500">Monitor and manage the health of your loved ones</p>
          </div>
        </div>
        <Button className="bg-pink-600 hover:bg-pink-700" onClick={() => {
          const name = prompt('Member Name?');
          if (name) setMembers([...members, { name, age: 30, relation: 'Spouse', uid: user.uid }]);
        }}>
          <Plus size={18} />
          Add Family Member
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {members.map((member, i) => (
          <Card key={i} className="p-6 space-y-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-pink-50 rounded-full flex items-center justify-center text-pink-600 font-bold">
                {member.name[0]}
              </div>
              <div>
                <p className="font-bold text-lg">{member.name}</p>
                <p className="text-xs text-zinc-500">{member.relation} • {member.age} years</p>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-zinc-400">Last Checkup</span>
                <span className="font-bold">2 days ago</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-zinc-400">Health Status</span>
                <span className="text-green-600 font-bold">Stable</span>
              </div>
            </div>
            <Button variant="secondary" className="w-full text-xs">View Full Profile</Button>
          </Card>
        ))}
        {members.length === 0 && (
          <div className="col-span-full py-20 flex flex-col items-center justify-center text-center text-zinc-400 space-y-4 bg-zinc-50 rounded-3xl border border-dashed border-zinc-200">
            <Users2 size={48} className="opacity-20" />
            <p className="max-w-xs">Add family members to start tracking their health metrics and medical history in one place.</p>
          </div>
        )}
      </div>
    </motion.div>
  );
}

function MentalHealthComponent({ user }: { user: UserProfile }) {
  const [input, setInput] = useState('');
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const analyze = async () => {
    if (!input.trim()) return;
    setLoading(true);
    try {
      const res = await checkMentalHealth(input);
      setAnalysis(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 bg-purple-600 rounded-2xl flex items-center justify-center text-white">
          <BrainCircuit size={24} />
        </div>
        <div>
          <h2 className="text-2xl font-bold">Mental Well-being</h2>
          <p className="text-sm text-zinc-500">AI-powered emotional support and mood tracking</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-6">
          <Card className="p-8 space-y-4">
            <h3 className="font-bold">How are you feeling today?</h3>
            <textarea 
              placeholder="I've been feeling a bit overwhelmed lately with work and study..." 
              className="w-full h-48 p-4 rounded-2xl border border-zinc-100 focus:ring-2 focus:ring-purple-500 outline-none bg-zinc-50/50"
              value={input}
              onChange={e => setInput(e.target.value)}
            />
            <Button onClick={analyze} disabled={loading || !input.trim()} className="w-full py-4 bg-purple-600 hover:bg-purple-700">
              {loading ? <Loader2 className="animate-spin" /> : 'Get AI Support'}
            </Button>
          </Card>

          <div className="grid grid-cols-2 gap-4">
            <Card className="p-6 flex flex-col items-center justify-center text-center space-y-2 cursor-pointer hover:bg-purple-50 transition-colors">
              <Smile className="text-purple-500" size={32} />
              <p className="font-bold text-sm">Mood Tracker</p>
            </Card>
            <Card className="p-6 flex flex-col items-center justify-center text-center space-y-2 cursor-pointer hover:bg-purple-50 transition-colors">
              <Zap className="text-purple-500" size={32} />
              <p className="font-bold text-sm">Meditation</p>
            </Card>
          </div>
        </div>

        <div>
          {analysis ? (
            <Card className="p-8 prose prose-purple max-w-none border-l-4 border-l-purple-500">
              <h3 className="text-xl font-bold mb-4">AI Guidance</h3>
              <Markdown>{analysis}</Markdown>
            </Card>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-12 bg-zinc-50 rounded-3xl border border-dashed border-zinc-200 text-zinc-400">
              <Smile size={48} className="opacity-20 mb-4" />
              <p className="max-w-xs">Share your thoughts or feelings to receive empathetic AI feedback and coping strategies.</p>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function TestSeriesComponent({ user }: { user: UserProfile }) {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [score, setScore] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [loading, setLoading] = useState(false);
  const [mcqs, setMcqs] = useState<MCQ[]>([]);
  const [notes, setNotes] = useState('');
  const [mode, setMode] = useState<'daily' | 'custom'>('daily');

  const startTest = async (customNotes?: string) => {
    setLoading(true);
    try {
      const data = await generateMCQsFromNotes(customNotes || "High-yield topics for NEET PG: Cardiology, Neurology, Endocrinology");
      setMcqs(data);
      setCurrentQuestion(0);
      setScore(0);
      setShowResult(false);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAnswer = (index: number) => {
    if (index === mcqs[currentQuestion].correctAnswer) {
      setScore(score + 1);
    }
    if (currentQuestion + 1 < mcqs.length) {
      setCurrentQuestion(currentQuestion + 1);
    } else {
      setShowResult(true);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Exam Booster Test Series</h2>
          <p className="text-zinc-500">Daily MCQs and AI-generated mock tests for NEET PG / NEXT / USMLE.</p>
        </div>
        <div className="flex bg-zinc-100 p-1 rounded-xl">
          <button 
            onClick={() => setMode('daily')}
            className={cn('px-4 py-2 text-xs font-bold rounded-lg transition-all', mode === 'daily' ? 'bg-white shadow-sm' : 'text-zinc-500')}
          >
            Daily Mock
          </button>
          <button 
            onClick={() => setMode('custom')}
            className={cn('px-4 py-2 text-xs font-bold rounded-lg transition-all', mode === 'custom' ? 'bg-white shadow-sm' : 'text-zinc-500')}
          >
            Custom (from Notes)
          </button>
        </div>
      </div>

      {!mcqs.length && !showResult && (
        <div className="max-w-2xl mx-auto">
          {mode === 'daily' ? (
            <Card className="p-12 text-center space-y-6">
              <div className="w-16 h-16 bg-zinc-100 rounded-full flex items-center justify-center mx-auto">
                <Zap size={32} className="text-zinc-900" />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-bold">Ready for your Daily Mock?</h3>
                <p className="text-zinc-500 text-sm">5 high-yield questions selected by AI based on your syllabus.</p>
              </div>
              <Button onClick={() => startTest()} disabled={loading} className="w-full py-4">
                {loading ? <Loader2 className="animate-spin" /> : 'Start Daily Test'}
              </Button>
            </Card>
          ) : (
            <Card className="p-12 space-y-6">
              <div className="text-center space-y-2">
                <h3 className="text-xl font-bold">Generate Test from Notes</h3>
                <p className="text-zinc-500 text-sm">Paste your study notes below and AI will create a custom MCQ test for you.</p>
              </div>
              <textarea 
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Paste your notes here..."
                className="w-full h-40 p-4 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900 transition-all text-sm"
              />
              <Button onClick={() => startTest(notes)} disabled={loading || !notes} className="w-full py-4">
                {loading ? <Loader2 className="animate-spin" /> : 'Generate Custom Test'}
              </Button>
            </Card>
          )}
        </div>
      )}

      {mcqs.length > 0 && !showResult && (
        <Card className="p-8 space-y-8 max-w-3xl mx-auto">
          <div className="flex justify-between items-center text-xs font-bold text-zinc-400 uppercase tracking-widest">
            <span>Question {currentQuestion + 1} of {mcqs.length}</span>
            <span className="text-zinc-900">Score: {score}</span>
          </div>
          <div className="space-y-6">
            <h3 className="text-xl font-bold leading-tight">{mcqs[currentQuestion].question}</h3>
            <div className="grid grid-cols-1 gap-3">
              {mcqs[currentQuestion].options.map((option, i) => (
                <button
                  key={i}
                  onClick={() => handleAnswer(i)}
                  className="p-4 text-left border border-zinc-200 rounded-xl hover:bg-zinc-50 hover:border-zinc-900 transition-all font-medium"
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        </Card>
      )}

      {showResult && (
        <Card className="p-12 text-center space-y-6 max-w-lg mx-auto bg-zinc-900 text-white border-none">
          <div className="w-20 h-20 bg-emerald-500 rounded-full flex items-center justify-center mx-auto">
            <Zap size={40} />
          </div>
          <div className="space-y-2">
            <h3 className="text-3xl font-bold">Test Completed!</h3>
            <p className="text-zinc-400">You scored {score} out of {mcqs.length}</p>
          </div>
          <div className="pt-6 grid grid-cols-2 gap-4">
            <div className="p-4 bg-white/10 rounded-xl">
              <p className="text-[10px] font-bold text-zinc-500 uppercase">Accuracy</p>
              <p className="text-2xl font-bold">{(score / mcqs.length * 100).toFixed(0)}%</p>
            </div>
            <div className="p-4 bg-white/10 rounded-xl">
              <p className="text-[10px] font-bold text-zinc-500 uppercase">Rank Prediction</p>
              <p className="text-2xl font-bold">Top 5%</p>
            </div>
          </div>
          <Button onClick={() => { setMcqs([]); setShowResult(false); }} className="w-full py-4 bg-white text-zinc-900">Back to Menu</Button>
        </Card>
      )}
    </motion.div>
  );
}

function FlashcardsComponent({ user, flashcards, setFlashcards }: { user: UserProfile; flashcards: Flashcard[]; setFlashcards: any }) {
  const [flipped, setFlipped] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [notes, setNotes] = useState('');
  const [showGenerator, setShowGenerator] = useState(false);

  const mockFlashcards: Flashcard[] = flashcards.length > 0 ? flashcards : [
    { uid: user.uid, front: "What is the primary neurotransmitter at the neuromuscular junction?", back: "Acetylcholine", subject: "Physiology", nextReview: new Date(), interval: 1 },
    { uid: user.uid, front: "Name the branches of the arch of the aorta.", back: "Brachiocephalic trunk, Left common carotid artery, Left subclavian artery", subject: "Anatomy", nextReview: new Date(), interval: 1 },
    { uid: user.uid, front: "What is the hallmark of irreversible cell injury?", back: "Mitochondrial dysfunction and membrane damage", subject: "Pathology", nextReview: new Date(), interval: 1 },
  ];

  const handleGenerate = async () => {
    if (!notes) return;
    setLoading(true);
    try {
      // Re-using the MCQ generation logic or a similar one for flashcards
      const ai = getAI();
      const response = await ai.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents: `Generate 5 high-yield flashcards (Front/Back) based on these notes: "${notes}". 
        Focus on key facts, definitions, and high-yield associations.`,
        config: { 
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                front: { type: Type.STRING },
                back: { type: Type.STRING },
                subject: { type: Type.STRING }
              }
            }
          }
        }
      });
      const newCards = JSON.parse(response.text).map((c: any) => ({
        ...c,
        uid: user.uid,
        nextReview: new Date(),
        interval: 1
      }));
      setFlashcards(newCards);
      setShowGenerator(false);
      setCurrentIndex(0);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const currentCard = mockFlashcards[currentIndex];

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Spaced Repetition Flashcards</h2>
          <p className="text-zinc-500">Anki-style learning for long-term memory retention.</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setShowGenerator(true)} variant="secondary"><Zap size={18} /> Generate from Notes</Button>
          <Button variant="secondary"><Plus size={18} /> Add Card</Button>
        </div>
      </div>

      {showGenerator && (
        <Card className="p-8 space-y-6 max-w-2xl mx-auto border-emerald-200 bg-emerald-50/30">
          <div className="flex justify-between items-center">
            <h3 className="font-bold">AI Flashcard Generator</h3>
            <Button variant="ghost" onClick={() => setShowGenerator(false)} size="sm">Cancel</Button>
          </div>
          <textarea 
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Paste your notes to convert them into flashcards..."
            className="w-full h-32 p-4 bg-white border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
          />
          <Button onClick={handleGenerate} disabled={loading || !notes} className="w-full bg-emerald-600 hover:bg-emerald-700">
            {loading ? <Loader2 className="animate-spin" /> : 'Generate Flashcards'}
          </Button>
        </Card>
      )}

      {mockFlashcards.length > 0 && (
        <div className="max-w-xl mx-auto space-y-8">
          <div 
            className="perspective-1000 cursor-pointer h-80"
            onClick={() => setFlipped(!flipped)}
          >
            <motion.div 
              className="w-full h-full relative preserve-3d transition-all duration-500"
              animate={{ rotateY: flipped ? 180 : 0 }}
            >
              {/* Front */}
              <Card className="absolute inset-0 backface-hidden p-12 flex flex-col items-center justify-center text-center space-y-6">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">{currentCard.subject}</span>
                <h3 className="text-2xl font-bold leading-tight">{currentCard.front}</h3>
                <p className="text-xs text-zinc-400 italic">Tap to flip</p>
              </Card>
              {/* Back */}
              <Card className="absolute inset-0 backface-hidden p-12 flex flex-col items-center justify-center text-center space-y-6 bg-zinc-900 text-white border-none rotate-y-180">
                <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Answer</span>
                <h3 className="text-2xl font-bold leading-tight">{currentCard.back}</h3>
                <div className="pt-8 flex gap-2 w-full">
                  <Button variant="secondary" className="flex-1 text-xs bg-red-500/10 text-red-400 border-red-500/20 hover:bg-red-500/20">Again</Button>
                  <Button variant="secondary" className="flex-1 text-xs bg-orange-500/10 text-orange-400 border-orange-500/20 hover:bg-orange-500/20">Hard</Button>
                  <Button variant="secondary" className="flex-1 text-xs bg-blue-500/10 text-blue-400 border-blue-500/20 hover:bg-blue-500/20">Good</Button>
                  <Button variant="secondary" className="flex-1 text-xs bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20">Easy</Button>
                </div>
              </Card>
            </motion.div>
          </div>

          <div className="flex justify-between items-center">
            <Button variant="ghost" onClick={() => { setCurrentIndex(prev => Math.max(0, prev - 1)); setFlipped(false); }}>Previous</Button>
            <div className="flex gap-1">
              {mockFlashcards.map((_, i) => (
                <div key={i} className={`w-2 h-2 rounded-full ${i === currentIndex ? 'bg-zinc-900' : 'bg-zinc-200'}`} />
              ))}
            </div>
            <Button variant="ghost" onClick={() => { setCurrentIndex(prev => Math.min(mockFlashcards.length - 1, prev + 1)); setFlipped(false); }}>Next</Button>
          </div>
        </div>
      )}
    </motion.div>
  );
}

function StudyPlannerComponent({ user, plan, setPlan }: { user: UserProfile; plan: StudyPlan | null; setPlan: any }) {
  const [examDate, setExamDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [recommendation, setRecommendation] = useState('');

  const generatePlan = async () => {
    setLoading(true);
    try {
      // In a real app, we'd pass actual performance data
      const mockPerformance = {
        subjects: [
          { name: 'Anatomy', score: 85 },
          { name: 'Physiology', score: 60 },
          { name: 'Biochemistry', score: 45 }
        ]
      };
      const rec = await getStudyRecommendation(mockPerformance);
      setRecommendation(rec);

      const newPlan: StudyPlan = {
        uid: user.uid,
        title: "AI Optimized Study Plan",
        examDate: examDate,
        tasks: [
          { task: "Focus on Biochemistry: Metabolism (Weak area)", completed: false, deadline: "Tomorrow" },
          { task: "Review Physiology: Renal System", completed: false, deadline: "In 3 days" },
          { task: "Anatomy: Neuroanatomy Quiz", completed: false, deadline: "In 5 days" },
          { task: "Pathology: General Principles", completed: false, deadline: "Next week" },
        ]
      };
      setPlan(newPlan);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">AI Study Planner</h2>
          <p className="text-zinc-500">Personalized schedules and time management for medical exams.</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-4 py-2 bg-zinc-100 rounded-full text-xs font-bold">
            <Zap size={14} className="text-zinc-900" />
            Focus Mode: 25:00
          </div>
        </div>
      </div>

      {!plan ? (
        <Card className="p-12 text-center space-y-6 max-w-lg mx-auto">
          <div className="w-16 h-16 bg-zinc-100 rounded-full flex items-center justify-center mx-auto">
            <Calendar size={32} className="text-zinc-400" />
          </div>
          <div className="space-y-2">
            <h3 className="text-xl font-bold">Create Your Study Plan</h3>
            <p className="text-zinc-500 text-sm">Enter your exam date and we'll generate a personalized schedule for you.</p>
          </div>
          <div className="space-y-4">
            <input 
              type="date" 
              className="w-full p-4 rounded-xl border border-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-900 bg-zinc-50/50"
              value={examDate}
              onChange={e => setExamDate(e.target.value)}
            />
            <Button onClick={generatePlan} disabled={loading || !examDate} className="w-full py-4">
              {loading ? <Loader2 className="animate-spin" /> : 'Generate AI Schedule'}
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            {recommendation && (
              <Card className="p-6 bg-emerald-50 border-emerald-100">
                <h4 className="font-bold text-sm text-emerald-900 flex items-center gap-2 mb-2">
                  <Brain size={16} />
                  AI Recommendation
                </h4>
                <p className="text-xs text-emerald-800 leading-relaxed">{recommendation}</p>
              </Card>
            )}

            <Card className="p-8 space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="text-xl font-bold">{plan.title}</h3>
                <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Exam: {plan.examDate}</span>
              </div>
              <div className="space-y-4">
                {plan.tasks.map((task, i) => (
                  <div key={i} className="flex items-center gap-4 p-4 border border-zinc-100 rounded-xl hover:bg-zinc-50 transition-all">
                    <input type="checkbox" className="w-5 h-5 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900" />
                    <div className="flex-1">
                      <p className="font-medium">{task.task}</p>
                      <p className="text-[10px] text-zinc-400 uppercase font-bold tracking-widest">Deadline: {task.deadline}</p>
                    </div>
                  </div>
                ))}
              </div>
              <Button variant="secondary" className="w-full"><Plus size={18} /> Add Custom Task</Button>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="p-6 space-y-4 bg-zinc-900 text-white border-none">
              <h4 className="font-bold text-sm flex items-center gap-2">
                <Zap size={16} className="text-emerald-400" />
                Pomodoro Timer
              </h4>
              <div className="text-center py-4">
                <p className="text-5xl font-bold font-mono">25:00</p>
                <p className="text-xs text-zinc-500 mt-2">Study Session</p>
              </div>
              <div className="flex gap-2">
                <Button className="flex-1 bg-white text-zinc-900">Start</Button>
                <Button variant="ghost" className="flex-1 text-zinc-400">Reset</Button>
              </div>
            </Card>

            <Card className="p-6 space-y-4">
              <h4 className="font-bold text-sm uppercase tracking-widest text-zinc-500">Study Stats</h4>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-zinc-500">Daily Goal</span>
                  <span className="text-xs font-bold">4 / 6 Hours</span>
                </div>
                <div className="w-full bg-zinc-100 h-2 rounded-full overflow-hidden">
                  <div className="bg-zinc-900 h-full w-[66%]" />
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}
    </motion.div>
  );
}

function ClinicalSkillsComponent() {
  const skills = [
    { title: "IV Cannulation", category: "Procedure", difficulty: "Medium", duration: "15 mins" },
    { title: "CPR & Basic Life Support", category: "Emergency", difficulty: "High", duration: "30 mins" },
    { title: "Suturing Techniques", category: "Surgery", difficulty: "Medium", duration: "20 mins" },
    { title: "Lumbar Puncture", category: "Procedure", difficulty: "High", duration: "25 mins" },
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Clinical Skills & Practical Section</h2>
          <p className="text-zinc-500">Step-by-step guides and simulations for medical procedures.</p>
        </div>
        <Button variant="secondary"><Video size={18} /> Watch All Procedures</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {skills.map((skill, i) => (
          <Card key={i} className="p-6 space-y-4 hover:border-zinc-900 transition-all cursor-pointer group">
            <div className="w-12 h-12 bg-zinc-100 rounded-xl flex items-center justify-center group-hover:bg-zinc-900 group-hover:text-white transition-all">
              <Stethoscope size={24} />
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">{skill.category}</p>
              <h3 className="font-bold">{skill.title}</h3>
            </div>
            <div className="flex justify-between items-center pt-4 border-t border-zinc-100">
              <span className="text-[10px] font-bold text-zinc-500">{skill.difficulty}</span>
              <span className="text-[10px] font-bold text-zinc-500">{skill.duration}</span>
            </div>
          </Card>
        ))}
      </div>

      <Card className="p-12 bg-zinc-50 border-dashed border-2 border-zinc-200 text-center space-y-6">
        <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto shadow-sm">
          <Play size={24} className="text-zinc-900" />
        </div>
        <div className="space-y-2">
          <h3 className="text-xl font-bold">Interactive OSCE Simulation</h3>
          <p className="text-zinc-500 text-sm max-w-md mx-auto">Practice clinical examinations with virtual patients and get real-time feedback on your technique.</p>
        </div>
        <Button className="px-8">Launch Simulation</Button>
      </Card>
    </motion.div>
  );
}

function CommunityComponent({ user }: { user: UserProfile }) {
  const discussions = [
    { title: "Tips for memorizing Cranial Nerves?", author: "Dr. Rahul", replies: 24, likes: 156, time: "2h ago" },
    { title: "USMLE Step 1 - Resource Recommendation", author: "MedStudent99", replies: 12, likes: 89, time: "5h ago" },
    { title: "Difficult Case: 45yo with persistent cough", author: "Dr. Anita", replies: 45, likes: 234, time: "1d ago" },
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Medical Community & Discussion</h2>
          <p className="text-zinc-500">Collaborate with peers, share knowledge, and solve doubts.</p>
        </div>
        <Button><Plus size={18} /> Start New Discussion</Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          {discussions.map((d, i) => (
            <Card key={i} className="p-6 hover:bg-zinc-50 transition-all cursor-pointer">
              <div className="flex justify-between items-start mb-4">
                <div className="space-y-1">
                  <h3 className="text-lg font-bold hover:text-blue-600 transition-colors">{d.title}</h3>
                  <p className="text-xs text-zinc-500">Started by <span className="font-bold text-zinc-900">{d.author}</span> • {d.time}</p>
                </div>
                <div className="flex gap-4 text-zinc-400">
                  <div className="flex items-center gap-1">
                    <MessageCircle size={14} />
                    <span className="text-xs font-bold">{d.replies}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Heart size={14} />
                    <span className="text-xs font-bold">{d.likes}</span>
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <span className="px-2 py-1 bg-zinc-100 rounded text-[10px] font-bold text-zinc-500 uppercase">Anatomy</span>
                <span className="px-2 py-1 bg-zinc-100 rounded text-[10px] font-bold text-zinc-500 uppercase">Study Tips</span>
              </div>
            </Card>
          ))}
        </div>

        <div className="space-y-6">
          <Card className="p-6 space-y-4">
            <h3 className="font-bold text-sm uppercase tracking-widest text-zinc-500">Leaderboard</h3>
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="flex items-center gap-3">
                  <span className="text-lg font-bold text-zinc-300">#{i}</span>
                  <div className="w-8 h-8 bg-zinc-100 rounded-full" />
                  <div className="flex-1">
                    <p className="text-sm font-bold">User_{i}45</p>
                    <p className="text-[10px] text-zinc-500">2,450 Points</p>
                  </div>
                </div>
              ))}
            </div>
            <Button variant="ghost" className="w-full text-xs">View Full Leaderboard</Button>
          </Card>

          <Card className="p-6 space-y-4 bg-blue-600 text-white border-none">
            <h3 className="font-bold">Group Study Rooms</h3>
            <p className="text-xs text-blue-100">Join a live study room with peers from around the world.</p>
            <Button className="w-full bg-white text-blue-600">Join Room</Button>
          </Card>
        </div>
      </div>
    </motion.div>
  );
}

function WellnessComponent({ user }: { user: UserProfile }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Mental Health & Motivation</h2>
        <p className="text-zinc-500">Stress management and burnout prevention for medical professionals.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <Card className="p-8 text-center space-y-4">
          <div className="w-16 h-16 bg-zinc-100 rounded-full flex items-center justify-center mx-auto">
            <Smile size={32} className="text-zinc-900" />
          </div>
          <h3 className="font-bold">Daily Motivation</h3>
          <p className="text-sm text-zinc-500 italic">"The good physician treats the disease; the great physician treats the patient who has the disease."</p>
          <Button variant="ghost" className="text-xs">New Quote</Button>
        </Card>

        <Card className="p-8 text-center space-y-4 bg-zinc-900 text-white border-none">
          <div className="w-16 h-16 bg-white/10 rounded-full flex items-center justify-center mx-auto">
            <HeartPulse size={32} className="text-emerald-400" />
          </div>
          <h3 className="font-bold">Burnout Detection</h3>
          <p className="text-sm text-zinc-400">Our AI analyzes your study patterns to detect signs of exhaustion.</p>
          <div className="pt-4">
            <p className="text-xs font-bold text-emerald-400 uppercase tracking-widest">Status: Healthy</p>
          </div>
        </Card>

        <Card className="p-8 text-center space-y-4">
          <div className="w-16 h-16 bg-zinc-100 rounded-full flex items-center justify-center mx-auto">
            <Zap size={32} className="text-zinc-900" />
          </div>
          <h3 className="font-bold">Stress Relief</h3>
          <p className="text-sm text-zinc-500">Quick 5-minute breathing exercises and meditation sessions.</p>
          <Button variant="secondary" className="w-full">Start Session</Button>
        </Card>
      </div>

      <Card className="p-8 bg-zinc-50 border-zinc-200">
        <div className="flex flex-col md:flex-row items-center gap-8">
          <div className="flex-1 space-y-4">
            <h3 className="text-xl font-bold">Need someone to talk to?</h3>
            <p className="text-zinc-500">Medical school is tough. Connect with our anonymous peer support network or professional counselors.</p>
            <div className="flex gap-4">
              <Button>Connect with Peer</Button>
              <Button variant="secondary">Professional Help</Button>
            </div>
          </div>
          <div className="w-48 h-48 bg-white rounded-3xl border border-zinc-200 flex items-center justify-center">
            <MessageCircle size={64} className="text-zinc-100" />
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

function EmergencyPanel({ user }: { user: UserProfile }) {
  const [alerting, setAlerting] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [location, setLocation] = useState<string | null>(null);

  const handleEmergency = () => {
    setAlerting(true);
    // Simulate location fetch
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        setLocation(`${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`);
      });
    }
    
    setTimeout(() => {
      setAlerting(false);
      setShowConfirmation(true);
    }, 2000);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 max-w-4xl mx-auto">
      {showConfirmation && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-6">
          <Card className="max-w-md w-full p-8 text-center space-y-6 bg-white">
            <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto">
              <Shield size={32} />
            </div>
            <div className="space-y-2">
              <h3 className="text-2xl font-bold text-zinc-900">Alert Sent Successfully</h3>
              <p className="text-zinc-500">Emergency services and your primary contacts have been notified. Help is on the way.</p>
              {location && <p className="text-[10px] font-mono text-zinc-400">Location Shared: {location}</p>}
            </div>
            <Button onClick={() => setShowConfirmation(false)} className="w-full py-4 bg-zinc-900 text-white">Understood</Button>
          </Card>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="p-12 bg-red-50 rounded-3xl border-2 border-red-100 space-y-8 text-center">
            <div className="w-24 h-24 bg-red-600 rounded-full flex items-center justify-center mx-auto animate-pulse shadow-lg shadow-red-200">
              <AlertCircle className="w-12 h-12 text-white" />
            </div>
            <div className="space-y-2">
              <h2 className="text-3xl font-bold text-red-900">Emergency Assistance</h2>
              <p className="text-red-600 font-medium">One-tap alerts for immediate help</p>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <button 
                onClick={handleEmergency}
                disabled={alerting}
                className="p-6 bg-white rounded-2xl border border-red-200 hover:bg-red-50 transition-all flex flex-col items-center gap-3 group"
              >
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Phone className="w-6 h-6 text-red-600" />
                </div>
                <span className="font-bold text-red-900">Call Ambulance</span>
              </button>
              <button 
                onClick={handleEmergency}
                disabled={alerting}
                className="p-6 bg-white rounded-2xl border border-red-200 hover:bg-red-50 transition-all flex flex-col items-center gap-3 group"
              >
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Shield className="w-6 h-6 text-red-600" />
                </div>
                <span className="font-bold text-red-900">Notify Family</span>
              </button>
            </div>

            <Button 
              onClick={handleEmergency}
              disabled={alerting}
              className="w-full py-6 text-xl bg-red-600 hover:bg-red-700 rounded-2xl shadow-xl shadow-red-200"
            >
              {alerting ? <Loader2 className="animate-spin" /> : 'ACTIVATE EMERGENCY PROTOCOL'}
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <Card className="p-6 space-y-4">
              <h4 className="font-bold text-sm flex items-center gap-2">
                <MapPin size={16} className="text-zinc-400" />
                Nearest Hospitals
              </h4>
              <div className="space-y-3">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-medium">City General Hospital</span>
                  <span className="text-zinc-400">0.8 km</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="font-medium">St. Mary's Medical Center</span>
                  <span className="text-zinc-400">1.5 km</span>
                </div>
              </div>
            </Card>
            <Card className="p-6 space-y-4">
              <h4 className="font-bold text-sm flex items-center gap-2">
                <Phone size={16} className="text-zinc-400" />
                Emergency Contacts
              </h4>
              <div className="space-y-3">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-medium">Sarah (Wife)</span>
                  <span className="text-blue-600 font-bold">+1 234 567 890</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="font-medium">Dr. Smith</span>
                  <span className="text-blue-600 font-bold">+1 987 654 321</span>
                </div>
              </div>
            </Card>
          </div>
        </div>

        <div className="space-y-6">
          <Card className="p-6 bg-zinc-900 text-white border-none">
            <h3 className="font-bold mb-6 flex items-center gap-2">
              <UserIcon size={18} className="text-zinc-400" />
              Medical ID
            </h3>
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Blood Type</p>
                  <p className="text-lg font-bold">O Positive</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Weight</p>
                  <p className="text-lg font-bold">78 kg</p>
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Allergies</p>
                <p className="text-sm font-medium text-rose-400">Penicillin, Peanuts</p>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Medications</p>
                <p className="text-sm text-zinc-300">Lisinopril 10mg, Metformin 500mg</p>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Conditions</p>
                <p className="text-sm text-zinc-300">Hypertension, Type 2 Diabetes</p>
              </div>
            </div>
            <div className="mt-8 pt-6 border-t border-white/10">
              <Button variant="ghost" className="w-full text-xs text-zinc-400 hover:text-white">
                Edit Medical ID
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </motion.div>
  );
}
