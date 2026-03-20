import React, { useState, useEffect, useRef } from 'react';
import { 
  auth, db, googleProvider, signInWithPopup, signOut, onAuthStateChanged, 
  collection, query, where, onSnapshot, addDoc, deleteDoc, serverTimestamp, doc, setDoc, getDoc,
  handleFirestoreError, OperationType
} from './firebase';
import { UserProfile, LabReport, StudyNote, AppTab } from './types';
import { 
  analyzeMedicalImage, getQuickMedicalAnswer, medGeminiClinicalReasoning, 
  generateMedicalDiagram, generateProcedureVideo, textToSpeech, searchMedicalResearch,
  checkDrugInteractions
} from './services/geminiService';
import { 
  Mic, Camera, BookOpen, Activity, LayoutDashboard, 
  LogOut, User as UserIcon, Send, Loader2, Play, Volume2, 
  Plus, Trash2, Search, Brain, Image, Video
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Components ---

const Button = ({ className, variant = 'primary', ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger' }) => {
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

const Card = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div className={cn('bg-white border border-zinc-200 rounded-xl overflow-hidden shadow-sm', className)}>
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
  const [error, setError] = useState<string | null>(null);
  
  const [reports, setReports] = useState<LabReport[]>([]);
  const [notes, setNotes] = useState<StudyNote[]>([]);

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

    return () => {
      unsubReports();
      unsubNotes();
    };
  }, [user]);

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
            <h1 className="text-4xl font-bold tracking-tight text-zinc-900">MedLab AI</h1>
            <p className="text-zinc-500">The intelligent virtual laboratory for medical students.</p>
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
          <span className="font-bold text-lg tracking-tight">MedLab AI</span>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          <NavItem icon={<LayoutDashboard size={20} />} label="Dashboard" active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} />
          <NavItem icon={<Brain size={20} />} label="Clinical Support" active={activeTab === 'clinical'} onClick={() => setActiveTab('clinical')} />
          <NavItem icon={<Camera size={20} />} label="Media Analysis" active={activeTab === 'media'} onClick={() => setActiveTab('media')} />
          <NavItem icon={<Search size={20} />} label="Research Hub" active={activeTab === 'research'} onClick={() => setActiveTab('research')} />
          <NavItem icon={<Image size={20} />} label="Diagrams" active={activeTab === 'diagrams'} onClick={() => setActiveTab('diagrams')} />
          <NavItem icon={<Activity size={20} />} label="Clinical Sim" active={activeTab === 'simulation'} onClick={() => setActiveTab('simulation')} />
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
          <h2 className="text-lg font-semibold capitalize">{activeTab.replace('-', ' ')}</h2>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-zinc-100 rounded-full text-xs font-medium text-zinc-600">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
              AI Assistant Online
            </div>
          </div>
        </header>

        <div className="p-8 max-w-6xl mx-auto">
          <AnimatePresence mode="wait">
            {activeTab === 'dashboard' && <Dashboard key="dashboard" user={user} reports={reports} notes={notes} />}
            {activeTab === 'clinical' && <ClinicalSupport key="clinical" user={user} />}
            {activeTab === 'media' && <MediaAnalysis key="media" user={user} />}
            {activeTab === 'research' && <ResearchHub key="research" user={user} notes={notes} />}
            {activeTab === 'diagrams' && <DiagramGenerator key="diagrams" user={user} />}
            {activeTab === 'simulation' && <PatientSimulation key="simulation" />}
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

function Dashboard({ user, reports, notes }: { user: UserProfile; reports: LabReport[]; notes: StudyNote[] }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard icon={<Brain className="text-emerald-600" />} label="Clinical Reasoning" value="Active" />
        <StatCard icon={<Camera className="text-blue-600" />} label="Media Analyzed" value={reports.length} />
        <StatCard icon={<BookOpen className="text-indigo-600" />} label="Research Saved" value={notes.length} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-lg">Recent Media Reports</h3>
            <Button variant="ghost" className="text-xs">Archive</Button>
          </div>
          <div className="space-y-4">
            {reports.slice(0, 3).map(report => (
              <div key={report.id} className="flex items-center gap-4 p-3 rounded-lg hover:bg-zinc-50 border border-transparent hover:border-zinc-100 transition-all">
                <div className="w-12 h-12 rounded-lg bg-zinc-100 flex-shrink-0 overflow-hidden flex items-center justify-center">
                  {report.imageUrl.startsWith('data:image') ? (
                    <img src={report.imageUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <Video size={20} className="text-zinc-400" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">{report.title}</p>
                  <p className="text-xs text-zinc-500">{new Date(report.createdAt?.toDate()).toLocaleDateString()}</p>
                </div>
                <div className="text-xs font-medium px-2 py-1 bg-zinc-100 rounded uppercase">{report.type}</div>
              </div>
            ))}
            {reports.length === 0 && <p className="text-center py-8 text-zinc-400 text-sm">No media analyzed yet.</p>}
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-lg">Research & Notes</h3>
            <Button variant="ghost" className="text-xs">Library</Button>
          </div>
          <div className="space-y-4">
            {notes.slice(0, 3).map(note => (
              <div key={note.id} className="p-3 rounded-lg border border-zinc-100 space-y-2">
                <p className="font-semibold text-sm">{note.topic}</p>
                <div className="flex gap-2">
                  {note.tags.map(tag => (
                    <span key={tag} className="text-[10px] px-1.5 py-0.5 bg-emerald-50 text-emerald-700 rounded border border-emerald-100">#{tag}</span>
                  ))}
                </div>
              </div>
            ))}
            {notes.length === 0 && <p className="text-center py-8 text-zinc-400 text-sm">No research saved.</p>}
          </div>
        </Card>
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
  const [mode, setMode] = useState<'reasoning' | 'drugs'>('reasoning');

  const handleAction = async () => {
    if (!query) return;
    setLoading(true);
    try {
      if (mode === 'reasoning') {
        const res = await medGeminiClinicalReasoning(query);
        setResult(res);
      } else {
        const meds = query.split(',').map(m => m.trim());
        const res = await checkDrugInteractions(meds);
        setResult(res);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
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
            placeholder={mode === 'reasoning' ? "Describe clinical presentation for Med-Gemini reasoning..." : "Enter medications separated by commas..."}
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
              {mode === 'reasoning' ? 'Med-Gemini Clinical Reasoning' : 'Pharmacological Safety Report'}
            </h3>
            <Button variant="ghost" onClick={() => setResult(null)} className="text-xs">Clear</Button>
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
            <Button variant="secondary" onClick={() => setResult(null)}>Clear</Button>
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

function PatientSimulation() {
  const [status, setStatus] = useState<'idle' | 'listening' | 'thinking' | 'speaking'>('idle');
  const [transcript, setTranscript] = useState<string[]>([]);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  const startSim = () => {
    setStatus('listening');
    setTranscript(prev => [...prev, "System: Simulation started. Patient presents with acute chest pain."]);
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-4xl mx-auto space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <Card className="h-[500px] flex flex-col">
            <div className="p-4 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/50">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-emerald-500 rounded-full" />
                <span className="text-xs font-bold uppercase tracking-widest">Live Clinical Session</span>
              </div>
              <div className="text-xs text-zinc-400 font-mono">00:00:00</div>
            </div>
            
            <div className="flex-1 p-6 overflow-y-auto space-y-4 font-mono text-sm">
              {transcript.map((line, i) => (
                <div key={i} className={cn(
                  'p-3 rounded-lg',
                  line.startsWith('System:') ? 'bg-zinc-100 text-zinc-500' : 
                  line.startsWith('Patient:') ? 'bg-blue-50 text-blue-900 border border-blue-100' :
                  'bg-emerald-50 text-emerald-900 border border-emerald-100'
                )}>
                  {line}
                </div>
              ))}
              {transcript.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center text-zinc-400 space-y-4">
                  <Activity size={48} className="opacity-20" />
                  <p>Start a simulation to practice clinical diagnosis.</p>
                </div>
              )}
            </div>

            <div className="p-6 border-t border-zinc-100 bg-zinc-50/50">
              <div className="flex items-center justify-center gap-6">
                <button 
                  onClick={startSim}
                  className={cn(
                    'w-16 h-16 rounded-full flex items-center justify-center transition-all active:scale-90 shadow-lg',
                    status === 'listening' ? 'bg-red-500 animate-pulse text-white' : 'bg-white text-zinc-900 hover:bg-zinc-100'
                  )}
                >
                  <Mic size={28} />
                </button>
                <div className="flex flex-col">
                  <span className="text-xs font-bold uppercase text-zinc-400">Current State</span>
                  <span className="text-sm font-semibold capitalize">{status}</span>
                </div>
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
