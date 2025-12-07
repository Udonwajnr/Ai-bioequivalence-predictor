
import React, { useState, useCallback, useEffect } from 'react';
import type { FormulationData, PredictionResult, PredictionRecord, Page, UserProfile, SharedData } from './types';
import { predictBioequivalence } from './services/geminiService';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import Analytics from './pages/Analytics';
import Settings from './pages/Settings';
import BioequivalenceForecast from './pages/BioequivalenceForecast';
import FormulationInput from './components/FormulationInput';
import ResultDisplay from './components/ResultDisplay';
import Header from './components/Header';

const initialHistory: PredictionRecord[] = [
    {
        id: '2024-08-01T10:00:00.000Z',
        timestamp: new Date('2024-08-01T10:00:00.000Z').toLocaleString(),
        referenceData: {
            brandName: 'Flagyl',
            drugStrength: '200mg',
            dosageForm: 'Tablet',
            drugDiameter: 1.0,
            thickness: 0.4,
            hardness: 6.0,
            friability: 0.1,
            ph: 6.8,
            disintegration: 10,
            dissolution: 20,
            percentageDrugRelease: 95,
            drugReleaseTime: 30,
        },
        testData: {
            brandName: 'Metronidazole (Generic)',
            drugStrength: '200mg',
            dosageForm: 'Tablet',
            drugDiameter: 1.0,
            thickness: 0.4,
            hardness: 5.8,
            friability: 0.12,
            ph: 6.8,
            disintegration: 11,
            dissolution: 22,
            percentageDrugRelease: 92,
            drugReleaseTime: 30,
        },
        result: {
            likelihood: 92,
            justification: 'The test formulation shows very similar physicochemical properties to the reference drug. Dimensions, hardness, and disintegration times are well-matched, leading to a high probability of bioequivalence.',
        },
    },
    {
        id: '2024-08-02T14:30:00.000Z',
        timestamp: new Date('2024-08-02T14:30:00.000Z').toLocaleString(),
        referenceData: {
            brandName: 'Tylenol',
            drugStrength: '500mg',
            dosageForm: 'Tablet',
            drugDiameter: 1.2,
            thickness: 0.5,
            hardness: 7.0,
            friability: 0.05,
            ph: 5.5,
            disintegration: 15,
            dissolution: 15,
            percentageDrugRelease: 90,
            drugReleaseTime: 30,
        },
        testData: {
            brandName: 'Paracetamol (Generic)',
            drugStrength: '500mg',
            dosageForm: 'Tablet',
            drugDiameter: 1.2,
            thickness: 0.55,
            hardness: 8.5,
            friability: 0.02,
            ph: 5.5,
            disintegration: 20,
            dissolution: 35,
            percentageDrugRelease: 80,
            drugReleaseTime: 30,
        },
        result: {
            likelihood: 75,
            justification: 'While dimensions are similar, the test product has higher hardness and prolonged disintegration (20 min vs 15 min), which correlates with the slower dissolution rate. This may slightly delay absorption but is moderately likely to be bioequivalent overall.',
        },
    },
    {
        id: '2024-08-03T09:15:00.000Z',
        timestamp: new Date('2024-08-03T09:15:00.000Z').toLocaleString(),
        referenceData: {
            brandName: 'Advil',
            drugStrength: '400mg',
            dosageForm: 'Tablet',
            drugDiameter: 0.8,
            thickness: 0.3,
            hardness: 4.0,
            friability: 0.2,
            ph: 7.2,
            disintegration: 5,
            dissolution: 45,
            percentageDrugRelease: 98,
            drugReleaseTime: 45,
        },
        testData: {
            brandName: 'Ibuprofen (Generic)',
            drugStrength: '400mg',
            dosageForm: 'Tablet',
            drugDiameter: 0.9,
            thickness: 0.35,
            hardness: 10.0,
            friability: 0.0,
            ph: 7.4,
            disintegration: 30,
            dissolution: 70,
            percentageDrugRelease: 65,
            drugReleaseTime: 45,
        },
        result: {
            likelihood: 35,
            justification: 'The test product exhibits significantly higher hardness and disintegration time (30 min vs 5 min) compared to the reference. This substantial difference in disintegration kinetics is very likely to result in lower bioavailability, indicating a low likelihood of bioequivalence.',
        },
    },
];

const defaultProfile: UserProfile = {
    name: 'Demo User',
    avatar: 'https://avatar.vercel.sh/user.png'
};


// Component to display shared results
const SharedResultView: React.FC<{ data: SharedData; userProfile: UserProfile }> = ({ data, userProfile }) => {
    // FIX: The FormulationInput component expects an `onChange` prop, not `setData`.
    // Also, the `errors` prop is required.
    // Dummy onChange handler since we are in read-only mode
    const dummyOnChange = () => {};

    return (
        <div className="max-w-7xl mx-auto space-y-8">
            <Header 
                title="Shared Prediction Result"
                subtitle={`Viewing a bioequivalence forecast generated on ${new Date(data.timestamp).toLocaleDateString()}.`}
                userProfile={userProfile}
            />
            
            <div className="bg-indigo-50 border-l-4 border-indigo-500 p-4 rounded-md shadow-md">
                <p className="text-indigo-800 font-medium">
                    You are viewing a shared read-only result. <a href="/" className="underline hover:text-indigo-900">Return to Dashboard</a> to create your own forecast.
                </p>
            </div>

            <ResultDisplay result={data.result} />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8 opacity-90">
                <FormulationInput
                    title="Reference"
                    data={data.reference}
                    onChange={dummyOnChange}
                    errors={{}}
                    readOnly={true}
                />
                <FormulationInput
                    title="Test"
                    data={data.test}
                    onChange={dummyOnChange}
                    errors={{}}
                    readOnly={true}
                />
            </div>
        </div>
    );
};


const App: React.FC = () => {
    const [currentPage, setCurrentPage] = useState<Page>('dashboard');
    const [history, setHistory] = useState<PredictionRecord[]>([]);
    const [userProfile, setUserProfile] = useState<UserProfile>(defaultProfile);
    const [sharedData, setSharedData] = useState<SharedData | null>(null);

    // Initial load and Hash change listener for shared links
    useEffect(() => {
        const handleHashChange = () => {
            const hash = window.location.hash;
            if (hash.startsWith('#/share')) {
                const params = new URLSearchParams(hash.split('?')[1]);
                const encodedData = params.get('data');
                if (encodedData) {
                    try {
                        // Decode: Base64 -> URI string -> JSON string -> Object
                        const jsonStr = decodeURIComponent(escape(atob(encodedData)));
                        const data: SharedData = JSON.parse(jsonStr);
                        setSharedData(data);
                        setCurrentPage('shared');
                    } catch (error) {
                        console.error("Failed to decode shared data:", error);
                        alert("Invalid share link.");
                        window.location.hash = '';
                        setCurrentPage('dashboard');
                    }
                }
            } else if (currentPage === 'shared') {
                // If hash is cleared but we are on shared page, go back to dashboard
                setCurrentPage('dashboard');
                setSharedData(null);
            }
        };

        // Check on mount
        handleHashChange();

        // Listen for changes
        window.addEventListener('hashchange', handleHashChange);
        return () => window.removeEventListener('hashchange', handleHashChange);
    }, [currentPage]);


    useEffect(() => {
        try {
            const storedHistory = localStorage.getItem('predictionHistory');
            if (storedHistory) {
                setHistory(JSON.parse(storedHistory));
            } else {
                setHistory(initialHistory);
            }

            const storedProfile = localStorage.getItem('userProfile');
            if(storedProfile) {
                setUserProfile(JSON.parse(storedProfile));
            }

        } catch (error) {
            console.error("Failed to load data from localStorage:", error);
            setHistory(initialHistory);
            setUserProfile(defaultProfile);
        }
    }, []);

    const updateHistory = useCallback((newHistory: PredictionRecord[]) => {
        setHistory(newHistory);
        try {
            localStorage.setItem('predictionHistory', JSON.stringify(newHistory));
        } catch (error) {
            console.error("Failed to save history to localStorage:", error);
        }
    }, []);

    const handleUpdateProfile = useCallback((newProfile: UserProfile) => {
        setUserProfile(newProfile);
         try {
            localStorage.setItem('userProfile', JSON.stringify(newProfile));
        } catch (error) {
            console.error("Failed to save profile to localStorage:", error);
        }
    }, []);
    
    const handlePrediction = useCallback(async (referenceData: FormulationData, testData: FormulationData): Promise<PredictionResult> => {
        // Return prediction result without saving automatically
        return await predictBioequivalence(referenceData, testData);
    }, []);

    const handleSavePrediction = useCallback((referenceData: FormulationData, testData: FormulationData, result: PredictionResult) => {
        const newRecord: PredictionRecord = {
            id: new Date().toISOString(),
            timestamp: new Date().toLocaleString(),
            referenceData,
            testData,
            result,
        };
        // Use functional update to ensure we always append to the latest history state
        setHistory((prevHistory) => {
            const updatedHistory = [newRecord, ...prevHistory];
            try {
                localStorage.setItem('predictionHistory', JSON.stringify(updatedHistory));
            } catch (error) {
                console.error("Failed to save history to localStorage:", error);
            }
            return updatedHistory;
        });
    }, []);
    
    const handleClearHistory = useCallback(() => {
        updateHistory([]);
    }, [updateHistory]);

    const handleNavigate = (page: Page) => {
        window.location.hash = ''; // Clear hash when navigating manually
        setCurrentPage(page);
    };

    const renderPage = () => {
        switch (currentPage) {
            case 'shared':
                return sharedData ? <SharedResultView data={sharedData} userProfile={userProfile} /> : <div className="p-8 text-center">Loading shared result...</div>;
            case 'bioequivalence-forecast':
                return <BioequivalenceForecast 
                            onPredict={handlePrediction} 
                            onSave={handleSavePrediction}
                            userProfile={userProfile} 
                        />;
            case 'analytics':
                return <Analytics history={history} userProfile={userProfile} />;
            case 'settings':
                return <Settings 
                            historyCount={history.length} 
                            onClearHistory={handleClearHistory}
                            userProfile={userProfile}
                            onUpdateProfile={handleUpdateProfile}
                        />;
            case 'dashboard':
            default:
                return <Dashboard history={history} userProfile={userProfile} onNavigate={handleNavigate} />;
        }
    };

    return (
        <div className="flex min-h-screen bg-slate-100 text-slate-800">
            <Sidebar currentPage={currentPage} onNavigate={handleNavigate} />
            <div className="flex-1 flex flex-col">
                <main className="flex-1 p-4 sm:p-6 md:p-8 overflow-y-auto">
                    {renderPage()}
                </main>
            </div>
        </div>
    );
}

export default App;
