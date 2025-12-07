
import React from 'react';
import type { PredictionResult } from '../types';
import GaugeChart from './GaugeChart';

interface ResultDisplayProps {
    result: PredictionResult;
}

const ResultDisplay: React.FC<ResultDisplayProps> = ({ result }) => {
    
    const getLikelihoodText = (likelihood: number) => {
        if (likelihood >= 80) return "High Likelihood";
        if (likelihood >= 50) return "Moderate Likelihood";
        return "Low Likelihood";
    };

    return (
        <div className="bg-white p-6 md:p-8 rounded-lg shadow-xl border border-slate-200 animate-fade-in">
            <h2 className="text-2xl font-bold text-center mb-6 text-slate-800">Prediction Result</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                <div className="flex flex-col items-center justify-center">
                    <GaugeChart value={result.likelihood} />
                    <p className="text-xl font-semibold mt-4 text-slate-700">
                        {getLikelihoodText(result.likelihood)} of Bioequivalence
                    </p>
                </div>
                <div className="bg-slate-50 p-6 rounded-lg border border-slate-200">
                    <h3 className="text-lg font-semibold mb-2 text-slate-700">AI Justification:</h3>
                    <p className="text-slate-600 whitespace-pre-wrap">{result.justification}</p>
                </div>
            </div>
        </div>
    );
};

export default ResultDisplay;
