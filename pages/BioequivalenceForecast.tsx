
import React, { useState, useCallback, useEffect, useRef } from 'react';
import type { FormulationData, PredictionResult, UserProfile, SharedData } from '../types';
import Header from '../components/Header';
import FormulationInput from '../components/FormulationInput';
import ResultDisplay from '../components/ResultDisplay';
import { ArrowRightIcon } from '../components/icons/Icons';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Cell, ReferenceArea, Label } from 'recharts';
import html2canvas from 'html2canvas';
import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } from 'docx';

interface BioequivalenceForecastProps {
    onPredict: (referenceData: FormulationData, testData: FormulationData) => Promise<PredictionResult>;
    onSave: (referenceData: FormulationData, testData: FormulationData, result: PredictionResult) => void;
    userProfile: UserProfile;
}

const initialFormulationState: FormulationData = {
    brandName: '',
    drugStrength: '',
    dosageForm: '',
    drugDiameter: 0.0,
    thickness: 0.0,
    hardness: 0.0,
    friability: 0.0,
    ph: 7.0,
    disintegration: 0,
    dissolution: 30,
    percentageDrugRelease: 0,
    drugReleaseTime: 0,
};

const STORAGE_KEY = 'bioequivalence_draft';
const TEMPLATE_STORAGE_KEY = 'bioequivalence_templates';

interface SavedTemplate {
    id: string;
    name: string;
    reference: FormulationData;
    test: FormulationData;
}

// --- Validation Rules ---
type ValidationRules = {
    [K in keyof FormulationData]?: {
        min?: number;
        max?: number;
        required?: boolean;
        message: string;
    };
};

const validationRules: ValidationRules = {
  brandName: { required: true, message: 'Brand name is required.' },
  drugStrength: { required: true, message: 'Drug strength is required.' },
  dosageForm: { required: true, message: 'Dosage form is required.' },
  drugDiameter: { min: 0, max: 10, message: 'Must be between 0 and 10.' },
  thickness: { min: 0, max: 5, message: 'Must be between 0 and 5.' },
  hardness: { min: 0, max: 100, message: 'Must be between 0 and 100.' },
  friability: { min: 0, max: 10, message: 'Must be between 0 and 10.' },
  ph: { min: 0, max: 14, message: 'Must be between 0 and 14.' },
  disintegration: { min: 0, max: 240, message: 'Must be between 0 and 240.' },
  dissolution: { min: 0, max: 480, message: 'Must be between 0 and 480.' },
  percentageDrugRelease: { min: 0, max: 200, message: 'Must be between 0 and 200.' },
  drugReleaseTime: { min: 0, max: 1440, message: 'Must be between 0 and 1440.' },
};


// --- ProgressBar Sub-Component ---
const ProgressBar: React.FC<{ progress: number }> = ({ progress }) => {
    const getStatusText = (p: number) => {
        if (p < 30) return "Initializing analysis...";
        if (p < 60) return "Comparing physicochemical parameters...";
        if (p < 90) return "Consulting pharmacopoeia standards...";
        if (p < 100) return "Finalizing report...";
        return "Analysis Complete!";
    };

    return (
        <div className="w-full max-w-2xl mx-auto">
            <div className="flex justify-between mb-1">
                <span className="text-base font-medium text-blue-700">{getStatusText(progress)}</span>
                <span className="text-sm font-medium text-blue-700">{Math.round(progress)}%</span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-4 shadow-inner">
                <div 
                    className="bg-blue-600 h-4 rounded-full transition-all duration-300 ease-out" 
                    style={{ width: `${progress}%` }}
                ></div>
            </div>
        </div>
    );
};


// --- Comparative Analysis Sub-Component ---
const ComparativeAnalysis: React.FC<{ reference: FormulationData; test: FormulationData }> = ({ reference, test }) => {
    
    // Calculate Drug Release Ratio
    const refRelease = reference.percentageDrugRelease || 0.1; // avoid div by zero
    const testRelease = test.percentageDrugRelease || 0;
    const ratio = (testRelease / refRelease) * 100;
    const isWithinRange = ratio >= 80 && ratio <= 125;
    const VISUAL_SCALE_MAX = 150;
    
    // Calculate Acceptable Range Limits for Chart
    const lowerLimit = reference.percentageDrugRelease * 0.8;
    const upperLimit = reference.percentageDrugRelease * 1.25;

    // Data for Charts
    const disintegrationData = [
        { name: 'Reference', value: reference.disintegration, fill: '#64748b' }, // slate-500
        { name: 'Test', value: test.disintegration, fill: '#2563eb' }, // blue-600
    ];

    const dissolutionData = [
        { name: 'Reference', value: reference.dissolution, fill: '#64748b' },
        { name: 'Test', value: test.dissolution, fill: '#2563eb' },
    ];
    
    const drugReleaseData = [
        { name: 'Reference', value: reference.percentageDrugRelease, fill: '#64748b' },
        { name: 'Test', value: test.percentageDrugRelease, fill: '#2563eb' },
    ];

    const disintegrationRef = useRef<HTMLDivElement>(null);
    const dissolutionRef = useRef<HTMLDivElement>(null);
    const drugReleaseRef = useRef<HTMLDivElement>(null);

    const handleDownloadChart = async (ref: React.RefObject<HTMLDivElement>, filename: string, format: 'png' | 'jpeg') => {
        if (!ref.current) return;
        try {
            const canvas = await html2canvas(ref.current, { backgroundColor: '#ffffff' });
            const dataUrl = canvas.toDataURL(`image/${format}`);
            const link = document.createElement('a');
            link.href = dataUrl;
            link.download = `${filename}.${format === 'jpeg' ? 'jpg' : 'png'}`;
            link.click();
        } catch (error) {
            console.error("Failed to download chart", error);
        }
    };

    const DownloadButtons = ({ chartRef, name }: { chartRef: React.RefObject<HTMLDivElement>, name: string }) => (
        <div className="flex justify-center space-x-2 mb-2">
            <button 
                onClick={() => handleDownloadChart(chartRef, `${name}_chart`, 'jpeg')}
                className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-600 px-3 py-1 rounded border border-slate-300 transition-colors font-medium"
            >
                Download JPG
            </button>
            <button 
                onClick={() => handleDownloadChart(chartRef, `${name}_chart`, 'png')}
                className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-600 px-3 py-1 rounded border border-slate-300 transition-colors font-medium"
            >
                Download PNG
            </button>
        </div>
    );

    // Custom Tooltip Component
    const CustomChartTooltip = ({ active, payload, label, unit }: any) => {
        if (active && payload && payload.length) {
            const dataPoint = payload[0];
            return (
                <div className="bg-white p-3 border border-slate-100 shadow-xl rounded-lg text-sm z-50">
                    <p className="font-bold text-slate-800 border-b border-slate-100 pb-1 mb-2">{label} Formulation</p>
                    <div className="flex items-center gap-2">
                        <span 
                            className="block w-3 h-3 rounded-full shadow-sm" 
                            style={{ backgroundColor: dataPoint.payload.fill }}
                        />
                        <span className="text-slate-600 font-medium">Value:</span>
                        <span className="font-bold text-slate-800 text-base">
                            {dataPoint.value} <span className="text-xs text-slate-500 font-normal ml-0.5">{unit}</span>
                        </span>
                    </div>
                </div>
            );
        }
        return null;
    };

    return (
        <div className="space-y-8 animate-fade-in" style={{ animationDelay: '150ms' }}>
            
            {/* Drug Release Analysis */}
            <div className={`p-6 rounded-lg border-l-4 shadow-md ${isWithinRange ? 'bg-green-50 border-green-500' : 'bg-red-50 border-red-500'}`}>
                <h3 className={`text-lg font-bold mb-1 ${isWithinRange ? 'text-green-800' : 'text-red-800'}`}>
                    Drug Release Comparison
                </h3>
                <div className="mb-4 text-xs text-slate-500">
                    Standard: The relative drug release of the Test formulation must be within <strong>80-125%</strong> of the Reference formulation (BP/USP).
                </div>

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div>
                        <p className="text-sm text-slate-600 mb-1">
                            Reference Release: <span className="font-semibold">{reference.percentageDrugRelease}%</span>
                        </p>
                        <p className="text-sm text-slate-600 mb-1">
                            Test Release: <span className="font-semibold">{test.percentageDrugRelease}%</span>
                        </p>
                         <p className={`text-sm mt-1 font-medium ${isWithinRange ? 'text-green-600' : 'text-red-600'}`}>
                            {isWithinRange ? "Pass: Within Bioequivalence Limits" : "Warning: Outside Acceptance Limits"}
                        </p>
                    </div>
                    
                    {/* Visual Range Indicator */}
                    <div className="flex-1 max-w-lg w-full pt-4">
                        <div className="relative h-8"> 
                            <div 
                                className="absolute z-10 text-center" 
                                style={{ 
                                    left: `clamp(2%, ${(ratio / VISUAL_SCALE_MAX) * 100}%, 98%)`, 
                                    transform: 'translateX(-50%)' 
                                }}
                            >
                                <span className={`px-2 py-0.5 rounded-md text-sm font-bold ${isWithinRange ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{ratio.toFixed(1)}%</span>
                                <div className={`w-0 h-0 border-l-4 border-r-4 border-t-4 mx-auto mt-0.5 ${isWithinRange ? 'border-l-transparent border-r-transparent border-t-green-500' : 'border-l-transparent border-r-transparent border-t-red-500'}`}></div>
                            </div>
                        </div>
                        
                        <div className="flex h-3 w-full rounded-full overflow-hidden border border-slate-300">
                            <div className="bg-red-100" style={{ width: `${(80 / VISUAL_SCALE_MAX) * 100}%` }}></div>
                            <div className="bg-green-200" style={{ width: `${((125 - 80) / VISUAL_SCALE_MAX) * 100}%` }}></div>
                            <div className="bg-red-100" style={{ width: `${((VISUAL_SCALE_MAX - 125) / VISUAL_SCALE_MAX) * 100}%` }}></div>
                        </div>

                        <div className="relative h-4">
                            <span className="absolute text-xs text-slate-500 font-medium" style={{ left: `${(80 / VISUAL_SCALE_MAX) * 100}%`, transform: 'translateX(-50%)' }}>80%</span>
                            <span className="absolute text-[10px] font-bold text-green-700 whitespace-nowrap" style={{ left: `${(((125 + 80) / 2) / VISUAL_SCALE_MAX) * 100}%`, transform: 'translateX(-50%)' }}>Acceptable Range (BP/USP)</span>
                            <span className="absolute text-xs text-slate-500 font-medium" style={{ left: `${(125 / VISUAL_SCALE_MAX) * 100}%`, transform: 'translateX(-50%)' }}>125%</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Comparative Charts */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {/* Disintegration Chart */}
                <div className="bg-white p-6 rounded-lg shadow-md border border-slate-200 flex flex-col">
                    <div className="flex justify-between items-center mb-4">
                        <h4 className="text-md font-bold text-slate-700">Disintegration Time (min)</h4>
                    </div>
                    <div ref={disintegrationRef} className="h-64 w-full bg-white">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={disintegrationData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="name" />
                                <YAxis />
                                <RechartsTooltip 
                                    cursor={{fill: 'transparent'}}
                                    content={<CustomChartTooltip unit="min" />}
                                />
                                <Bar dataKey="value" name="Time (min)" radius={[4, 4, 0, 0]} barSize={50}>
                                    {disintegrationData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.fill} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                    <p className="text-xs text-center text-slate-500 mt-2 mb-2">Lower is generally faster onset.</p>
                    <DownloadButtons chartRef={disintegrationRef} name="disintegration" />
                </div>

                {/* Dissolution Chart */}
                <div className="bg-white p-6 rounded-lg shadow-md border border-slate-200 flex flex-col">
                    <div className="flex justify-between items-center mb-4">
                        <h4 className="text-md font-bold text-slate-700">Dissolution T85 (min)</h4>
                    </div>
                    <div ref={dissolutionRef} className="h-64 w-full bg-white">
                         <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={dissolutionData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="name" />
                                <YAxis />
                                <RechartsTooltip 
                                    cursor={{fill: 'transparent'}}
                                    content={<CustomChartTooltip unit="min" />}
                                />
                                <Bar dataKey="value" name="Time (min)" radius={[4, 4, 0, 0]} barSize={50}>
                                     {dissolutionData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.fill} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                    <p className="text-xs text-center text-slate-500 mt-2 mb-2">Time to 85% dissolution.</p>
                    <DownloadButtons chartRef={dissolutionRef} name="dissolution" />
                </div>
                
                {/* Percentage Drug Release Chart */}
                <div className="bg-white p-6 rounded-lg shadow-md border border-slate-200 flex flex-col">
                    <div className="flex justify-between items-center mb-4">
                        <h4 className="text-md font-bold text-slate-700">Drug Release (%)</h4>
                    </div>
                    <div ref={drugReleaseRef} className="h-64 w-full bg-white">
                         <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={drugReleaseData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="name" />
                                <YAxis domain={[0, (dataMax: number) => Math.max(dataMax + 10, upperLimit * 1.1)]} unit="%" />
                                
                                <ReferenceArea 
                                    y1={lowerLimit} 
                                    y2={upperLimit} 
                                    fill="#dcfce7" // green-100
                                    fillOpacity={0.6}
                                >
                                    <Label value="BP/USP Range (80-125%)" position="insideTopRight" fill="#15803d" fontSize={10} offset={10} />
                                </ReferenceArea>

                                <RechartsTooltip 
                                    cursor={{fill: 'transparent'}}
                                    content={<CustomChartTooltip unit="%" />}
                                />
                                <Bar dataKey="value" name="Release (%)" radius={[4, 4, 0, 0]} barSize={50}>
                                     {drugReleaseData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.fill} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                    <p className="text-xs text-center text-slate-500 mt-2 mb-2">Comparison at specified time point.</p>
                    <DownloadButtons chartRef={drugReleaseRef} name="drug_release" />
                </div>
            </div>
        </div>
    );
};


const BioequivalenceForecast: React.FC<BioequivalenceForecastProps> = ({ onPredict, onSave, userProfile }) => {
    const [referenceData, setReferenceData] = useState<FormulationData>({ ...initialFormulationState, brandName: 'ReferenceDrug' });
    const [testData, setTestData] = useState<FormulationData>({ ...initialFormulationState, brandName: 'TestDrug' });
    const [prediction, setPrediction] = useState<PredictionResult | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [progress, setProgress] = useState<number>(0);
    const progressIntervalRef = useRef<number | null>(null);
    
    // Validation state
    const [errors, setErrors] = useState<{
        reference: Partial<Record<keyof FormulationData, string>>;
        test: Partial<Record<keyof FormulationData, string>>;
    }>({ reference: {}, test: {} });
    
    // Template State
    const [templates, setTemplates] = useState<SavedTemplate[]>([]);
    const [isTemplateMenuOpen, setIsTemplateMenuOpen] = useState(false);
    const templateMenuRef = useRef<HTMLDivElement>(null);
    
    // Autosave state
    const [showRestorePrompt, setShowRestorePrompt] = useState<boolean>(false);
    const [draftData, setDraftData] = useState<{ reference: FormulationData, test: FormulationData, timestamp: number } | null>(null);

    // Close menus when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (templateMenuRef.current && !templateMenuRef.current.contains(event.target as Node)) {
                setIsTemplateMenuOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    // Load templates from localStorage
    useEffect(() => {
        const savedTemplates = localStorage.getItem(TEMPLATE_STORAGE_KEY);
        if (savedTemplates) {
            try {
                setTemplates(JSON.parse(savedTemplates));
            } catch (e) {
                console.error("Failed to parse templates", e);
            }
        }
    }, []);

    // Check for saved draft on mount
    useEffect(() => {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                if (parsed.reference && parsed.test) {
                    setDraftData(parsed);
                    setShowRestorePrompt(true);
                }
            } catch (e) {
                console.error("Failed to parse draft", e);
            }
        }
    }, []);

    // Autosave effect
    useEffect(() => {
        if (showRestorePrompt) return;

        const timer = setTimeout(() => {
            const dataToSave = {
                reference: referenceData,
                test: testData,
                timestamp: Date.now()
            };
            localStorage.setItem(STORAGE_KEY, JSON.stringify(dataToSave));
        }, 1000);

        return () => clearTimeout(timer);
    }, [referenceData, testData, showRestorePrompt]);

    const validateField = (name: keyof FormulationData, value: string | number): string => {
        const rule = validationRules[name];
        if (!rule) return '';

        if (rule.required && typeof value === 'string' && !value.trim()) {
            return rule.message;
        }
        
        if (typeof value === 'number') {
            if (rule.min !== undefined && value < rule.min) return rule.message;
            if (rule.max !== undefined && value > rule.max) return rule.message;
        }
        
        return '';
    };

    const validateForm = (data: FormulationData): Partial<Record<keyof FormulationData, string>> => {
        const formErrors: Partial<Record<keyof FormulationData, string>> = {};
        for (const key in validationRules) {
            const fieldKey = key as keyof FormulationData;
            const error = validateField(fieldKey, data[fieldKey]);
            if (error) {
                formErrors[fieldKey] = error;
            }
        }
        return formErrors;
    };
    
    const handleDataChange = (
        form: 'reference' | 'test',
        field: keyof FormulationData,
        value: string | number
    ) => {
        const setData = form === 'reference' ? setReferenceData : setTestData;
        setData(prev => ({ ...prev, [field]: value }));

        const errorMessage = validateField(field, value);
        setErrors(prev => ({
            ...prev,
            [form]: { ...prev[form], [field]: errorMessage || undefined }
        }));
    };


    const handleRestoreDraft = () => {
        if (draftData) {
            setReferenceData(draftData.reference);
            setTestData(draftData.test);
            // Reset results on restore to force new prediction
            setPrediction(null);
            setError(null);
            setErrors({ reference: {}, test: {} }); // Clear errors on restore
        }
        setShowRestorePrompt(false);
        setDraftData(null);
    };

    const handleDiscardDraft = () => {
        localStorage.removeItem(STORAGE_KEY);
        setShowRestorePrompt(false);
        setDraftData(null);
    };

    // Template Handlers
    const handleSaveTemplate = () => {
        const name = prompt("Enter a name for this template:");
        if (!name) return;
        
        const newTemplate: SavedTemplate = {
            id: Date.now().toString(),
            name,
            reference: referenceData,
            test: testData
        };
        
        const updatedTemplates = [...templates, newTemplate];
        setTemplates(updatedTemplates);
        localStorage.setItem(TEMPLATE_STORAGE_KEY, JSON.stringify(updatedTemplates));
        setIsTemplateMenuOpen(false);
        alert(`Template "${name}" saved successfully!`);
    };

    const handleLoadTemplate = (template: SavedTemplate) => {
        if (window.confirm(`Load template "${template.name}"? This will overwrite current inputs.`)) {
            setReferenceData(template.reference);
            setTestData(template.test);
            setIsTemplateMenuOpen(false);
            setErrors({ reference: {}, test: {} });
        }
    };

    const handleDeleteTemplate = (e: React.MouseEvent, id: string) => {
        e.stopPropagation();
        if (window.confirm("Are you sure you want to delete this template?")) {
            const updatedTemplates = templates.filter(t => t.id !== id);
            setTemplates(updatedTemplates);
            localStorage.setItem(TEMPLATE_STORAGE_KEY, JSON.stringify(updatedTemplates));
        }
    };


    const handlePrediction = useCallback(async () => {
        const refErrors = validateForm(referenceData);
        const testErrors = validateForm(testData);

        if (Object.keys(refErrors).length > 0 || Object.keys(testErrors).length > 0) {
            setErrors({ reference: refErrors, test: testErrors });
            setError("Please fix the validation errors before predicting.");
            return;
        }

        setIsLoading(true);
        setError(null);
        setPrediction(null);
        setIsTemplateMenuOpen(false);
        setProgress(0);

        if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);

        progressIntervalRef.current = window.setInterval(() => {
            setProgress(prev => {
                if (prev >= 95) {
                    if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
                    return 95;
                }
                const increment = prev > 80 ? 1 : (prev > 50 ? 3 : 5);
                return Math.min(prev + increment, 95);
            });
        }, 250);

        try {
            const result = await onPredict(referenceData, testData);
            if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
            setProgress(100);
            setPrediction(result);
            onSave(referenceData, testData, result);
        } catch (e) {
            setError(e instanceof Error ? e.message : 'An unknown error occurred.');
            setProgress(0);
        } finally {
            if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
            setTimeout(() => {
                setIsLoading(false);
            }, 500); // Give time for the 100% bar to be seen
        }
    }, [referenceData, testData, onPredict, onSave]);

    const handleClearInputs = useCallback(() => {
        setReferenceData({ ...initialFormulationState });
        setTestData({ ...initialFormulationState });
        setPrediction(null);
        setError(null);
        setIsTemplateMenuOpen(false);
        setErrors({ reference: {}, test: {} });
        localStorage.removeItem(STORAGE_KEY);
    }, []);


    const generateDOCX = async () => {
        if (!prediction) return;

        const createParagraph = (label: string, value: string | number) => {
            return new Paragraph({
                children: [
                    new TextRun({ text: `${label}: `, bold: true }),
                    new TextRun({ text: `${value}` }),
                ],
                spacing: { after: 100 }
            });
        };

        const doc = new Document({
            sections: [{
                properties: {},
                children: [
                    new Paragraph({
                        text: "Bioequivalence Prediction Report",
                        heading: HeadingLevel.HEADING_1,
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 200 }
                    }),
                    new Paragraph({
                        text: `Date: ${new Date().toLocaleString()}`,
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 300 }
                    }),

                    new Paragraph({
                        text: "Reference Formulation",
                        heading: HeadingLevel.HEADING_2,
                        spacing: { before: 200, after: 100 }
                    }),
                    createParagraph("Brand Name", referenceData.brandName),
                    createParagraph("Drug Strength", referenceData.drugStrength),
                    createParagraph("Dosage Form", referenceData.dosageForm),
                    createParagraph("Drug Diameter", `${referenceData.drugDiameter} cm`),
                    createParagraph("Thickness", `${referenceData.thickness} cm`),
                    createParagraph("Hardness", `${referenceData.hardness} KgF`),
                    createParagraph("Friability", `${referenceData.friability} g`),
                    createParagraph("pH", referenceData.ph),
                    createParagraph("Disintegration", `${referenceData.disintegration} min`),
                    createParagraph("Dissolution (T85)", `${referenceData.dissolution} min`),
                    createParagraph("Percentage Drug Release", `${referenceData.percentageDrugRelease} %`),
                    createParagraph("Time of Release", `${referenceData.drugReleaseTime} min`),

                    new Paragraph({
                        text: "Test Formulation",
                        heading: HeadingLevel.HEADING_2,
                        spacing: { before: 200, after: 100 }
                    }),
                    createParagraph("Brand Name", testData.brandName),
                    createParagraph("Drug Strength", testData.drugStrength),
                    createParagraph("Dosage Form", testData.dosageForm),
                    createParagraph("Drug Diameter", `${testData.drugDiameter} cm`),
                    createParagraph("Thickness", `${testData.thickness} cm`),
                    createParagraph("Hardness", `${testData.hardness} KgF`),
                    createParagraph("Friability", `${testData.friability} g`),
                    createParagraph("pH", testData.ph),
                    createParagraph("Disintegration", `${testData.disintegration} min`),
                    createParagraph("Dissolution (T85)", `${testData.dissolution} min`),
                    createParagraph("Percentage Drug Release", `${testData.percentageDrugRelease} %`),
                    createParagraph("Time of Release", `${testData.drugReleaseTime} min`),

                    new Paragraph({
                        text: "Prediction Result",
                        heading: HeadingLevel.HEADING_1,
                        spacing: { before: 400, after: 100 }
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({ text: "Likelihood: ", bold: true, size: 28 }),
                            new TextRun({ text: `${prediction.likelihood}%`, bold: true, size: 28, color: prediction.likelihood >= 80 ? "008000" : (prediction.likelihood >= 50 ? "FFA500" : "FF0000") }),
                        ],
                        spacing: { after: 200 }
                    }),
                    new Paragraph({
                        text: "Justification:",
                        heading: HeadingLevel.HEADING_3,
                        spacing: { after: 100 }
                    }),
                    new Paragraph({
                        text: prediction.justification,
                        spacing: { after: 200 }
                    }),
                ]
            }]
        });

        try {
            const blob = await Packer.toBlob(doc);
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = `bioequivalence_report_${Date.now()}.docx`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } catch (err) {
            console.error("Failed to generate DOCX", err);
            alert("Failed to generate document.");
        }
    };
    
    const isFormInvalid = Object.values(errors.reference).some(Boolean) || Object.values(errors.test).some(Boolean);
    const isButtonDisabled = isLoading || isFormInvalid;

    return (
        <div className="max-w-7xl mx-auto">
            <Header 
                title="Bioequivalence Forecast"
                subtitle="Input physicochemical parameters to predict the likelihood of bioequivalence."
                userProfile={userProfile}
            />

            {showRestorePrompt && draftData && (
                <div className="mb-6 bg-blue-50 border-l-4 border-blue-500 p-4 rounded-md shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between animate-fade-in">
                    <div className="flex items-center mb-3 sm:mb-0">
                        <div className="flex-shrink-0">
                            <svg className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                            </svg>
                        </div>
                        <div className="ml-3">
                            <p className="text-sm text-blue-700">
                                <span className="font-bold">Unsaved draft found.</span> Last modified on {new Date(draftData.timestamp).toLocaleString()}.
                            </p>
                        </div>
                    </div>
                    <div className="flex space-x-3 w-full sm:w-auto justify-end">
                        <button
                            onClick={handleDiscardDraft}
                            className="text-sm font-medium text-slate-600 hover:text-slate-800 transition-colors"
                        >
                            Discard
                        </button>
                        <button
                            onClick={handleRestoreDraft}
                            className="px-3 py-1.5 bg-blue-600 text-white text-sm font-semibold rounded hover:bg-blue-700 transition-colors shadow-sm"
                        >
                            Restore Draft
                        </button>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                <FormulationInput
                    title="Reference"
                    data={referenceData}
                    onChange={(field, value) => handleDataChange('reference', field, value)}
                    errors={errors.reference}
                />
                <FormulationInput
                    title="Test"
                    data={testData}
                    onChange={(field, value) => handleDataChange('test', field, value)}
                    errors={errors.test}
                />
            </div>

            <div className="flex flex-col sm:flex-row justify-center items-center gap-4 mb-8 flex-wrap">
                <button
                    onClick={handleClearInputs}
                    disabled={isLoading}
                    className="w-full sm:w-auto px-8 py-4 bg-white text-slate-700 font-bold text-lg rounded-lg shadow-md border border-slate-300 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 transform hover:scale-105"
                >
                    Clear Inputs
                </button>

                {/* Templates Dropdown */}
                <div className="relative w-full sm:w-auto" ref={templateMenuRef}>
                    <button
                        onClick={() => setIsTemplateMenuOpen(!isTemplateMenuOpen)}
                        disabled={isLoading}
                        className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-4 bg-white text-slate-700 font-bold text-lg rounded-lg shadow-md border border-slate-300 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 transform hover:scale-105"
                    >
                        Templates
                        <svg className="ml-2 h-5 w-5 text-slate-500" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                        </svg>
                    </button>
                    {isTemplateMenuOpen && (
                        <div className="absolute left-0 bottom-full mb-2 w-72 bg-white rounded-md shadow-lg ring-1 ring-black ring-opacity-5 z-20 animate-fade-in origin-bottom-left">
                            <button
                                onClick={handleSaveTemplate}
                                className="block w-full text-left px-4 py-3 text-sm font-bold text-blue-600 hover:bg-slate-50 border-b border-slate-100 rounded-t-md"
                            >
                                + Save Current as Template
                            </button>
                            <div className="max-h-60 overflow-y-auto">
                                {templates.length === 0 ? (
                                    <div className="px-4 py-3 text-sm text-slate-500 italic">No saved templates</div>
                                ) : (
                                    <ul className="py-1">
                                        {templates.map(t => (
                                            <li key={t.id} className="group flex justify-between items-center px-4 py-2 hover:bg-slate-50 cursor-pointer transition-colors" onClick={() => handleLoadTemplate(t)}>
                                                <div>
                                                    <p className="text-sm font-medium text-slate-800 truncate">{t.name}</p>
                                                    <p className="text-xs text-slate-500">{t.reference.brandName} vs {t.test.brandName}</p>
                                                </div>
                                                <button 
                                                    onClick={(e) => handleDeleteTemplate(e, t.id)}
                                                    className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded opacity-0 group-hover:opacity-100 transition-all"
                                                    title="Delete Template"
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                    </svg>
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                <button
                    onClick={handlePrediction}
                    disabled={isButtonDisabled}
                    className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-4 bg-blue-600 text-white font-bold text-lg rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-slate-100 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-300 transform hover:scale-105"
                >
                    {isLoading && !prediction ? (
                        <>
                            <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            Analyzing...
                        </>
                    ) : (
                        <>
                            Predict Bioequivalence
                            <ArrowRightIcon className="ml-3 h-6 w-6" />
                        </>
                    )}
                </button>

                {prediction && (
                    <button
                        onClick={generateDOCX}
                        disabled={isLoading}
                        className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-4 bg-blue-800 text-white font-bold text-lg rounded-lg shadow-md hover:bg-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-slate-100 transition-all duration-300 transform hover:scale-105"
                    >
                       <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6 mr-2">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
                       </svg>
                        Export as DOCX
                    </button>
                )}
            </div>
            
            {isLoading && (
                 <div className="my-8 animate-fade-in">
                    <ProgressBar progress={progress} />
                 </div>
            )}

            {error && !isLoading &&(
                <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 rounded-md shadow-md animate-fade-in" role="alert">
                    <p className="font-bold">Error</p>
                    <p>{error}</p>
                </div>
            )}
            
            {prediction && !isLoading && !error && (
                <>
                    <ResultDisplay result={prediction} />
                    <ComparativeAnalysis reference={referenceData} test={testData} />
                </>
            )}
        </div>
    );
};

export default BioequivalenceForecast;
