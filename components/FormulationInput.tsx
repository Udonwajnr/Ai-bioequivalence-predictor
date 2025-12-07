
import React from 'react';
import type { FormulationData, FormulationType } from '../types';

interface FormulationInputProps {
    title: FormulationType;
    data: FormulationData;
    onChange: (field: keyof FormulationData, value: string | number) => void;
    errors: Partial<Record<keyof FormulationData, string>>;
    readOnly?: boolean;
}

const Tooltip: React.FC<{ text: string }> = ({ text }) => (
    <div className="group/tooltip relative inline-block ml-2 cursor-help">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4 text-slate-400 hover:text-blue-500 transition-colors">
            <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
        </svg>
        <div className="invisible group-hover/tooltip:visible opacity-0 group-hover/tooltip:opacity-100 transition-all duration-200 absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-2 bg-slate-800 text-white text-xs rounded shadow-lg z-50 pointer-events-none">
            {text}
            <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-800"></div>
        </div>
    </div>
);

type ThemeColor = 'slate' | 'blue';

const TextField: React.FC<{
    label: string;
    value: string;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    placeholder?: string;
    tooltip: string;
    readOnly?: boolean;
    error?: string;
    themeColor: ThemeColor;
}> = ({ label, value, onChange, placeholder, tooltip, readOnly, error, themeColor }) => {
    
    // Theme Logic: 'slate' is Reference (Light Green hover), 'blue' is Test (Blue hover)
    const labelHoverClass = themeColor === 'slate' ? 'group-hover:text-green-600' : 'group-hover:text-blue-600';
    
    // Define the specific border/ring colors for Reference (Green) and Test (Blue)
    const activeClass = themeColor === 'slate' 
        ? 'hover:border-green-400 hover:shadow-sm focus:border-green-500 focus:ring-green-200' 
        : 'hover:border-blue-400 hover:shadow-sm focus:border-blue-500 focus:ring-blue-200';

    return (
        <div className="group">
            <label className={`flex items-center text-sm font-medium text-slate-700 mb-1 transition-colors duration-200 ${!readOnly && labelHoverClass}`}>
                {label}
                <Tooltip text={tooltip} />
            </label>
            <input
                type="text"
                value={value}
                onChange={onChange}
                placeholder={placeholder}
                readOnly={readOnly}
                className={`w-full px-3 py-2 border rounded-md shadow-sm transition-all duration-200 ${
                    readOnly 
                    ? 'bg-slate-100 border-slate-200 text-slate-600 cursor-default focus:ring-0' 
                    : error
                    ? 'bg-white border-red-500 text-red-900 placeholder-red-300 focus:ring-red-500 focus:border-red-500'
                    : `bg-white border-slate-300 ${activeClass} focus:ring-4 focus:ring-opacity-50`
                }`}
            />
            <p className="mt-1 text-xs text-red-600 h-4">{error || ''}</p>
        </div>
    );
};


const InputField: React.FC<{
    label: string;
    unit: string;
    value: number;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    step?: number;
    min?: number;
    tooltip: string;
    className?: string;
    readOnly?: boolean;
    error?: string;
    themeColor: ThemeColor;
}> = ({ label, unit, value, onChange, step = 0.1, min = 0, tooltip, className, readOnly, error, themeColor }) => {

    const labelHoverClass = themeColor === 'slate' ? 'group-hover:text-green-600' : 'group-hover:text-blue-600';
    
    // Define the specific border/ring colors for Reference (Green) and Test (Blue)
    const activeClass = themeColor === 'slate' 
        ? 'hover:border-green-400 hover:shadow-sm focus:border-green-500 focus:ring-green-200' 
        : 'hover:border-blue-400 hover:shadow-sm focus:border-blue-500 focus:ring-blue-200';

    return (
        <div className={`${className} group`}>
            <label className={`flex items-center text-sm font-medium text-slate-700 mb-1 transition-colors duration-200 ${!readOnly && labelHoverClass}`}>
                {label}
                <Tooltip text={tooltip} />
            </label>
            <div className="relative">
                <input
                    type="number"
                    value={value}
                    onChange={onChange}
                    step={step}
                    min={min}
                    readOnly={readOnly}
                    className={`w-full pl-3 pr-16 py-2 border rounded-md shadow-sm transition-all duration-200 ${
                        readOnly 
                        ? 'bg-slate-100 border-slate-200 text-slate-600 cursor-default focus:ring-0' 
                        : error
                        ? 'bg-white border-red-500 text-red-900 placeholder-red-300 focus:ring-red-500 focus:border-red-500'
                        : `bg-white border-slate-300 ${activeClass} focus:ring-4 focus:ring-opacity-50`
                    }`}
                />
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <span className="text-slate-500 sm:text-sm">{unit}</span>
                </div>
            </div>
            <p className="mt-1 text-xs text-red-600 h-4">{error || ''}</p>
        </div>
    );
};

const FormulationInput: React.FC<FormulationInputProps> = ({ title, data, onChange, errors, readOnly = false }) => {
    const handleNumberChange = (field: keyof FormulationData) => (e: React.ChangeEvent<HTMLInputElement>) => {
        if (readOnly) return;
        onChange(field, parseFloat(e.target.value) || 0);
    };

    const handleTextChange = (field: keyof FormulationData) => (e: React.ChangeEvent<HTMLInputElement>) => {
         if (readOnly) return;
        onChange(field, e.target.value);
    };

    const themeColor: ThemeColor = title === 'Reference' ? 'slate' : 'blue';
    
    // Card hover effect
    const cardHoverClass = title === 'Reference' 
        ? 'hover:border-green-400 shadow-md hover:shadow-lg' 
        : 'hover:border-blue-500 shadow-md hover:shadow-lg';

    return (
        <div className={`bg-white p-6 rounded-lg border border-slate-200 h-full transition-all duration-300 ${cardHoverClass}`}>
            <h2 className={`text-2xl font-bold mb-4 ${title === 'Reference' ? 'text-slate-700' : 'text-blue-600'}`}>
                {title} Formulation
            </h2>
            <div className="space-y-4">
                 <TextField
                    label="Brand Name"
                    value={data.brandName}
                    onChange={handleTextChange('brandName')}
                    placeholder="e.g., BrandX"
                    tooltip="The commercial or generic name of the drug product."
                    readOnly={readOnly}
                    error={errors.brandName}
                    themeColor={themeColor}
                />
                 <TextField
                    label="Drug Strength"
                    value={data.drugStrength}
                    onChange={handleTextChange('drugStrength')}
                    placeholder="e.g., 500mg"
                    tooltip="The amount of active pharmaceutical ingredient (API) in each dosage unit."
                    readOnly={readOnly}
                    error={errors.drugStrength}
                    themeColor={themeColor}
                />
                 <TextField
                    label="Dosage Form"
                    value={data.dosageForm}
                    onChange={handleTextChange('dosageForm')}
                    placeholder="e.g., Tablet"
                    tooltip="The physical form of the medication (e.g., Tablet, Capsule, Suspension)."
                    readOnly={readOnly}
                    error={errors.dosageForm}
                    themeColor={themeColor}
                />
                <hr className="border-slate-200" />
                
                <InputField
                    label="Drug Diameter"
                    unit="cm"
                    value={data.drugDiameter}
                    onChange={handleNumberChange('drugDiameter')}
                    tooltip="The diameter of the tablet or dosage unit. Affects surface area available for dissolution."
                    readOnly={readOnly}
                    error={errors.drugDiameter}
                    themeColor={themeColor}
                />
                <InputField
                    label="Thickness"
                    unit="cm"
                    value={data.thickness}
                    onChange={handleNumberChange('thickness')}
                    tooltip="The physical thickness of the dosage unit. Can influence disintegration time and mechanical stability."
                    readOnly={readOnly}
                    error={errors.thickness}
                    themeColor={themeColor}
                />
                
                <InputField
                    label="Hardness"
                    unit="KgF"
                    value={data.hardness}
                    onChange={handleNumberChange('hardness')}
                    tooltip="The mechanical strength of the tablet. Excessive hardness may delay disintegration and release."
                    readOnly={readOnly}
                    error={errors.hardness}
                    themeColor={themeColor}
                />
                <InputField
                    label="Friability"
                    unit="grams"
                    value={data.friability}
                    onChange={handleNumberChange('friability')}
                    step={0.001}
                    tooltip="A measure of the tablet's tendency to crumble or break. High friability may indicate poor physical durability."
                    readOnly={readOnly}
                    error={errors.friability}
                    themeColor={themeColor}
                />
                
                <InputField
                    label="pH"
                    unit=""
                    value={data.ph}
                    onChange={handleNumberChange('ph')}
                    tooltip="The micro-environmental pH of the formulation, which can significantly impact the solubility of pH-dependent drugs."
                    readOnly={readOnly}
                    error={errors.ph}
                    themeColor={themeColor}
                />
                <InputField
                    label="Disintegration"
                    unit="min"
                    value={data.disintegration}
                    onChange={handleNumberChange('disintegration')}
                    step={1}
                    tooltip="The time required for the dosage form to break down into granules. A prerequisite for dissolution."
                    readOnly={readOnly}
                    error={errors.disintegration}
                    themeColor={themeColor}
                />
                
                <InputField
                    label="Dissolution (T85)"
                    unit="min"
                    value={data.dissolution}
                    onChange={handleNumberChange('dissolution')}
                    step={1}
                    tooltip="The time required for 85% of the drug to dissolve. This is a critical parameter for predicting in vivo absorption."
                    readOnly={readOnly}
                    error={errors.dissolution}
                    themeColor={themeColor}
                />

                <div className={`p-4 bg-slate-50 rounded-lg border border-slate-200 transition-colors duration-200 ${title === 'Reference' ? 'hover:border-green-200' : 'hover:border-blue-200'}`}>
                    <h3 className="text-sm font-semibold text-slate-700 mb-3">Drug Release Profile</h3>
                    <div className="grid grid-cols-2 gap-4">
                        <InputField
                            label="Percentage Drug Release"
                            unit="%"
                            value={data.percentageDrugRelease}
                            onChange={handleNumberChange('percentageDrugRelease')}
                            step={1}
                            tooltip="The percentage of drug dissolved at the specified time point."
                            readOnly={readOnly}
                            error={errors.percentageDrugRelease}
                            themeColor={themeColor}
                        />
                        <InputField
                            label="Time of Release"
                            unit="min"
                            value={data.drugReleaseTime}
                            onChange={handleNumberChange('drugReleaseTime')}
                            step={1}
                            tooltip="The time point at which the percentage was measured (e.g. 30 mins). Used to evaluate against the 80-125% standard."
                            readOnly={readOnly}
                            error={errors.drugReleaseTime}
                            themeColor={themeColor}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default FormulationInput;
