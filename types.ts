
export enum AppStage {
  INITIALIZATION = 'INITIALIZATION', // Select Version & Grade
  MODE_SELECTION = 'MODE_SELECTION', // Select Global vs Drill
  UNIT_SELECTION = 'UNIT_SELECTION', // Drill Path: Select Unit
  NANO_TOPIC_SELECTION = 'NANO_TOPIC_SELECTION', // Drill Path: Select Sub-topic
  DIAGNOSTIC_TEST = 'DIAGNOSTIC_TEST', // Dynamic L1-L3 Testing (Shared)
  ANALYSIS = 'ANALYSIS', // Global Path: Deep Diagnosis Report
  DRILL_SUMMARY = 'DRILL_SUMMARY', // Drill Path: Simple Score & Title
  REMEDIAL_TRAINING = 'REMEDIAL_TRAINING', // Video -> 5-Streak -> Regression
  ARCHIVE_VIEW = 'ARCHIVE_VIEW', // View Foundation Records
}

export type RemedialPhase = 'video_intervention' | '5_streak_practice' | 'regression_test';

export enum Speaker {
  RABBIT = 'RABBIT',
  USER = 'USER',
}

export interface Message {
  id: string;
  speaker: Speaker;
  text: string;
  isThinking?: boolean;
  choices?: string[]; 
}

export type KnowledgeLevel = 'L1' | 'L2' | 'L3';

export interface Question {
  id: string;
  questionText: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  
  // Metadata for Logic Graph
  topic: string; // The concept name (e.g. "Different Denominator Addition")
  unitName?: string; // The specific unit this question belongs to (for Global Scan display)
  level: KnowledgeLevel; // L1, L2, or L3
  parentTopic?: string; // If L2, who is L1? If L3, who is L2?
  difficulty?: 'Easy' | 'Medium' | 'Hard'; // New for Drill Mode
}

export interface DiagnosticResult {
  question: Question;
  userAnswerIndex: number;
  isCorrect: boolean;
  timestamp: number;
}

export interface KnowledgeNode {
  id: string;
  name: string;
  level: KnowledgeLevel;
  status: 'mastered' | 'vulnerable' | 'broken'; // Green, Yellow, Red
  children?: KnowledgeNode[];
  reason?: string; 
}

// --- NEW REPORT STRUCTURE (Deep Diagnosis) ---
export interface RadarMetric {
    value: number; // 1-10
    comment: string;
    grade: 'A' | 'B' | 'C' | 'S';
}

export interface RootCauseNode {
    concept: string;
    status: 'mastered' | 'vulnerable' | 'broken';
    description: string; // The "Analysis" text (e.g. "You got stuck here...")
    level: KnowledgeLevel;
}

export interface TestOverviewItem {
    concept: string;
    status: 'mastered' | 'broken';
    questionCount: number;
}

export interface ModuleAnalysis {
    name: string; // e.g., "数与代数"
    status: 'mastered' | 'vulnerable' | 'broken';
    comment: string;
}

export interface DiagnosisReport {
  score: number;
  rank: string; // e.g. "王者建筑师"
  rankDescription: string;
  percentile: number; // Beating Y% students
  radar: {
    calculation: RadarMetric;
    logic: RadarMetric;
    focus: RadarMetric;
  };
  // Global Overview
  modulesAnalysis: ModuleAnalysis[];
  
  // The "Fault Tree" for the weakest link
  rootCauseTree?: {
      l1: RootCauseNode;
      l2: RootCauseNode;
      l3: RootCauseNode;
  };
  testOverview: TestOverviewItem[];
  
  // Structured Expert Diagnosis
  expertDiagnosis: {
      mistakeAnalysis: string; // 1. 错题直击
      deepCauseAnalysis: string; // 2. 深度病因分析
      prescription: string; // 3. 处方级建议
  };
  recommendation: string; 
}

export interface FoundationRecord {
    id: string;
    topic: string;
    level: KnowledgeLevel;
    date: string;
    attempts: number;
    timeSpentMinutes: number;
}

export interface UserProfile {
  version?: string;
  grade?: string;
  mode?: 'GLOBAL' | 'DRILL';
  drillUnit?: string;
  drillTopic?: string;
}
