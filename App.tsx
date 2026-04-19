
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { AppStage, Speaker, Message, Question, DiagnosticResult, KnowledgeNode, RemedialPhase, UserProfile, KnowledgeLevel, DiagnosisReport, FoundationRecord } from './types';
import * as GeminiService from './services/geminiService';
import { GraphTree } from './components/GraphTree';
import { Volume2, VolumeX, Flame, Trophy, ChevronLeft, Loader2, PlayCircle, Target, Clock, Folder, Activity, Search, Brain, Map, ArrowDown, ShieldAlert, CheckCircle2, AlertTriangle, Hammer, Star, FileText, Layers, Crown, Lightbulb, Stethoscope, Crosshair } from 'lucide-react';

// --- UTILS ---

const LatexMessage = ({ text, className = "" }: { text: string; className?: string }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const cleanText = text ? text
      .replace(/【.*?】/g, "") 
      .replace(/🖼️\s*画面描述/g, "")
      .trim() : "";

  useEffect(() => {
    if (ref.current && (window as any).renderMathInElement) {
      setTimeout(() => {
          try {
            (window as any).renderMathInElement(ref.current, {
                delimiters: [{left: '$$', right: '$$', display: true}, {left: '$', right: '$', display: false}],
                throwOnError: false
            });
          } catch (e) { console.error(e); }
      }, 50);
    }
  }, [cleanText]);
  
  const renderContent = () => {
      if (!cleanText) return null;
      if (cleanText.includes('|')) {
          return (
             <span className="block overflow-x-auto my-4 p-4 bg-white rounded-2xl border-2 border-slate-200 shadow-inner w-full">
                <pre className="font-nunito whitespace-pre-wrap text-lg font-bold text-slate-600 block">{cleanText}</pre>
             </span>
          );
      }
      
      // Aggressively strip $...$ if it doesn't contain a backslash (complex latex like \frac)
      // This removes "strange symbols" from simple numbers ($3$) and equations ($2 + 1 = ?$)
      // while keeping complex latex ($\frac{1}{2}$) for KaTeX to render.
      const visualText = cleanText.replace(/\$([^\$\\]+)\$/g, '$1');

      return visualText;
  };
  return <span ref={ref} className={`message-content whitespace-pre-wrap break-words ${className}`}>{renderContent()}</span>;
};

const useTTS = (enabled: boolean) => {
    const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null);

    useEffect(() => {
        const loadVoice = () => {
            const voices = window.speechSynthesis.getVoices();
            const zhVoices = voices.filter(v => v.lang.replace('_', '-').includes('zh-CN') || v.lang.includes('zh'));
            // Prioritize female voices usually used for assistants
            const target = zhVoices.find(v => v.name.includes('Xiaoxiao')) || 
                           zhVoices.find(v => v.name.includes('Tingting')) ||
                           zhVoices[0];
            if (target) setVoice(target);
        };
        loadVoice();
        if (window.speechSynthesis.onvoiceschanged !== undefined) window.speechSynthesis.onvoiceschanged = loadVoice;
    }, []);

    const speak = useCallback((text: string) => {
        if (!enabled || !text) return;
        
        // --- PRE-PROCESSING FOR AUDIO ONLY ---
        let audioText = text;
        
        // 1. Remove LaTeX delimiters ($) so it doesn't read "Dollar"
        audioText = audioText.replace(/\$/g, '');

        // 2. Fix Math Symbol Pronunciation
        audioText = audioText.replace(/-/g, '减'); // Read - as "Jian" (Minus), not "Gang" (Dash)
        audioText = audioText.replace(/=/g, '等于');
        audioText = audioText.replace(/×/g, '乘以');
        audioText = audioText.replace(/÷/g, '除以');
        
        // 3. Remove Emojis (Don't read "Apple Picture" or the emoji char)
        // This regex covers most emoji ranges
        audioText = audioText.replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '');

        // 4. Remove internal notes/markdown markers
        audioText = audioText.replace(/【.*?】/g, " ");
        audioText = audioText.replace(/[*#`_]/g, ""); 
        
        const u = new SpeechSynthesisUtterance(audioText.trim());
        u.lang = 'zh-CN';
        if (voice) u.voice = voice;
        u.pitch = 1.3; // Higher pitch for "Rabbit" character
        u.rate = 1.0;
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(u);
    }, [enabled, voice]);

    return { speak };
};

const RabbitAvatar = ({ isSpeaking }: { isSpeaking: boolean }) => (
    <div className="relative w-full h-full flex justify-center items-center select-none pointer-events-none">
        <svg viewBox="0 0 500 500" className="w-[90%] md:w-[85%] h-auto drop-shadow-2xl animate-float">
            <defs>
                <radialGradient id="gradHead" cx="50%" cy="50%" r="50%" fx="50%" fy="50%">
                    <stop offset="60%" stopColor="#ffffff" />
                    <stop offset="100%" stopColor="#f1f5f9" />
                </radialGradient>
                <linearGradient id="gradEar" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#fbcfe8" />
                    <stop offset="100%" stopColor="#fce7f3" />
                </linearGradient>
            </defs>
            <g transform="translate(250, 260)">
                <g transform="translate(0, -140)">
                    <g transform="translate(-50, 0) rotate(-12)">
                        <ellipse cx="0" cy="-60" rx="35" ry="100" fill="#fff" stroke="#e2e8f0" strokeWidth="4" />
                        <ellipse cx="0" cy="-55" rx="20" ry="75" fill="url(#gradEar)" />
                    </g>
                    <g transform="translate(50, 0) rotate(12)">
                         <ellipse cx="0" cy="-60" rx="35" ry="100" fill="#fff" stroke="#e2e8f0" strokeWidth="4" />
                         <ellipse cx="0" cy="-55" rx="20" ry="75" fill="url(#gradEar)" />
                    </g>
                </g>
                <ellipse cx="0" cy="0" rx="170" ry="150" fill="url(#gradHead)" stroke="#e2e8f0" strokeWidth="4" />
                <g className="animate-blink">
                    <g transform="translate(-65, 10)">
                        <ellipse cx="0" cy="0" rx="18" ry="24" fill="#0f172a" />
                        <circle cx="6" cy="-8" r="7" fill="white" />
                        <circle cx="-6" cy="8" r="4" fill="white" opacity="0.6"/>
                    </g>
                    <g transform="translate(65, 10)">
                        <ellipse cx="0" cy="0" rx="18" ry="24" fill="#0f172a" />
                        <circle cx="6" cy="-8" r="7" fill="white" />
                        <circle cx="-6" cy="8" r="4" fill="white" opacity="0.6"/>
                    </g>
                </g>
                <ellipse cx="-110" cy="50" rx="30" ry="20" fill="#fbcfe8" opacity="0.5" filter="blur(2px)" />
                <ellipse cx="110" cy="50" rx="30" ry="20" fill="#fbcfe8" opacity="0.5" filter="blur(2px)" />
                <path d="M-25 70 Q 0 85 25 70" fill="none" stroke="#be185d" strokeWidth="6" strokeLinecap="round" />
                <g transform="translate(0, -145) rotate(-6)">
                     <path d="M-90 40 L0 55 L90 40 L70 80 L-70 80 Z" fill="#1e3a8a" />
                     <path d="M0 -30 L170 45 L0 120 L-170 45 Z" fill="#172554" stroke="#3b82f6" strokeWidth="3" />
                     <g transform="translate(170, 45)" className="animate-tassel">
                         <circle cx="0" cy="0" r="6" fill="#fbbf24" />
                         <path d="M0 0 Q 5 40 10 100" stroke="#fbbf24" strokeWidth="4" fill="none" />
                         <circle cx="10" cy="100" r="8" fill="#fbbf24" />
                         <path d="M10 100 L 5 130 M 10 100 L 10 135 M 10 100 L 15 130" stroke="#fbbf24" strokeWidth="2" />
                     </g>
                </g>
                <g transform="translate(140, 90)">
                    <circle cx="0" cy="0" r="35" fill="#fff" stroke="#e2e8f0" strokeWidth="4" />
                    <g className="animate-wave">
                        <line x1="0" y1="0" x2="10" y2="-120" stroke="#a16207" strokeWidth="7" strokeLinecap="round" />
                        <g transform="translate(10, -120)">
                            <path d="M0 -22 L7 -7 L22 -7 L11 5 L15 20 L0 12 L-15 20 L-11 5 L-22 -7 L-7 -7 Z" fill="#fbbf24" stroke="#b45309" strokeWidth="2" />
                             <circle cx="0" cy="0" r="30" fill="white" opacity="0.5" filter="blur(6px)" className="animate-pulse" />
                        </g>
                    </g>
                </g>
            </g>
        </svg>
        {isSpeaking && (
            <div className="absolute top-[15%] right-[15%] bg-white p-4 rounded-full rounded-bl-none shadow-xl border-4 border-sky-200 animate-bounce z-50">
                 <span className="text-3xl">🎵</span>
            </div>
        )}
    </div>
);

const CandyButton = ({ onClick, children, className, variant = 'blue' }: any) => {
    const variants: any = {
        blue: "bg-gradient-to-b from-sky-300 to-sky-400 border-sky-500 shadow-sky-200 text-white", 
        pink: "bg-gradient-to-b from-pink-300 to-pink-400 border-pink-500 shadow-pink-200 text-white", 
        green: "bg-gradient-to-b from-emerald-300 to-emerald-400 border-emerald-500 shadow-emerald-200 text-white", 
        yellow: "bg-gradient-to-b from-amber-300 to-amber-400 border-amber-500 shadow-amber-200 text-white", 
        purple: "bg-gradient-to-b from-purple-300 to-purple-400 border-purple-500 shadow-purple-200 text-white", 
        option: "bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:border-sky-300 active:border-b-2",
    };
    
    const isOption = variant === 'option';
    const baseStyle = variants[variant] || variants.blue;
    
    return (
        <button 
            onClick={onClick} 
            className={`
                w-full py-2 px-4 rounded-[1.5rem] font-zcool text-base md:text-lg tracking-wide transition-all 
                transform active:translate-y-1 active:shadow-none relative overflow-hidden group select-none
                border-b-[4px] shadow-sm
                leading-tight min-h-[3.5rem] flex items-center justify-center
                ${baseStyle}
                ${className}
            `}
        >
            {!isOption && <div className="absolute top-0 left-0 w-full h-1/3 bg-white/25 pointer-events-none rounded-t-[1.5rem]"></div>}
            <div className="relative z-10 break-words whitespace-normal text-left w-full text-center">
                {children}
            </div>
        </button>
    );
};

const RadarBar = ({ label, value, color, comment, grade }: { label: string, value: number, color: string, comment: string, grade: string }) => (
    <div className="mb-4">
        <div className="flex items-center gap-4 mb-1">
            <span className="w-20 font-zcool text-slate-500 text-lg">{label}</span>
            <div className="flex-1 h-4 bg-slate-100 rounded-full overflow-hidden border-2 border-slate-200 shadow-inner">
                <div 
                    className={`h-full rounded-full transition-all duration-1000 ${color} shadow-sm relative`} 
                    style={{ width: `${value * 10}%` }}
                >
                    <div className="absolute top-0 left-0 w-full h-1/2 bg-white/30"></div>
                </div>
            </div>
            <span className="text-xl font-black text-slate-400">{grade}</span>
        </div>
        <div className="text-xs text-slate-400 pl-24">{comment}</div>
    </div>
);

const FaultTreeNode = ({ level, title, desc, status, isRoot }: any) => {
    let borderColor = "border-slate-200";
    let bgColor = "bg-white";
    let icon = <CheckCircle2 className="text-green-500" />;
    
    if (status === 'broken' || status === '塌陷' || status === 'vulnerable') {
        if(status === 'vulnerable') {
            borderColor = "border-yellow-400";
            bgColor = "bg-yellow-50";
            icon = <AlertTriangle className="text-yellow-500" />;
        } else {
            borderColor = "border-red-400";
            bgColor = "bg-red-50";
            icon = <ShieldAlert className="text-red-500" />;
        }
    }

    return (
        <div className={`relative p-4 rounded-xl border-l-4 ${borderColor} ${bgColor} shadow-sm mb-6 ml-4`}>
             <div className="absolute -left-[27px] top-6 w-6 h-[2px] bg-slate-300"></div>
             {/* Vertical line connection handled by parent container */}
             <div className="flex justify-between items-start gap-4">
                <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                        <span className={`text-xs font-bold px-2 py-0.5 rounded text-white ${status === 'broken' ? 'bg-red-400' : 'bg-slate-400'}`}>{level}</span>
                        <h4 className="font-bold text-slate-700">{title}</h4>
                    </div>
                    
                    {/* The Analysis Text Bubble */}
                    <div className="bg-white/50 p-2 rounded-lg border border-slate-100 text-sm text-slate-600 leading-snug flex gap-2">
                        <span className="text-lg">💬</span>
                        <span>{desc}</span>
                    </div>
                </div>
                <div>{icon}</div>
             </div>
             {isRoot && (
                 <div className="mt-2 text-xs font-bold text-red-500 bg-red-100 inline-block px-2 py-1 rounded animate-pulse">
                     🚨 根本病灶 (True Culprit)
                 </div>
             )}
        </div>
    );
};

const ModuleAnalysisCard = ({ name, status, comment }: any) => {
    let icon = <CheckCircle2 className="text-emerald-400"/>;
    let bg = "bg-emerald-50 border-emerald-100";
    if (status === 'vulnerable') {
        icon = <AlertTriangle className="text-yellow-400"/>;
        bg = "bg-yellow-50 border-yellow-100";
    }
    if (status === 'broken') {
        icon = <ShieldAlert className="text-red-400"/>;
        bg = "bg-red-50 border-red-100";
    }
    
    return (
        <div className={`p-4 rounded-2xl border ${bg} flex items-start gap-3`}>
            <div className="mt-1">{icon}</div>
            <div>
                <div className="font-bold text-slate-700">{name}</div>
                <div className="text-sm text-slate-500">{comment}</div>
            </div>
        </div>
    );
};

const RankBadge = ({ rank, desc, score }: any) => {
    let color = "from-yellow-400 to-orange-500";
    let icon = <Crown className="text-white w-8 h-8" />;
    
    if (score < 60) {
        color = "from-slate-400 to-slate-500";
        icon = <Hammer className="text-white w-8 h-8" />;
    } else if (score < 80) {
        color = "from-yellow-300 to-yellow-500";
        icon = <Hammer className="text-white w-8 h-8" />;
    } else if (score < 90) {
        color = "from-cyan-400 to-blue-500";
        icon = <Star className="text-white w-8 h-8" />;
    }

    return (
        <div className={`bg-gradient-to-r ${color} p-4 rounded-3xl shadow-lg flex items-center justify-between text-white relative overflow-hidden`}>
             <div className="absolute right-0 top-0 opacity-10 transform translate-x-4 -translate-y-4">
                 <Trophy size={100} />
             </div>
             <div className="flex items-center gap-4 z-10">
                 <div className="bg-white/20 p-3 rounded-2xl backdrop-blur-sm">
                     {icon}
                 </div>
                 <div>
                     <div className="text-xs opacity-90 uppercase tracking-widest font-bold">当前段位</div>
                     <div className="text-2xl font-zcool leading-none mt-1">{rank}</div>
                     <div className="text-xs mt-1 bg-black/10 inline-block px-2 py-0.5 rounded-full">{desc}</div>
                 </div>
             </div>
             <div className="z-10 text-right">
                 <div className="text-4xl font-black font-nunito">{score}</div>
                 <div className="text-xs opacity-75">综合得分</div>
             </div>
        </div>
    );
};

const SAVE_KEY = 'rabbit_ai_save_v21'; // Bumped version

export default function App() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile>({});
  const [stage, setStage] = useState<AppStage>(AppStage.INITIALIZATION);
  const [messages, setMessages] = useState<Message[]>([]);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [foundationArchive, setFoundationArchive] = useState<FoundationRecord[]>([]);
  
  const [units, setUnits] = useState<string[]>([]);
  const [nanoTopics, setNanoTopics] = useState<string[]>([]);
  const [diagnosticQueue, setDiagnosticQueue] = useState<{topic: string, unit: string}[]>([]);
  
  // Drill Context
  const [currentDrillContext, setCurrentDrillContext] = useState<{
      topic: string; level: KnowledgeLevel; parentTopic?: string;
  } | null>(null);
  
  const [diagnosticResults, setDiagnosticResults] = useState<DiagnosticResult[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  
  const [diagnosisReport, setDiagnosisReport] = useState<DiagnosisReport | null>(null);
  const [remedialTarget, setRemedialTarget] = useState<KnowledgeNode | null>(null);
  const [remedialPhase, setRemedialPhase] = useState<RemedialPhase>('video_intervention');
  const [streak, setStreak] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [startTime, setStartTime] = useState<number>(0);
  
  const [isLoading, setIsLoading] = useState(false);
  const { speak } = useTTS(audioEnabled);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem(SAVE_KEY);
    if (saved) {
        try {
            const data = JSON.parse(saved);
            setUserProfile(data.userProfile || {});
            setStage(data.stage || AppStage.INITIALIZATION);
            setMessages(data.messages || []);
            setAudioEnabled(data.audioEnabled ?? true);
            setUnits(data.units || []);
            setNanoTopics(data.nanoTopics || []);
            setDiagnosticQueue(data.diagnosticQueue || []);
            setCurrentDrillContext(data.currentDrillContext || null);
            setDiagnosticResults(data.diagnosticResults || []);
            setCurrentQuestion(data.currentQuestion || null);
            setDiagnosisReport(data.diagnosisReport || null);
            setRemedialTarget(data.remedialTarget || null);
            setRemedialPhase(data.remedialPhase || 'video_intervention');
            setStreak(data.streak || 0);
            setIsFinished(data.isFinished || false);
            setFoundationArchive(data.foundationArchive || []);
            setStartTime(data.startTime || 0);
        } catch (e) { console.error("Load failed", e); }
    } else {
        if (messages.length === 0) {
            addMessage(Speaker.RABBIT, "🔊 叮咚！兔子全景智适应系统启动！ 🐰 \n我是你的专属私教！我们要给你的数学大脑做一次全身体检！🏰\n请点击按钮告诉我，你现在读几年级？", 
                ["一年级", "二年级", "三年级", "四年级", "五年级", "六年级", "📂 查看我的打地基档案"]);
        }
    }
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    const state = {
        userProfile, stage, messages, audioEnabled, units, nanoTopics,
        diagnosticQueue, currentDrillContext, diagnosticResults, 
        currentQuestion, diagnosisReport, remedialTarget, remedialPhase, streak, isFinished, foundationArchive, startTime
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  }, [userProfile, stage, messages, audioEnabled, units, nanoTopics, diagnosticQueue, currentDrillContext, diagnosticResults, currentQuestion, diagnosisReport, remedialTarget, remedialPhase, streak, isFinished, foundationArchive, isLoaded, startTime]);

  useEffect(() => {
     const lastMsg = messages.slice().reverse().find(m => m.speaker === Speaker.RABBIT);
     if (lastMsg && !isLoading) speak(lastMsg.text);
  }, [messages, speak, isLoading]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading, currentQuestion]);

  const addMessage = (speaker: Speaker, text: string, choices?: string[]) => {
      setMessages(p => [...p, { id: Date.now().toString(), speaker, text, choices }]);
  };

  const nextDiagnosticStep = async (queue: {topic: string, unit: string}[], drillContext: any, results: DiagnosticResult[]) => {
      // PATH B: DRILL MODE LOGIC
      if (userProfile.mode === 'DRILL') {
          const currentCount = results.length + 1;
          if (currentCount > 15) {
              finishDiagnostic(results);
              return;
          }

          let difficulty: 'Easy' | 'Medium' | 'Hard' = 'Easy';
          if (currentCount > 10) difficulty = 'Hard';
          else if (currentCount > 5) difficulty = 'Medium';

          const progressText = `(特训进度 ${currentCount}/15)`;
          addMessage(Speaker.RABBIT, `🔥 正在专项特训... ${progressText}`, []);
          
          const q = await GeminiService.generateDiagnosticQuestion(
              userProfile.drillTopic || "General", 
              'L1', 
              undefined, 
              userProfile.drillUnit,
              difficulty
          );
          setCurrentQuestion(q);
          
          let badge = "基础关";
          if (difficulty === 'Medium') badge = "进阶关";
          if (difficulty === 'Hard') badge = "挑战关";
          
          addMessage(Speaker.RABBIT, `【第 ${currentCount} 关 · ${badge}】\n${q.questionText}`, q.options);
          return;
      }

      // PATH A: GLOBAL SCAN LOGIC
      // 1. If Drilling Down (L2/L3)
      if (drillContext) {
          const mq = await GeminiService.generateDiagnosticQuestion(drillContext.topic, drillContext.level, drillContext.parentTopic, "DeepDive");
          setCurrentQuestion(mq);
          addMessage(Speaker.RABBIT, `⛑️ 发现漏洞！正在下钻到更基础的知识点：\n${mq.questionText}`, mq.options);
          return;
      }
      // 2. Next Topic in Queue
      if (queue.length > 0) {
          const nextItem = queue[0];
          const newQueue = queue.slice(1);
          setDiagnosticQueue(newQueue);
          
          // Count only L1 questions for progress (approx)
          const progress = results.filter(r => r.question.level === 'L1').length + 1;
          const progressText = `(进度 ${progress}/20)`; 
          addMessage(Speaker.RABBIT, `🧱 正在全景扫描... ${progressText}`, []);
          
          const q = await GeminiService.generateDiagnosticQuestion(nextItem.topic, 'L1', undefined, nextItem.unit);
          setCurrentQuestion(q);
          addMessage(Speaker.RABBIT, `【第 ${progress} 关 · ${nextItem.unit}】\n${q.questionText}`, q.options);
      } else {
          finishDiagnostic(results);
      }
  };

  const finishDiagnostic = async (results: DiagnosticResult[]) => {
      setCurrentQuestion(null);
      setIsLoading(true);
      
      // DRILL SUMMARY
      if (userProfile.mode === 'DRILL') {
          setStage(AppStage.DRILL_SUMMARY);
          const correct = results.filter(r => r.isCorrect).length;
          const title = correct >= 14 ? "神枪手" : correct >= 10 ? "狙击手" : "练习生";
          
          addMessage(Speaker.RABBIT, `🎉 特训结束！\n你在 ${userProfile.drillTopic} 上做对了 ${correct}/15 道题！\n🏅 获得称号：${title}`, 
             ["🔄 再练一次", "🔙 换个知识点", "🏠 回主菜单"]);
          setIsLoading(false);
          return;
      }

      // GLOBAL REPORT
      setStage(AppStage.ANALYSIS);
      const report = await GeminiService.generateDiagnosisReport(results, "Global Scan", userProfile.grade || "一年级");
      setDiagnosisReport(report);
      
      // Update Remedial Target
      if (report.rootCauseTree?.l3?.status?.includes("broken") || report.rootCauseTree?.l3?.status === "broken") {
          setRemedialTarget({ 
              id: "target", 
              name: report.rootCauseTree.l3.concept, 
              level: 'L3', 
              status: 'broken' 
          });
      } else {
          setRemedialTarget(null);
      }
      
      setIsLoading(false);
      const options = ["🚀 立即启动修补", "📂 收藏到我的档案", "🔙 返回主菜单"];
      addMessage(Speaker.RABBIT, report.recommendation || `✅ 诊断完成！深度报告已生成。`, options);
  };

  const handleAnswer = async (index: number) => {
      if (!currentQuestion) return;
      
      const isCorrect = index === currentQuestion.correctIndex;
      const result: DiagnosticResult = {
          question: currentQuestion,
          userAnswerIndex: index,
          isCorrect,
          timestamp: Date.now()
      };
      
      const newResults = [...diagnosticResults, result];
      setDiagnosticResults(newResults);
      
      // Path B: Drill - No branching, just ramping
      if (userProfile.mode === 'DRILL') {
          if (isCorrect) addMessage(Speaker.RABBIT, "🎉 哇！太准了！加十分！", []);
          else addMessage(Speaker.RABBIT, `💪 哎呀，差一点点！兔子告诉你：这道题考察的是 ${currentQuestion.topic}`, []);
          
          setIsLoading(true);
          await nextDiagnosticStep([], null, newResults);
          setIsLoading(false);
          return;
      }

      // Path A: Global - Branching Logic L1 -> L2 -> L3
      let nextDrill = null;
      if (!isCorrect) {
          if (currentQuestion.level === 'L1') {
             nextDrill = { topic: currentQuestion.topic, level: 'L2' as KnowledgeLevel, parentTopic: currentQuestion.topic };
          } 
          else if (currentQuestion.level === 'L2') {
             nextDrill = { topic: currentQuestion.topic, level: 'L3' as KnowledgeLevel, parentTopic: currentQuestion.topic };
          }
      }
      
      setCurrentDrillContext(nextDrill);
      
      if (isCorrect) addMessage(Speaker.RABBIT, "🎉 答对了！真棒！", []);
      else addMessage(Speaker.RABBIT, `💪 没关系，我们找到一个提升点！\n解析：${currentQuestion.explanation}`, []);

      setIsLoading(true);
      await nextDiagnosticStep(diagnosticQueue, nextDrill, newResults);
      setIsLoading(false);
  };

  const handleRemedialAnswer = async (index: number) => {
      if (!currentQuestion) return;
      const isCorrect = index === currentQuestion.correctIndex;
      
      if (isCorrect) {
          const newStreak = streak + 1;
          setStreak(newStreak);
          addMessage(Speaker.RABBIT, `🎉 答对了！当前连胜：${newStreak}/5 🔥`, []);
          
          if (newStreak >= 5) {
              setIsFinished(true);
              const record: FoundationRecord = {
                  id: Date.now().toString(),
                  topic: currentQuestion.topic,
                  level: currentQuestion.level,
                  date: new Date().toLocaleDateString(),
                  attempts: 1,
                  timeSpentMinutes: Math.ceil((Date.now() - startTime) / 60000)
              };
              setFoundationArchive(p => [record, ...p]);
              addMessage(Speaker.RABBIT, `🎉 见证奇迹！ 地基修好后，大题你也直接会做啦！图谱全部变绿！🟩\n📝 系统提示：已将 $${currentQuestion.topic}$ 存入你的【地基档案】。`, ["📂 查看我的打地基档案", "🔙 返回主菜单"]);
              setCurrentQuestion(null);
          } else {
              setIsLoading(true);
              const q = await GeminiService.generateRemedialQuestion(currentQuestion.topic, false);
              setCurrentQuestion(q);
              setIsLoading(false);
          }
      } else {
          setStreak(0);
          addMessage(Speaker.RABBIT, `💥 哎呀，连胜中断了！没关系，看解析再来一次！\n${currentQuestion.explanation}`, ["再试一次"]);
      }
  };

  const handleBackOption = (label: string) => {
      const isDrill = userProfile.mode === 'DRILL';

      if (label.includes("主菜单") || label === "返回首页" || label === "返回上级" || label === "回主菜单") {
          // Drill: Back to Topic -> Back to Unit -> Back to Mode
          if (stage === AppStage.DRILL_SUMMARY || (stage === AppStage.DIAGNOSTIC_TEST && isDrill)) {
               setStage(AppStage.NANO_TOPIC_SELECTION);
               addMessage(Speaker.RABBIT, "已返回！请选择要特训的细节：", [...nanoTopics, "🔙 返回上级"]);
               return;
          }
          if (stage === AppStage.NANO_TOPIC_SELECTION) {
              setStage(AppStage.UNIT_SELECTION);
              addMessage(Speaker.RABBIT, "已返回！请选择要特训的单元：", [...units, "🔙 返回上级"]);
              return;
          }
          if (stage === AppStage.UNIT_SELECTION) {
              setStage(AppStage.MODE_SELECTION);
              addMessage(Speaker.RABBIT, "📚 教材锁定！接下来你想怎么玩？", ["🏥 全书大体检 (找漏洞)", "🎯 专项大特训 (猛练)", "🔙 返回上级"]);
              return;
          }
          
          // Global: Back to Mode
          if (stage === AppStage.MODE_SELECTION) {
               setStage(AppStage.INITIALIZATION);
               setUserProfile(p => ({...p, version: undefined}));
               addMessage(Speaker.RABBIT, "已回到上一级！请重新选择教材版本：", ["人教版", "北师大版", "苏教版"]);
               return;
          }

          if (stage === AppStage.INITIALIZATION && userProfile.grade && !userProfile.version) {
               setStage(AppStage.INITIALIZATION);
               setUserProfile({});
               addMessage(Speaker.RABBIT, "已回到上一级！请重新选择年级：", 
                 ["一年级", "二年级", "三年级", "四年级", "五年级", "六年级", "📂 查看我的打地基档案"]);
               return;
          }

          // Full Reset
          setStage(AppStage.INITIALIZATION);
          setUserProfile({});
          setMessages([]);
          addMessage(Speaker.RABBIT, "🔊 叮咚！兔子全景智适应系统启动！ 🐰 \n我是你的专属私教！我们要给你的数学大脑做一次全身体检！🏰\n请点击按钮告诉我，你现在读几年级？",
                ["一年级", "二年级", "三年级", "四年级", "五年级", "六年级", "📂 查看我的打地基档案"]);
          return;
      }
  };

  const handleOptionClick = async (choice: string) => {
      if (choice.includes("返回") || choice.includes("主菜单") || choice.includes("退出")) {
          handleBackOption(choice);
          return;
      }
      
      // Archive
      if (choice.includes("打地基档案") || choice.includes("收藏")) {
          if (choice.includes("收藏")) {
               if (remedialTarget) {
                   const record: FoundationRecord = {
                      id: Date.now().toString(),
                      topic: remedialTarget.name,
                      level: 'L3',
                      date: new Date().toLocaleDateString(),
                      attempts: 0,
                      timeSpentMinutes: 0
                  };
                  setFoundationArchive(p => [record, ...p]);
               }
          }
          addMessage(Speaker.USER, choice);
          setStage(AppStage.ARCHIVE_VIEW);
          return;
      }

      // Drill Summary Actions
      if (stage === AppStage.DRILL_SUMMARY) {
          if (choice.includes("再练一次")) {
               setDiagnosticResults([]);
               addMessage(Speaker.USER, choice);
               setStage(AppStage.DIAGNOSTIC_TEST);
               nextDiagnosticStep([], null, []);
               return;
          }
          if (choice.includes("换个知识点")) {
               setStage(AppStage.NANO_TOPIC_SELECTION);
               addMessage(Speaker.USER, choice);
               addMessage(Speaker.RABBIT, "请选择新的特训细节：", [...nanoTopics, "🔙 返回上级"]);
               return;
          }
      }
      
      // 1. Grade Selection
      if (stage === AppStage.INITIALIZATION && !userProfile.grade) {
          addMessage(Speaker.USER, choice);
          setUserProfile(p => ({ ...p, grade: choice }));
          addMessage(Speaker.RABBIT, `收到！正在加载 $${choice}$ 图谱... 📚 请问你用的是哪个版本的数学书？`, 
             ["人教版", "北师大版", "苏教版", "🔙 返回上级"]);
          return;
      }
      
      // 2. Version Selection -> MODE SELECTION
      if (stage === AppStage.INITIALIZATION && userProfile.grade && !userProfile.version) {
          addMessage(Speaker.USER, choice);
          setUserProfile(p => ({ ...p, version: choice }));
          setStage(AppStage.MODE_SELECTION);
          addMessage(Speaker.RABBIT, "📚 教材锁定！接下来你想怎么玩？兔子队长准备了两种模式：", 
              ["🏥 全书大体检 (找漏洞)", "🎯 专项大特训 (猛练)", "🔙 返回上级"]);
          return;
      }
      
      // 3. MODE SELECTION -> PATH A or PATH B
      if (stage === AppStage.MODE_SELECTION) {
          addMessage(Speaker.USER, choice);
          
          // PATH A: GLOBAL SCAN
          if (choice.includes("全书大体检")) {
              setUserProfile(p => ({...p, mode: 'GLOBAL'}));
              setIsLoading(true);
              try {
                  addMessage(Speaker.RABBIT, "⛑️ X光扫描仪启动！ 我们要进行 20道综合题 挑战，看看你的大脑地图哪里亮红灯！准备好了吗？第 1 题：", []);
                  const topics = await GeminiService.fetchGlobalExamTopics(userProfile.version!, userProfile.grade!);
                  setDiagnosticQueue(topics);
                  setStage(AppStage.DIAGNOSTIC_TEST);
                  
                  const q = await GeminiService.generateDiagnosticQuestion(topics[0].topic, 'L1', undefined, topics[0].unit);
                  setCurrentQuestion(q);
                  addMessage(Speaker.RABBIT, `🧱 正在全景扫描... (进度 1/20)\n【第 1 关 · ${topics[0].unit}】\n${q.questionText}`, q.options);
              } catch (e) {
                   addMessage(Speaker.RABBIT, "网络好像有点小问题，请重试！", ["🔙 返回上级"]);
              }
              setIsLoading(false);
              return;
          }

          // PATH B: SPECIFIC DRILL
          if (choice.includes("专项大特训")) {
              setUserProfile(p => ({...p, mode: 'DRILL'}));
              setIsLoading(true);
              const fetchedUnits = await GeminiService.fetchUnits(userProfile.version!, userProfile.grade!);
              setUnits(fetchedUnits);
              setStage(AppStage.UNIT_SELECTION);
              setIsLoading(false);
              addMessage(Speaker.RABBIT, "你要特训哪个单元？", [...fetchedUnits, "🔙 返回上级"]);
              return;
          }
      }

      // 4. Drill: UNIT SELECTION -> TOPIC SELECTION
      if (stage === AppStage.UNIT_SELECTION) {
          addMessage(Speaker.USER, choice);
          setUserProfile(p => ({...p, drillUnit: choice}));
          setIsLoading(true);
          const topics = await GeminiService.fetchNanoTopics(choice, userProfile.grade!);
          setNanoTopics(topics);
          setStage(AppStage.NANO_TOPIC_SELECTION);
          setIsLoading(false);
          addMessage(Speaker.RABBIT, "这个单元很大哦！我们要特训哪个细节？", [...topics, "🔙 返回上级"]);
          return;
      }

      // 5. Drill: TOPIC SELECTION -> START DRILL
      if (stage === AppStage.NANO_TOPIC_SELECTION) {
          addMessage(Speaker.USER, choice);
          setUserProfile(p => ({...p, drillTopic: choice}));
          setStage(AppStage.DIAGNOSTIC_TEST);
          setDiagnosticResults([]); // Reset
          
          addMessage(Speaker.RABBIT, `🎯 目标锁定：${choice}！\n我们要进行 15道连环击！题目会越来越难，看看你能坚持到第几关！🔥`, []);
          
          setIsLoading(true);
          // Start Question 1 (Easy)
          const q = await GeminiService.generateDiagnosticQuestion(choice, 'L1', undefined, userProfile.drillUnit, 'Easy');
          setCurrentQuestion(q);
          addMessage(Speaker.RABBIT, `【第 1 关 · 基础关】\n${q.questionText}`, q.options);
          setIsLoading(false);
          return;
      }
      
      // 6. Report -> Remedial
      if (stage === AppStage.ANALYSIS) {
          if (choice.includes("启动修补")) {
              addMessage(Speaker.USER, choice);
              setStage(AppStage.REMEDIAL_TRAINING);
              setRemedialPhase('video_intervention');
              setStreak(0);
              setIsFinished(false);
              setStartTime(Date.now());
              addMessage(Speaker.RABBIT, `🚀 靶向修补启动！\n目标：${remedialTarget?.name || '基础漏洞'} (L3)\n\n第一步：我们先看个动画片复习一下！`, ["📺 我看完了，开始挑战！"]);
              return;
          }
          return;
      }
      
      // 7. Remedial Loop
      if (stage === AppStage.REMEDIAL_TRAINING) {
          if (choice.includes("看完了") || choice.includes("再试一次")) {
              setRemedialPhase('5_streak_practice');
              setIsLoading(true);
              const q = await GeminiService.generateRemedialQuestion(remedialTarget?.name || "Topic");
              setCurrentQuestion(q);
              setIsLoading(false);
          }
          return;
      }
  };

  return (
    <div className="flex flex-col md:flex-row h-screen w-screen bg-nature-gradient text-slate-700 overflow-hidden font-nunito">
        {/* Left Panel */}
        <div className="w-full md:w-[35%] flex flex-col items-center justify-between p-6 relative z-10">
             <div className="absolute top-4 left-6 z-50">
                 <button onClick={() => handleBackOption("主菜单")} className="bg-orange-400 hover:bg-orange-500 text-white p-3 rounded-full shadow-lg transition-transform hover:scale-110">
                     <ChevronLeft size={28} strokeWidth={3} />
                 </button>
             </div>
             <div className="mt-20 md:mt-24 w-full flex justify-center mb-8">
                 <div className="bg-white/80 backdrop-blur-sm px-6 py-3 rounded-full shadow-sm border-2 border-white/50">
                     <h1 className="text-2xl md:text-3xl font-zcool text-transparent bg-clip-text bg-gradient-to-r from-pink-500 to-violet-600 animate-jelly text-center leading-tight">
                         一人一策<br/>兔子AI特级私教
                     </h1>
                 </div>
             </div>
             <div className="flex-1 w-full flex items-center justify-center">
                 <RabbitAvatar isSpeaking={messages.length > 0 && messages[messages.length-1].speaker === Speaker.RABBIT && !isLoading} />
             </div>
             <div className="absolute bottom-6 left-6 z-40 opacity-50 hover:opacity-100 transition-opacity">
                 <button onClick={() => setAudioEnabled(!audioEnabled)} className="bg-white/40 p-2 rounded-full hover:bg-white transition-colors">
                     {audioEnabled ? <Volume2 className="text-slate-600" size={20} /> : <VolumeX className="text-slate-400" size={20} />}
                 </button>
             </div>
        </div>

        {/* Right Panel */}
        <div className="w-full md:w-[65%] h-full flex flex-col p-4 md:p-8 relative">
            <div className="flex-1 bg-white/90 backdrop-blur-xl rounded-[2.5rem] shadow-2xl border-4 border-white flex flex-col overflow-hidden relative">
                <div className="flex-1 overflow-y-auto p-6 md:p-10 custom-scrollbar space-y-8">
                    {messages.map((msg, idx) => (
                        <div key={msg.id} className={`flex w-full ${msg.speaker === Speaker.USER ? 'justify-end' : 'justify-start'} animate-slide-up`}>
                             <div className={`
                                 relative max-w-[85%] md:max-w-[75%] p-6 md:p-8 rounded-[2rem] text-xl md:text-2xl leading-loose shadow-sm
                                 ${msg.speaker === Speaker.USER 
                                    ? 'bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white rounded-br-none' 
                                    : 'bg-white border-4 border-sky-100 text-slate-700 rounded-bl-none'}
                             `}>
                                 <LatexMessage text={msg.text} />
                             </div>
                        </div>
                    ))}
                    {isLoading && (
                        <div className="flex justify-start animate-pulse">
                            <div className="bg-white border-4 border-sky-100 p-6 rounded-[2rem] rounded-bl-none flex items-center gap-3">
                                <Loader2 className="animate-spin text-sky-400" size={32} />
                                <span className="font-zcool text-slate-400 text-xl">兔子队长思考中...</span>
                            </div>
                        </div>
                    )}
                    
                    {/* Deep Diagnosis Report */}
                    {stage === AppStage.ANALYSIS && diagnosisReport && !isLoading && (
                        <div className="animate-slide-up w-full bg-white border-4 border-slate-200 rounded-[2rem] shadow-xl mb-4 overflow-hidden font-nunito">
                            {/* Header */}
                            <div className="bg-slate-800 p-6 text-white relative overflow-hidden">
                                <div className="absolute top-0 right-0 opacity-10"><Brain size={120} /></div>
                                <h2 className="text-2xl font-zcool text-yellow-300 mb-2">📊 【AI 全景纳米级诊断书】</h2>
                                <div className="flex gap-4 text-sm font-bold opacity-80">
                                    <span>👤 学员：{userProfile.grade || "小工头"}</span>
                                    <span>📅 {new Date().toLocaleDateString()}</span>
                                    <span>🔢 第 1 次体检</span>
                                </div>
                            </div>
                            
                            <div className="p-6 md:p-8 space-y-8 bg-slate-50">
                                {/* Rank & Score */}
                                <RankBadge rank={diagnosisReport.rank} desc={diagnosisReport.rankDescription} score={diagnosisReport.score} />

                                {/* Radar */}
                                <div>
                                    <h3 className="text-xl font-zcool text-slate-700 mb-4 flex items-center gap-2"><Activity className="text-blue-500"/> 多维能力雷达</h3>
                                    <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                                        <RadarBar label="计算力" value={diagnosisReport.radar.calculation.value} color="bg-blue-500" comment={diagnosisReport.radar.calculation.comment} grade={diagnosisReport.radar.calculation.grade} />
                                        <RadarBar label="逻辑力" value={diagnosisReport.radar.logic.value} color="bg-indigo-500" comment={diagnosisReport.radar.logic.comment} grade={diagnosisReport.radar.logic.grade} />
                                        <RadarBar label="专注力" value={diagnosisReport.radar.focus.value} color="bg-emerald-500" comment={diagnosisReport.radar.focus.comment} grade={diagnosisReport.radar.focus.grade} />
                                    </div>
                                </div>
                                
                                {/* Global Module Analysis */}
                                {diagnosisReport.modulesAnalysis && (
                                     <div>
                                        <h3 className="text-xl font-zcool text-slate-700 mb-4 flex items-center gap-2"><Layers className="text-orange-500"/> 全景综述 · 大脑地图</h3>
                                        <div className="grid grid-cols-1 gap-3">
                                            {diagnosisReport.modulesAnalysis.map((mod, idx) => (
                                                <ModuleAnalysisCard key={idx} name={mod.name} status={mod.status} comment={mod.comment} />
                                            ))}
                                        </div>
                                     </div>
                                )}

                                {/* Deep Causal Tree (Fault Tree) */}
                                {diagnosisReport.rootCauseTree && (
                                    <div>
                                        <h3 className="text-xl font-zcool text-slate-700 mb-4 flex items-center gap-2"><Map className="text-red-500"/> 兔子神探 · 深度因果思维导图</h3>
                                        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm relative pl-8">
                                            <div className="absolute left-10 top-10 bottom-10 w-[2px] bg-slate-200"></div>
                                            
                                            <div className="text-sm font-bold text-slate-400 mb-4 uppercase tracking-wider ml-4">⚠️ 诊断目标：{diagnosisReport.rootCauseTree.l1.concept}</div>
                                            
                                            {/* L1 */}
                                            <FaultTreeNode 
                                                level="L1 表象错误 (应用层)" 
                                                title={diagnosisReport.rootCauseTree.l1.concept} 
                                                desc={diagnosisReport.rootCauseTree.l1.description} 
                                                status={diagnosisReport.rootCauseTree.l1.status} 
                                            />
                                            {/* L2 */}
                                            <FaultTreeNode 
                                                level="L2 逻辑断层 (支撑层)" 
                                                title={diagnosisReport.rootCauseTree.l2.concept} 
                                                desc={diagnosisReport.rootCauseTree.l2.description} 
                                                status={diagnosisReport.rootCauseTree.l2.status} 
                                            />
                                            {/* L3 */}
                                            <FaultTreeNode 
                                                level="L3 根本病灶 (地基层)" 
                                                title={diagnosisReport.rootCauseTree.l3.concept} 
                                                desc={diagnosisReport.rootCauseTree.l3.description} 
                                                status={diagnosisReport.rootCauseTree.l3.status}
                                                isRoot={true}
                                            />
                                        </div>
                                    </div>
                                )}

                                {/* Expert Diagnosis (Structured) */}
                                {diagnosisReport.expertDiagnosis && (
                                    <div>
                                         <h3 className="text-xl font-zcool text-slate-700 mb-4 flex items-center gap-2"><Stethoscope className="text-purple-500"/> 兔子特级私教 · 深度诊断</h3>
                                         <div className="bg-gradient-to-br from-indigo-50 to-purple-50 p-6 rounded-3xl border border-indigo-100 text-slate-700 space-y-6">
                                             {/* 1. Mistake Analysis */}
                                             <div className="bg-white/80 p-4 rounded-2xl shadow-sm">
                                                 <div className="flex items-center gap-2 font-bold text-indigo-900 mb-2">
                                                     <FileText size={18} /> <span>1. 错题直击 (哪里错了？)</span>
                                                 </div>
                                                 <p className="text-sm leading-relaxed">{diagnosisReport.expertDiagnosis.mistakeAnalysis}</p>
                                             </div>
                                             
                                             {/* 2. Deep Cause */}
                                             <div className="bg-white/80 p-4 rounded-2xl shadow-sm">
                                                 <div className="flex items-center gap-2 font-bold text-indigo-900 mb-2">
                                                     <Search size={18} /> <span>2. 深度病因分析 (为什么错？)</span>
                                                 </div>
                                                 <p className="text-sm leading-relaxed">{diagnosisReport.expertDiagnosis.deepCauseAnalysis}</p>
                                             </div>
                                             
                                             {/* 3. Prescription */}
                                             <div className="bg-emerald-50 p-4 rounded-2xl border border-emerald-100 shadow-sm">
                                                 <div className="flex items-center gap-2 font-bold text-emerald-900 mb-2">
                                                     <Lightbulb size={18} /> <span>3. 处方级建议 (怎么补？)</span>
                                                 </div>
                                                 <p className="text-sm leading-relaxed whitespace-pre-line">{diagnosisReport.expertDiagnosis.prescription}</p>
                                             </div>
                                         </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Archive View */}
                    {stage === AppStage.ARCHIVE_VIEW && (
                        <div className="animate-slide-up w-full space-y-4">
                             <h2 className="text-3xl font-zcool text-center text-slate-600 mb-6 flex items-center justify-center gap-3">
                                 <Folder size={32} /> 我的打地基档案
                             </h2>
                             {foundationArchive.length === 0 ? (
                                 <div className="text-center text-slate-400 font-zcool text-xl py-12">暂无记录，快去挑战吧！</div>
                             ) : (
                                 foundationArchive.map(record => (
                                     <div key={record.id} className="bg-white border-l-8 border-green-400 p-6 rounded-r-2xl shadow-sm flex justify-between items-center group hover:shadow-md transition-all">
                                         <div>
                                             <div className="font-bold text-xl text-slate-700 mb-1 flex items-center gap-2">
                                                 {record.topic}
                                                 {record.attempts > 1 && <span className="bg-orange-100 text-orange-600 text-xs px-2 py-0.5 rounded-full">修补{record.attempts}次</span>}
                                             </div>
                                             <div className="flex gap-3 text-slate-400 text-sm font-zcool">
                                                 <span className="flex items-center gap-1"><Target size={14}/> {record.level}</span>
                                                 <span className="flex items-center gap-1"><Clock size={14}/> {record.date} • 耗时{record.timeSpentMinutes}分</span>
                                             </div>
                                         </div>
                                         <div className="flex flex-col items-center">
                                             <div className="flex items-center gap-2 text-yellow-500 font-bold text-3xl">
                                                 <Trophy />
                                             </div>
                                             <span className="text-xs text-slate-300 font-bold">金牌建筑师</span>
                                         </div>
                                     </div>
                                 ))
                             )}
                        </div>
                    )}

                    {/* Remedial Video */}
                    {stage === AppStage.REMEDIAL_TRAINING && remedialPhase === 'video_intervention' && !isLoading && (
                        <div className="animate-slide-up w-full flex flex-col items-center gap-6 py-8">
                             <div className="w-full aspect-video bg-slate-900 rounded-3xl flex items-center justify-center relative overflow-hidden group cursor-pointer shadow-lg hover:shadow-2xl transition-all">
                                 <div className="absolute inset-0 bg-gradient-to-tr from-pink-500/20 to-purple-500/20 z-10"></div>
                                 <PlayCircle size={80} className="text-white opacity-80 group-hover:opacity-100 group-hover:scale-110 transition-all z-20" />
                                 <a 
                                    href={`https://search.bilibili.com/all?keyword=小学数学+${remedialTarget?.name}+动画讲解`} 
                                    target="_blank" 
                                    rel="noreferrer"
                                    className="absolute inset-0 z-30"
                                 > </a>
                                 <span className="absolute bottom-4 text-white font-zcool text-lg z-20 bg-black/50 px-4 py-1 rounded-full">点击观看动画讲解</span>
                             </div>
                        </div>
                    )}

                    {/* Remedial Streak */}
                    {stage === AppStage.REMEDIAL_TRAINING && remedialPhase === '5_streak_practice' && (
                        <div className="sticky top-0 bg-white/95 backdrop-blur z-20 py-2 px-4 rounded-b-2xl shadow-sm flex items-center justify-between mb-4 border-2 border-orange-100">
                             <div className="flex items-center gap-2 font-zcool text-orange-500 text-xl">
                                 <Flame fill="currentColor" /> 连胜挑战
                             </div>
                             <div className="flex gap-2">
                                 {[1,2,3,4,5].map(i => (
                                     <div key={i} className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border-2 ${i <= streak ? 'bg-orange-400 border-orange-500 text-white' : 'bg-slate-100 border-slate-200 text-slate-300'}`}>
                                         {i <= streak ? '★' : i}
                                     </div>
                                 ))}
                             </div>
                        </div>
                    )}
                    
                    <div ref={messagesEndRef} />
                </div>

                <div className="bg-slate-50/80 p-6 md:p-8 border-t-4 border-white/50 backdrop-blur-md">
                    {stage === AppStage.DIAGNOSTIC_TEST || (stage === AppStage.REMEDIAL_TRAINING && remedialPhase === '5_streak_practice') ? (
                        currentQuestion && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
                                {currentQuestion.options.map((opt, idx) => (
                                    <CandyButton 
                                        key={idx} 
                                        variant="option" 
                                        onClick={() => stage === AppStage.DIAGNOSTIC_TEST ? handleAnswer(idx) : handleRemedialAnswer(idx)}
                                    >
                                        <span className="font-bold mr-2 text-sky-500">{String.fromCharCode(65+idx)}.</span>
                                        <LatexMessage text={opt} className="inline" />
                                    </CandyButton>
                                ))}
                            </div>
                        )
                    ) : (
                        <div className="flex flex-wrap gap-3 justify-center">
                            {messages.length > 0 && messages[messages.length-1].choices?.map((choice, idx) => {
                                let variant = 'blue';
                                if (choice.includes("返回") || choice.includes("退出")) variant = 'option';
                                else if (choice.includes("档案")) variant = 'purple';
                                else if (idx % 4 === 0) variant = 'blue';
                                else if (idx % 4 === 1) variant = 'pink';
                                else if (idx % 4 === 2) variant = 'green';
                                else variant = 'yellow';
                                
                                return (
                                    <div key={idx} className="w-full md:w-auto md:min-w-[45%]">
                                        <CandyButton variant={variant} onClick={() => handleOptionClick(choice)}>
                                            {choice}
                                        </CandyButton>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    </div>
  );
}
