import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { logOut } from '../models/authModel';
import { verifyTitle } from '../models/fetch';
import { auth } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { getRecentSearches, saveRecentSearch } from '../models/dbModel';

const Home = () => {
    const navigate = useNavigate();
    const [stage, setStage] = useState(0); // 0: idle, 1: focused, 2: searched
    const [searchText, setSearchText] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [resultData, setResultData] = useState(null);

    const [showRecent, setShowRecent] = useState(false);
    const [recentSearches, setRecentSearches] = useState([]);

    // Microphone states
    const [micStage, setMicStage] = useState(0); // 0: idle, 1: selecting lang, 2: listening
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
                }, 2500); // 2.5 seconds of silence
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
            recognitionRef.current.stop(); // This triggers onend which runs the search
        }
    };

    return (
        <div className="relative w-full min-h-screen bg-[#240a2b] text-white font-['Space_Grotesk'] overflow-hidden">

            {/* Logo */}
            <h1
                className={`absolute font-bold tracking-wider transition-all duration-700 ease-in-out z-20 
                    ${stage === 0
                        ? 'text-2xl sm:text-3xl top-8 left-8 sm:left-12'
                        : 'text-2xl sm:text-3xl top-12 left-1/2 -translate-x-1/2'
                    }`}
            >
                iterai
            </h1>



            {/* Logout Button */}
            <button
                onClick={handleLogout}
                className={`absolute z-20 top-8 right-8 sm:right-12 px-6 py-2 bg-white text-black font-semibold rounded-full hover:bg-gray-200 transition-all duration-700 ease-in-out
                    ${stage === 0 ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'}
                `}
            >
                Log Out
            </button>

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

            {/* Footer */}
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 text-gray-500 text-xs text-center w-full">
                2026 iterai | All Rights Reserved
            </div>
        </div>
    );
};

export default Home;
