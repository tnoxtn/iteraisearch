import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { logOut } from '../models/authModel';
import { verifyTitle } from '../models/fetch';
import { auth } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { getRecentSearches, saveRecentSearch } from '../models/dbModel';

const DashboardTab = ({ handleTabClick }) => (
    <div className="absolute top-[15%] left-1/2 -translate-x-1/2 w-[90%] sm:w-[1000px] flex flex-col items-center z-10 space-y-8 fade-in-up">
        <div className="flex items-center gap-2 text-[#5c24f9] bg-white px-5 py-2 rounded-full shadow-lg font-medium tracking-wide">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
            <span className="text-sm">Press Registrar General of India</span>
        </div>

        <h2 className="text-5xl sm:text-6xl font-extrabold text-center leading-tight font-['Oswald']">
            Title Similarity & <br />
            <span className="text-[#a78bfa]">Compliance Validation</span>
        </h2>

        <p className="text-center text-gray-300 text-lg sm:text-xl max-w-2xl font-light">
            Verify newspaper and media title uniqueness against 76,500+ registered titles with advanced phonetic, semantic, and rule-based analysis.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 mt-4">
            <button
                onClick={() => handleTabClick('Verify')}
                className="bg-[#5c24f9] hover:bg-[#4a1cd0] text-white px-7 py-2.5 rounded-full font-medium transition-all shadow-[0_0_20px_rgba(92,36,249,0.4)] flex items-center justify-center gap-2 text-base group"
            >
                Check Title Now <svg className="group-hover:translate-x-1 transition-transform" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>
            </button>
            <button
                onClick={() => handleTabClick('Analysis')}
                className="bg-[#1a1a1b] hover:bg-[#2a2a2b] border border-white/20 text-white px-7 py-2.5 rounded-full font-medium transition-all flex items-center justify-center gap-2 text-base"
            >
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3" /><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" /><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" /></svg>
                View Analytics
            </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full mt-10">
            <div className="bg-[#1a1a1b]/80 backdrop-blur-md border border-white/10 rounded-2xl p-6 shadow-xl hover:-translate-y-1 transition-transform">
                <div className="w-12 h-12 bg-[#5c24f9]/20 rounded-xl flex items-center justify-center text-[#a78bfa] mb-4">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v20" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></svg>
                </div>
                <h3 className="text-base font-semibold mb-2">Lexical & Phonetic Analysis</h3>
                <p className="text-gray-400 text-[13px] leading-relaxed">Performs high-speed text sanitization and phonetic evaluation. Identifies identical-sounding titles and spelling variations to prevent deceptive or confusing registrations.</p>
            </div>
            <div className="bg-[#1a1a1b]/80 backdrop-blur-md border border-white/10 rounded-2xl p-6 shadow-xl hover:-translate-y-1 transition-transform">
                <div className="w-12 h-12 bg-[#5c24f9]/20 rounded-xl flex items-center justify-center text-[#a78bfa] mb-4">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="8" rx="2" ry="2" /><rect x="2" y="14" width="20" height="8" rx="2" ry="2" /><line x1="6" y1="6" x2="6.01" y2="6" /><line x1="6" y1="18" x2="6.01" y2="18" /></svg>
                </div>
                <h3 className="text-base font-semibold mb-2">Semantic AI Matching</h3>
                <p className="text-gray-400 text-[13px] leading-relaxed">Leverages a multilingual AI model to detect conceptual similarities, ensuring titles with the same underlying meaning are flagged across different Indian languages.</p>
            </div>
            <div className="bg-[#1a1a1b]/80 backdrop-blur-md border border-white/10 rounded-2xl p-6 shadow-xl hover:-translate-y-1 transition-transform">
                <div className="w-12 h-12 bg-[#5c24f9]/20 rounded-xl flex items-center justify-center text-[#a78bfa] mb-4">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /><polyline points="10 9 9 9 8 9" /></svg>
                </div>
                <h3 className="text-base font-semibold mb-2">Rule-Based Validation</h3>
                <p className="text-gray-400 text-[13px] leading-relaxed">Enforces strict PRGI regulatory compliance by blocking disallowed vocabulary, illegal prefixes/suffixes, and unauthorized title merges.</p>
            </div>
        </div>
    </div>
);

const ApplicationTab = () => (
    <div className="relative w-[90%] sm:w-[1000px] mx-auto pt-[120px] pb-20 z-10 fade-in-up-rel">
        <h2 className="text-3xl font-bold mb-1">Application Tracking</h2>
        <p className="text-gray-400 mb-6 text-sm">47 applications found</p>

        <div className="bg-[#1a1a1b] border border-white/10 rounded-2xl p-6 shadow-2xl">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                <div className="relative w-full sm:w-72">
                    <svg className="absolute left-3 top-2.5 text-gray-400" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                    <input type="text" placeholder="Search by title or ID..." className="w-full bg-[#0a0a0a] border border-white/10 rounded-lg pl-10 pr-4 py-2 text-sm text-white focus:outline-none focus:border-[#5c24f9] transition-colors" />
                </div>
                <div className="flex gap-2">
                    <button className="px-1 p-2 text-gray-400 hover:text-white"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" /></svg></button>
                    {['All', 'Approved', 'Rejected', 'Pending'].map(s => (
                        <button key={s} className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${s === 'All' ? 'bg-[#5c24f9] text-white shadow-lg' : 'bg-transparent text-gray-400 hover:bg-white/5 border border-transparent hover:border-white/10'}`}>
                            {s}
                        </button>
                    ))}
                </div>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                    <thead>
                        <tr className="text-gray-400 border-b border-white/10">
                            <th className="pb-3 font-medium px-4">ID</th>
                            <th className="pb-3 font-medium">Title</th>
                            <th className="pb-3 font-medium">Status</th>
                            <th className="pb-3 font-medium text-right">Probability</th>
                            <th className="pb-3 font-medium text-right px-4">Date</th>
                        </tr>
                    </thead>
                    <tbody>
                        {[
                            { id: 'APP-1000', title: 'The Daily Tribune', status: 'Approved', prob: '81%', date: '2024-04-26' },
                            { id: 'APP-1001', title: 'Morning Herald', status: 'Rejected', prob: '42%', date: '2024-06-11' },
                            { id: 'APP-1002', title: 'Sunrise Chronicle', status: 'Pending', prob: '20%', date: '2024-11-30' },
                            { id: 'APP-1003', title: 'Dawn Dispatch', status: 'Approved', prob: '66%', date: '2024-12-18' },
                            { id: 'APP-1004', title: 'Evening Star Gazette', status: 'Rejected', prob: '28%', date: '2024-01-19' },
                            { id: 'APP-1005', title: 'National Observer', status: 'Pending', prob: '49%', date: '2024-07-18' },
                            { id: 'APP-1006', title: 'People\'s Voice', status: 'Approved', prob: '16%', date: '2024-02-14' },
                        ].map((row, i) => (
                            <tr key={i} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                                <td className="py-4 px-4 text-gray-400">{row.id}</td>
                                <td className="py-4 font-medium text-white">{row.title}</td>
                                <td className="py-4">
                                    <span className={`px-3 py-1 rounded-full text-xs font-medium flex items-center justify-center w-20 ${row.status === 'Approved' ? 'bg-green-500/10 text-green-400 border border-green-500/20' :
                                        row.status === 'Rejected' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                                            'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20'
                                        }`}>
                                        {row.status}
                                    </span>
                                </td>
                                <td className="py-4 text-right text-gray-300">{row.prob}</td>
                                <td className="py-4 text-right px-4 text-gray-400">{row.date}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="flex justify-between items-center mt-6 pt-4 text-sm text-gray-400">
                <span>Page 1 of 5</span>
                <div className="flex gap-2">
                    <button className="px-4 py-1.5 bg-white/5 border border-white/10 rounded cursor-not-allowed text-gray-500">Previous</button>
                    <button className="px-4 py-1.5 bg-white text-black rounded font-medium hover:bg-gray-200 transition-colors">Next</button>
                </div>
            </div>
        </div>
    </div>
);

const AnalysisTab = () => (
    <div className="relative w-[90%] sm:w-[1000px] mx-auto pt-[120px] pb-20 z-10 fade-in-up-rel">
        <h2 className="text-3xl font-bold mb-6">Analytics Dashboard</h2>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="bg-[#1a1a1b] border border-white/10 rounded-xl p-5 shadow-lg flex items-center gap-4 hover:border-[#5c24f9]/50 transition-colors">
                <div className="w-12 h-12 bg-blue-500/10 text-blue-400 rounded-lg flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" /></svg>
                </div>
                <div>
                    <div className="text-gray-400 text-xs uppercase tracking-wider mb-1">Registered Titles</div>
                    <div className="text-2xl font-bold">160,342</div>
                </div>
            </div>
            <div className="bg-[#1a1a1b] border border-white/10 rounded-xl p-5 shadow-lg flex items-center gap-4 hover:border-[#5c24f9]/50 transition-colors">
                <div className="w-12 h-12 bg-purple-500/10 text-purple-400 rounded-lg flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
                </div>
                <div>
                    <div className="text-gray-400 text-xs uppercase tracking-wider mb-1">Applications</div>
                    <div className="text-2xl font-bold">2,847</div>
                </div>
            </div>
            <div className="bg-[#1a1a1b] border border-white/10 rounded-xl p-5 shadow-lg flex items-center gap-4 hover:border-[#5c24f9]/50 transition-colors">
                <div className="w-12 h-12 bg-green-500/10 text-green-400 rounded-lg flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17" /><polyline points="16 7 22 7 22 13" /></svg>
                </div>
                <div>
                    <div className="text-gray-400 text-xs uppercase tracking-wider mb-1">Approval Rate</div>
                    <div className="text-2xl font-bold">34.2%</div>
                </div>
            </div>
            <div className="bg-[#1a1a1b] border border-white/10 rounded-xl p-5 shadow-lg flex items-center gap-4 hover:border-[#5c24f9]/50 transition-colors">
                <div className="w-12 h-12 bg-red-500/10 text-red-400 rounded-lg flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></svg>
                </div>
                <div className="truncate w-full pr-2">
                    <div className="text-gray-400 text-xs uppercase tracking-wider mb-1">Top Violation</div>
                    <div className="text-lg font-bold truncate" title="Conceptual duplication">Conceptual dup...</div>
                </div>
            </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            <div className="bg-[#1a1a1b] border border-white/10 rounded-2xl p-6 shadow-xl relative min-h-[300px]">
                <h3 className="font-semibold mb-8">Rejection Reasons</h3>
                <div className="flex items-center justify-center h-[200px]">
                    {/* CSS Pie Chart Mockup */}
                    <div className="relative w-48 h-48 rounded-full border-[20px] border-[#5c24f9] conic-gradient-mock m-auto flex items-center justify-center shadow-[0_0_30px_rgba(92,36,249,0.2)]">
                        <div className="w-32 h-32 rounded-full bg-[#1a1a1b]"></div>

                        {/* Labels */}
                        <div className="absolute -top-6 right-0 text-xs text-blue-400 whitespace-nowrap">Conceptual Duplication 35%</div>
                        <div className="absolute top-1/2 -right-24 text-xs text-purple-400">Periodicity 10%</div>
                        <div className="absolute -bottom-6 right-10 text-xs text-green-400">Disallowed 12%</div>
                        <div className="absolute -bottom-6 left-0 text-xs text-yellow-500">Spelling 18%</div>
                        <div className="absolute top-1/3 -left-28 text-xs text-red-500">Phonetic Similarity 25%</div>
                    </div>
                </div>
                <style>{`
                    .conic-gradient-mock {
                        background: conic-gradient(
                            #3b82f6 0% 35%, 
                            #a855f7 35% 45%,
                            #22c55e 45% 57%,
                            #eab308 57% 75%,
                            #ef4444 75% 100%
                        );
                        border: none;
                    }
                `}</style>
            </div>

            <div className="bg-[#1a1a1b] border border-white/10 rounded-2xl p-6 shadow-xl">
                <h3 className="font-semibold mb-6">Similarity Distribution</h3>
                <div className="h-[220px] flex items-end justify-between gap-2 px-6 pb-6 relative">
                    {/* Grid lines */}
                    <div className="absolute inset-x-6 top-0 bottom-6 border-b border-t border-white/5 pointer-events-none flex flex-col justify-between">
                        <div className="border-b border-white/5 w-full h-1/4"></div>
                        <div className="border-b border-white/5 w-full h-1/4"></div>
                        <div className="border-b border-white/5 w-full h-1/4"></div>
                    </div>
                    {/* Y Axis labels */}
                    <div className="absolute left-0 top-0 bottom-6 w-8 flex flex-col justify-between text-[10px] text-gray-500 items-end pr-2">
                        <span>1000</span><span>750</span><span>500</span><span>250</span><span>0</span>
                    </div>

                    {/* Bars */}
                    <div className="w-1/5 bg-[#3b82f6] rounded-t-sm h-[40%] z-10 hover:bg-blue-400 transition-colors cursor-pointer relative group">
                        <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-xs text-gray-400">0-20%</span>
                    </div>
                    <div className="w-1/5 bg-[#3b82f6] rounded-t-sm h-[35%] z-10 hover:bg-blue-400 transition-colors cursor-pointer relative group">
                        <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-xs text-gray-400">21-40%</span>
                    </div>
                    <div className="w-1/5 bg-[#3b82f6] rounded-t-sm h-[60%] z-10 hover:bg-blue-400 transition-colors cursor-pointer relative group">
                        <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-xs text-gray-400">41-60%</span>
                    </div>
                    <div className="w-1/5 bg-[#3b82f6] rounded-t-sm h-[90%] z-10 hover:bg-blue-400 transition-colors cursor-pointer relative group">
                        <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-xs text-gray-400">61-80%</span>
                    </div>
                    <div className="w-1/5 bg-[#3b82f6] rounded-t-sm h-[50%] z-10 hover:bg-blue-400 transition-colors cursor-pointer relative group">
                        <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-xs text-gray-400">81-100%</span>
                    </div>
                </div>
            </div>
        </div>

        <div className="bg-[#1a1a1b] border border-white/10 rounded-2xl p-6 shadow-xl h-[300px] flex flex-col">
            <h3 className="font-semibold mb-6">Submissions Over Time</h3>
            <div className="flex-1 relative flex items-end">
                {/* Y Axis Grid */}
                <div className="absolute inset-0 flex flex-col justify-between text-[10px] text-gray-500 pb-6 pointer-events-none">
                    <div className="flex items-center gap-2 border-b border-white/5 w-full h-0"><span className="w-6 text-right">360</span></div>
                    <div className="flex items-center gap-2 border-b border-white/5 w-full h-0"><span className="w-6 text-right">270</span></div>
                    <div className="flex items-center gap-2 border-b border-white/5 w-full h-0"><span className="w-6 text-right">180</span></div>
                    <div className="flex items-center gap-2 border-b border-white/5 w-full h-0"><span className="w-6 text-right">90</span></div>
                    <div className="flex items-center gap-2 border-b border-white/5 w-full h-0"><span className="w-6 text-right">0</span></div>
                </div>

                {/* Mock Area/Line Chart */}
                <div className="w-full h-full pb-6 pl-10 relative">
                    <svg className="w-full h-full overflow-visible" preserveAspectRatio="none" viewBox="0 0 100 100">
                        {/* Area */}
                        <path d="M0,50 Q15,45 30,55 T60,30 T85,35 T100,10 L100,100 L0,100 Z" fill="url(#blue-gradient)" opacity="0.1" />
                        {/* Line */}
                        <path d="M0,50 Q15,45 30,55 T60,30 T85,35 T100,10" fill="none" stroke="#3b82f6" strokeWidth="2" vectorEffect="non-scaling-stroke" />

                        {/* Points */}
                        <circle cx="0" cy="50" r="3" fill="#3b82f6" />
                        <circle cx="15" cy="45" r="3" fill="#3b82f6" />
                        <circle cx="30" cy="55" r="3" fill="#3b82f6" />
                        <circle cx="45" cy="42" r="3" fill="#3b82f6" />
                        <circle cx="60" cy="30" r="3" fill="#3b82f6" />
                        <circle cx="75" cy="38" r="3" fill="#3b82f6" />
                        <circle cx="85" cy="35" r="3" fill="#3b82f6" />
                        <circle cx="100" cy="10" r="3" fill="#3b82f6" />
                    </svg>

                    <defs>
                        <linearGradient id="blue-gradient" x1="0" x2="0" y1="0" y2="1">
                            <stop offset="0%" stopColor="#3b82f6" />
                            <stop offset="100%" stopColor="transparent" />
                        </linearGradient>
                    </defs>

                    {/* X Axis */}
                    <div className="absolute bottom-0 left-10 right-0 flex justify-between text-xs text-gray-500 pt-2">
                        <span>Jul</span><span>Aug</span><span>Sep</span><span>Oct</span><span>Nov</span><span>Dec</span><span>Jan</span><span>Feb</span>
                    </div>
                </div>
            </div>
        </div>
    </div>
);

const HomeExtended = () => {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('Dashboard');

    const handleTabClick = (tabName) => {
        if (tabName === 'Verify') {
            if (!auth.currentUser) {
                navigate('/auth');
                return;
            }
        }
        setActiveTab(tabName);
    };

    // ----------- Verify Tab Existing Logic -----------
    const [stage, setStage] = useState(0);
    const [searchText, setSearchText] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [resultData, setResultData] = useState(null);

    const [showRecent, setShowRecent] = useState(false);
    const [recentSearches, setRecentSearches] = useState([]);

    const [micStage, setMicStage] = useState(0);
    const [micLanguage, setMicLanguage] = useState('en-US');
    const [transcript, setTranscript] = useState('');

    const recognitionRef = useRef(null);
    const transcriptRef = useRef('');
    const silenceTimerRef = useRef(null);

    useEffect(() => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition && !recognitionRef.current) {
            recognitionRef.current = new SpeechRecognition();
            recognitionRef.current.continuous = true;
            recognitionRef.current.interimResults = true;
        }

        const handleClickOutside = () => setShowRecent(false);
        document.addEventListener('click', handleClickOutside);

        const handlePopState = () => {
            setStage(0);
            setMicStage(0);
            setShowRecent(false);
        };
        window.addEventListener('popstate', handlePopState);

        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (user) {
                const searches = await getRecentSearches(user.uid);
                setRecentSearches(searches);
            }
        });

        return () => {
            document.removeEventListener('click', handleClickOutside);
            window.removeEventListener('popstate', handlePopState);
            unsubscribe();
        };
    }, []);

    const handleLogout = async () => {
        try {
            await logOut();
            navigate('/');
        } catch (error) {
            console.error(error);
        }
    };

    const handleSearchClick = (e) => {
        e.stopPropagation();
        if (stage === 0 && micStage === 0) {
            window.history.pushState({ searchActive: true }, '');
            setStage(1);
            setShowRecent(true);
        } else if (stage === 1 && micStage === 0) {
            setShowRecent(true);
        }
    };

    const handleKeyDown = async (e) => {
        if (e.key === 'Enter' && searchText.trim() !== '' && micStage === 0) {
            performSearch(searchText);
        } else if (e.key === 'Escape') {
            setShowRecent(false);
        }
    };

    const performSearch = async (query) => {
        setStage(2);
        setShowRecent(false);
        setIsLoading(true);
        try {
            if (auth.currentUser && query.trim() !== "") {
                await saveRecentSearch(auth.currentUser.uid, query);
                setRecentSearches(prev => {
                    let next = prev.filter(item => item !== query);
                    next.unshift(query);
                    return next.slice(0, 3);
                });
            }
            const data = await verifyTitle(query);
            setResultData(data);
        } finally {
            setIsLoading(false);
        }
    };

    const handleMicClick = (e) => {
        e.stopPropagation();
        if (micStage === 0) {
            setMicStage(1);
            if (stage === 0) {
                window.history.pushState({ searchActive: true }, '');
                setStage(1);
            }
        } else if (micStage === 2) {
            stopListening();
        } else if (micStage === 1) {
            setMicStage(0);
        }
    };

    const handleLanguageSelect = (langCode, e) => {
        e.stopPropagation();
        setMicLanguage(langCode);
        setMicStage(2);
        setTranscript('');
        transcriptRef.current = '';

        if (recognitionRef.current) {
            recognitionRef.current.lang = langCode;

            const startSilenceTimer = () => {
                clearTimeout(silenceTimerRef.current);
                silenceTimerRef.current = setTimeout(() => {
                    if (recognitionRef.current) {
                        recognitionRef.current.stop();
                    }
                }, 2500);
            };

            recognitionRef.current.onstart = () => {
                startSilenceTimer();
            };

            recognitionRef.current.onresult = (event) => {
                startSilenceTimer();
                let currentTranscript = '';
                for (let i = 0; i < event.results.length; i++) {
                    currentTranscript += event.results[i][0].transcript;
                }
                setTranscript(currentTranscript);
                transcriptRef.current = currentTranscript;
            };

            recognitionRef.current.onend = () => {
                clearTimeout(silenceTimerRef.current);
                setMicStage(0);
                if (transcriptRef.current.trim() !== '') {
                    setSearchText(transcriptRef.current);
                    performSearch(transcriptRef.current);
                }
                setTranscript('');
                transcriptRef.current = '';
            };

            try {
                recognitionRef.current.start();
            } catch (error) {
                console.error("Speech recognition error:", error);
                setMicStage(0);
                clearTimeout(silenceTimerRef.current);
            }
        }
    };

    const stopListening = () => {
        clearTimeout(silenceTimerRef.current);
        if (recognitionRef.current) {
            recognitionRef.current.stop();
        }
    };
    // ----------- End Verify Tab Logic -----------

    return (
        <div className="relative w-full min-h-screen bg-[#240a2b] text-white font-['Space_Grotesk'] overflow-y-auto">

            <style>{`
                @keyframes fadeInUp {
                    from { opacity: 0; transform: translate(-50%, 20px) }
                    to { opacity: 1; transform: translate(-50%, 0) }
                }
                .fade-in-up {
                    animation: fadeInUp 0.5s ease-out forwards;
                }
                @keyframes fadeInUpRel {
                    from { opacity: 0; transform: translateY(20px) }
                    to { opacity: 1; transform: translateY(0) }
                }
                .fade-in-up-rel {
                    animation: fadeInUpRel 0.5s ease-out forwards;
                }
            `}</style>

            {/* Logo */}
            <h1
                className={`absolute font-bold tracking-wider transition-all duration-700 ease-in-out z-[100] 
                    ${(activeTab !== 'Verify' || stage === 0)
                        ? 'text-2xl sm:text-3xl top-8 left-8 sm:left-12'
                        : 'text-2xl sm:text-3xl top-[90px] left-1/2 -translate-x-1/2'
                    }`}
            >
                iterai
            </h1>

            {/* Top Navigation Tabs */}
            <div className={`absolute left-1/2 -translate-x-1/2 flex items-center gap-2 sm:gap-4 z-[100] bg-[#1a1a1b]/80 backdrop-blur-md px-2 py-1.5 rounded-full border border-white/10 shadow-xl transition-all duration-700 ease-in-out
                ${(activeTab !== 'Verify' || stage === 0) ? 'top-8 opacity-100' : '-top-20 opacity-0 pointer-events-none'}
            `}>
                {['Dashboard', 'Verify', 'Application', 'Analysis'].map(t => (
                    <button
                        key={t}
                        onClick={() => handleTabClick(t)}
                        className={`px-4 sm:px-6 py-2 rounded-full border transition-all text-sm sm:text-base font-medium ${activeTab === t
                            ? 'bg-transparent text-white border-white shadow-[0_0_15px_rgba(255,255,255,0.3)]'
                            : 'border-transparent text-gray-400 hover:text-white hover:bg-white/5'
                            }`}
                    >
                        {t}
                    </button>
                ))}
            </div>

            {/* Auth Button */}
            {auth.currentUser ? (
                <button
                    onClick={handleLogout}
                    className={`absolute z-[100] top-8 right-8 sm:right-12 px-6 py-2 bg-white text-black font-semibold rounded-full hover:bg-gray-200 transition-all duration-700 ease-in-out
                        ${(activeTab !== 'Verify' || stage === 0) ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'}
                    `}
                >
                    Log Out
                </button>
            ) : (
                <button
                    onClick={() => navigate('/auth')}
                    className={`absolute z-[100] top-8 right-8 sm:right-12 px-6 py-2 bg-[#5c24f9] text-white font-semibold rounded-full hover:bg-[#4a1cd0] transition-all duration-700 ease-in-out shadow-[0_0_15px_rgba(92,36,249,0.4)]
                        ${(activeTab !== 'Verify' || stage === 0) ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'}
                    `}
                >
                    Sign In
                </button>
            )}


            {/* Content Tabs */}
            {activeTab === 'Dashboard' && <DashboardTab handleTabClick={handleTabClick} />}
            {activeTab === 'Application' && <ApplicationTab />}
            {activeTab === 'Analysis' && <AnalysisTab />}

            {/* The existing Verify (Home) contents */}
            {activeTab === 'Verify' && (
                <>
                    {/* Tagline */}
                    <div
                        className={`absolute w-full text-center transition-all duration-700 ease-in-out left-1/2 -translate-x-1/2 z-10
                            ${stage === 0 ? 'top-[35%] sm:top-[40%] opacity-100 scale-100' : 'top-[20%] opacity-0 scale-95 pointer-events-none'}
                        `}
                    >
                        <h2 className="text-5xl sm:text-7xl font-['Oswald'] font-medium tracking-wide">
                            Identity, Guarded.
                        </h2>
                    </div>

                    {/* Search Bar Container */}
                    <div
                        className={`absolute left-1/2 -translate-x-1/2 w-[90%] sm:w-[600px] lg:w-[800px] z-20 transition-all duration-700 ease-in-out
                            ${stage === 0 ? 'top-[55%] sm:top-[60%]' : stage === 1 ? (micStage > 0 ? 'top-[65%] -translate-y-1/2' : 'top-1/2 -translate-y-1/2') : 'top-[22%] sm:top-[20%]'}
                        `}
                    >
                        {/* Language Selection Popover */}
                        {micStage === 1 && (
                            <div className="absolute bottom-[calc(100%+16px)] left-1/2 -translate-x-1/2 w-[80%] sm:w-[60%] flex flex-col gap-2 z-30">
                                <button
                                    className="bg-black border border-gray-800 text-white py-3 rounded-full w-full text-center hover:bg-gray-900 transition font-medium"
                                    onClick={(e) => handleLanguageSelect('hi-IN', e)}
                                >
                                    Hindi
                                </button>
                                <button
                                    className="bg-black border border-gray-800 text-white py-3 rounded-full w-full text-center hover:bg-gray-900 transition font-medium"
                                    onClick={(e) => handleLanguageSelect('en-US', e)}
                                >
                                    English
                                </button>
                            </div>
                        )}

                        {/* Recent Searches */}
                        {stage === 1 && showRecent && micStage === 0 && recentSearches.length > 0 && (
                            <div className="absolute top-[calc(100%+16px)] left-[8%] flex flex-col gap-3 z-30 items-start w-[80%] max-w-[400px]">
                                {recentSearches.map((item, index) => (
                                    <button
                                        key={index}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setSearchText(item);
                                            performSearch(item);
                                        }}
                                        className="bg-white/30 border border-white/20 backdrop-blur-md text-white/90 font-medium px-6 py-3 rounded-[24px] rounded-tl-[8px] hover:bg-white/40 transition-all text-left truncate max-w-full shadow-[0_8px_32px_rgba(0,0,0,0.15)]"
                                        style={{
                                            animationDelay: `${index * 0.1}s`
                                        }}
                                    >
                                        {item}
                                    </button>
                                ))}
                            </div>
                        )}

                        {/* Active Listening Transcript Popover */}
                        {micStage === 2 && (
                            <div className="absolute bottom-[calc(100%+16px)] left-1/2 -translate-x-1/2 w-[90%] bg-[#0a0a0a] border border-gray-800 text-white p-6 rounded-[24px] shadow-2xl min-h-[100px] z-30">
                                <p className="text-xl sm:text-2xl font-light leading-relaxed">
                                    {transcript || <span className="text-gray-500">Listening...</span>}
                                </p>
                            </div>
                        )}

                        <div className="relative w-full">
                            <input
                                type="text"
                                placeholder={micStage === 1 ? "Select Language" : micStage === 2 ? "Yo Can Speak Now" : "Enter proposed publication title..."}
                                value={micStage === 0 ? searchText : ''}
                                onChange={(e) => {
                                    if (micStage === 0) {
                                        setSearchText(e.target.value);
                                        setShowRecent(true);
                                    }
                                }}
                                onClick={handleSearchClick}
                                onKeyDown={handleKeyDown}
                                readOnly={micStage > 0}
                                className="w-full bg-[#1a1a1b] border-[2px] border-white rounded-full px-8 py-4 sm:py-5 text-white text-lg placeholder-gray-400 focus:outline-none transition-all shadow-lg pr-36"
                            />
                            <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center justify-center gap-3">
                                {/* Selected Language Capsule */}
                                {micStage === 2 && (
                                    <span className="bg-[#5c24f9] text-white text-sm px-4 py-1 rounded-full font-medium">
                                        {micLanguage === 'en-US' ? 'English' : 'Hindi'}
                                    </span>
                                )}

                                {/* Mic Icon */}
                                {stage !== 2 && (
                                    <button
                                        onClick={handleMicClick}
                                        className={`flex items-center justify-center transition-all ${micStage > 0
                                            ? 'bg-[#5c24f9] text-white p-2.5 rounded-full'
                                            : 'text-gray-400 hover:text-white p-2'
                                            }`}
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                            <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"></path>
                                            <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
                                            <line x1="12" y1="19" x2="12" y2="22"></line>
                                        </svg>
                                    </button>
                                )}

                                {isLoading ? (
                                    <div className="flex space-x-1 justify-center items-center h-full mr-2">
                                        <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"></div>
                                        <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                                        <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                                    </div>
                                ) : resultData && stage === 2 ? (
                                    <div className="flex items-center gap-2 mr-2">
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setStage(1);
                                                setMicStage(1);
                                                setSearchText('');
                                            }}
                                            className="text-gray-400 hover:text-white p-2 transition-all mr-2"
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"></path>
                                                <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
                                                <line x1="12" y1="19" x2="12" y2="22"></line>
                                            </svg>
                                        </button>
                                        {resultData.status === 'success' ? (
                                            <div className="bg-green-500 rounded-full h-8 w-8 flex items-center justify-center">
                                                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="black" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                                    <polyline points="20 6 9 17 4 12"></polyline>
                                                </svg>
                                            </div>
                                        ) : (
                                            <div className="bg-red-600 rounded-full h-8 w-8 flex items-center justify-center">
                                                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="black" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                                    <line x1="18" y1="6" x2="6" y2="18"></line>
                                                    <line x1="6" y1="6" x2="18" y2="18"></line>
                                                </svg>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <span className="text-white mr-2">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                            <circle cx="11" cy="11" r="8"></circle>
                                            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                                        </svg>
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Results Rectangle */}
                    <div
                        className={`absolute left-1/2 -translate-x-1/2 w-[90%] sm:w-[600px] lg:w-[800px] bg-[#1a1a1b] border-[2px] border-white rounded-[30px] p-8 shadow-2xl transition-all duration-700 ease-in-out z-10 flex flex-col justify-between
                            ${stage === 2 ? 'top-[35%] sm:top-[33%] opacity-100 scale-100' : 'top-[45%] opacity-0 scale-95 pointer-events-none'}
                            ${resultData && !isLoading ? 'min-h-[350px]' : 'h-[50vh]'}
                        `}
                    >
                        {!isLoading && resultData ? (
                            <div className="flex flex-col h-full flex-1 w-full justify-between">
                                <div className="flex flex-col text-left text-white w-full relative">
                                    {/* Status Indicator inside Results Rectangle */}
                                    <div className={`flex items-center gap-3 font-medium text-xl sm:text-2xl mb-8
                                        ${resultData.status !== 'error' ? 'text-green-500' : 'text-red-500'}
                                    `}>
                                        {resultData.status !== 'error' ? (
                                            <>
                                                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
                                                <span>Verification Successful</span>
                                            </>
                                        ) : (
                                            <>
                                                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
                                                <span>Verification Failed</span>
                                            </>
                                        )}
                                    </div>
                                    {resultData.verification_probability !== 0 && (
                                        <div className="flex items-baseline gap-4 mb-4">
                                            <span className="text-6xl sm:text-7xl font-semibold tracking-tight">{resultData.verification_probability}%</span>
                                            <span className="text-lg sm:text-xl font-light">Naming Scheme Probability</span>
                                        </div>
                                    )}

                                    <p className={`text-2xl sm:text-3xl mb-4 font-normal ${resultData.verification_probability === 0 ? 'text-red-500' : resultData.verification_probability === 100 ? 'text-green-500' : ''}`}>
                                        {resultData.feedback}
                                    </p>

                                    {resultData.rejection_reasons && resultData.rejection_reasons.length > 0 && (
                                        <div className="text-lg sm:text-xl font-light mb-8 text-gray-200">
                                            {resultData.rejection_reasons.length === 1 ? (
                                                <p>{resultData.rejection_reasons[0]}</p>
                                            ) : (
                                                <ul className="list-none space-y-1">
                                                    {resultData.rejection_reasons.map((reason, index) => (
                                                        <li key={index}>{reason}</li>
                                                    ))}
                                                </ul>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {resultData.similarity_percentage !== 100 && resultData.verification_probability !== 100 && (
                                    <div className="relative w-full bg-[#d0d0d0] rounded-full h-8 overflow-hidden mt-auto">
                                        {/* The filling portion */}
                                        <div
                                            className="absolute top-0 left-0 h-full bg-[#5c24f9] transition-all duration-1000"
                                            style={{ width: `${resultData.similarity_percentage}%` }}
                                        ></div>
                                        {/* The centered text overlay */}
                                        <div className="absolute inset-0 flex items-center justify-center text-black font-medium z-10 pointer-events-none">
                                            similarities
                                        </div>
                                    </div>
                                )}
                            </div>
                        ) : null}
                    </div>
                </>
            )}

            {/* Footer */}
            <div className="fixed bottom-8 left-1/2 -translate-x-1/2 text-gray-500 text-xs text-center w-full pointer-events-none z-[100]">
                2026 iterai | All Rights Reserved
            </div>
        </div>
    );
};

export default HomeExtended;
