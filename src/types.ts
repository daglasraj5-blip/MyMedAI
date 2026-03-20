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

export type AppTab = 'dashboard' | 'clinical' | 'media' | 'research' | 'diagrams' | 'simulation';
