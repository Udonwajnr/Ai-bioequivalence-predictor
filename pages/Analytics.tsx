import React, { useState, useMemo } from 'react';
import type { PredictionRecord, UserProfile } from '../types';
import Header from '../components/Header';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts';

interface AnalyticsProps {
    history: PredictionRecord[];
    userProfile: UserProfile;
}

const StatCard: React.FC<{ title: string, value: string | number, colorClass: string }> = ({ title, value, colorClass }) => (
     <div className="bg-white p-6 rounded-lg shadow-md border border-slate-200">
        <h3 className="text-lg font-medium text-slate-500">{title}</h3>
        <p className={`text-4xl font-bold ${colorClass}`}>{value}</p>
    </div>
);

const CustomLineChartTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
        return (
            <div className="p-2 bg-white border border-slate-200 rounded-md shadow-lg">
                <p className="label font-bold text-slate-800">{`${label}`}</p>
                <p className="intro text-sm text-slate-600">{payload[0].payload.name}</p>
                <p className="desc" style={{ color: payload[0].color }}>
                    {`Likelihood: ${payload[0].value}%`}
                </p>
            </div>
        );
    }
    return null;
};

const Analytics: React.FC<AnalyticsProps> = ({ history, userProfile }) => {
    const [expandedRow, setExpandedRow] = useState<string | null>(null);

    const toggleRow = (id: string) => {
        setExpandedRow(expandedRow === id ? null : id);
    };

    const analyticsData = useMemo(() => {
        const BIOEQUIVALENCE_THRESHOLD = 80;
        const bioequivalentCount = history.filter(r => r.result.likelihood >= BIOEQUIVALENCE_THRESHOLD).length;
        const nonBioequivalentCount = history.length - bioequivalentCount;

        const pieData = [
            { name: `Bioequivalent (≥${BIOEQUIVALENCE_THRESHOLD}%)`, value: bioequivalentCount },
            { name: 'Not Bioequivalent', value: nonBioequivalentCount },
        ];
        
        const likelihoodDistribution = [
            { name: '0-19', count: 0 },
            { name: '20-39', count: 0 },
            { name: '40-59', count: 0 },
            { name: '60-79', count: 0 },
            { name: '80-100', count: 0 },
        ];

        history.forEach(r => {
            const likelihood = r.result.likelihood;
            if (likelihood < 20) likelihoodDistribution[0].count++;
            else if (likelihood < 40) likelihoodDistribution[1].count++;
            else if (likelihood < 60) likelihoodDistribution[2].count++;
            else if (likelihood < 80) likelihoodDistribution[3].count++;
            else likelihoodDistribution[4].count++;
        });
        
        const trendData = history.slice().reverse().map(record => ({
            date: new Date(record.id).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            Likelihood: record.result.likelihood,
            name: `${record.referenceData.brandName} vs ${record.testData.brandName}`
        }));

        return {
            total: history.length,
            bioequivalent: bioequivalentCount,
            nonBioequivalent: nonBioequivalentCount,
            pieData,
            likelihoodDistribution,
            trendData
        };
    }, [history]);

    const PIE_COLORS = ['#10B981', '#EF4444'];

    if (history.length === 0) {
        return (
             <div className="max-w-7xl mx-auto">
                <Header 
                    title="Analytics & Activity Record"
                    subtitle="Review all past predictions and their outcomes."
                    userProfile={userProfile}
                />
                 <div className="text-center py-12 bg-white rounded-lg shadow-md border">
                    <h3 className="text-lg font-medium text-slate-700">No Predictions Yet</h3>
                    <p className="mt-1 text-sm text-slate-500">Go to the Dashboard to make your first prediction.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto">
            <Header 
                title="Analytics & Activity Record"
                subtitle="Review all past predictions and their outcomes."
                userProfile={userProfile}
            />
            
             <p className="text-center text-slate-600 mb-8 -mt-6 max-w-4xl mx-auto">
                Here's a detailed breakdown of the <strong>{analyticsData.total}</strong> prediction(s) performed.
                This analysis shows that <strong>{analyticsData.bioequivalent}</strong> drug(s) were predicted to be bioequivalent, while <strong>{analyticsData.nonBioequivalent}</strong> were not.
                Explore the charts below for a visual summary and the table for detailed justifications.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <StatCard title="Total Predictions" value={analyticsData.total} colorClass="text-blue-600" />
                <StatCard title="Bioequivalent" value={analyticsData.bioequivalent} colorClass="text-green-600" />
                <StatCard title="Not Bioequivalent" value={analyticsData.nonBioequivalent} colorClass="text-red-600" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 mb-8 animate-fade-in">
                <div className="lg:col-span-2 bg-white p-6 rounded-lg shadow-md border border-slate-200 flex flex-col">
                    <h3 className="text-lg font-bold mb-4 text-slate-700 text-center">Bioequivalence Overview</h3>
                    <div className="flex-grow">
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie data={analyticsData.pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>
                                    {analyticsData.pieData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>
                <div className="lg:col-span-3 bg-white p-6 rounded-lg shadow-md border border-slate-200">
                    <h3 className="text-lg font-bold mb-4 text-slate-700 text-center">Likelihood Score Distribution</h3>
                     <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={analyticsData.likelihoodDistribution} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                            <XAxis dataKey="name" />
                            <YAxis allowDecimals={false} />
                            <Tooltip cursor={{fill: 'rgba(241, 245, 249, 0.5)'}} />
                            <Bar dataKey="count" fill="#3B82F6" name="Predictions" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>
            
            <div className="bg-white p-6 rounded-lg shadow-md border border-slate-200 animate-fade-in" style={{animationDelay: '100ms'}}>
                 <h3 className="text-lg font-bold mb-4 text-slate-700 text-center">Prediction Likelihood Trend</h3>
                 <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={analyticsData.trendData} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="date" />
                        <YAxis domain={[0, 100]} label={{ value: 'Likelihood (%)', angle: -90, position: 'insideLeft', style: {textAnchor: 'middle'} }} />
                        <Tooltip content={<CustomLineChartTooltip />} />
                        <Legend />
                        <Line type="monotone" dataKey="Likelihood" stroke="#3B82F6" strokeWidth={2} activeDot={{ r: 8 }} name="Prediction Likelihood" />
                    </LineChart>
                </ResponsiveContainer>
            </div>

            <div className="bg-white p-6 mt-8 rounded-lg shadow-md border border-slate-200 animate-fade-in" style={{animationDelay: '200ms'}}>
                <h2 className="text-xl font-bold mb-4">Prediction History</h2>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-200">
                        <thead className="bg-slate-50">
                            <tr>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Date</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Comparison</th>
                                <th scope="col" className="px-6 py-3 text-center text-xs font-medium text-slate-500 uppercase tracking-wider">Likelihood</th>
                                <th scope="col" className="relative px-6 py-3">
                                    <span className="sr-only">View</span>
                                </th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-slate-200">
                            {history.map((record) => (
                                <React.Fragment key={record.id}>
                                    <tr className="hover:bg-slate-50">
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">{record.timestamp}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">
                                            <span className="font-semibold text-slate-800">{record.referenceData.brandName}</span>
                                            <span className="mx-2">vs.</span>
                                            <span className="font-semibold text-blue-600">{record.testData.brandName}</span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-center">
                                            <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                                record.result.likelihood >= 80 ? 'bg-green-100 text-green-800' :
                                                record.result.likelihood >= 50 ? 'bg-amber-100 text-amber-800' :
                                                'bg-red-100 text-red-800'
                                            }`}>
                                                {record.result.likelihood}%
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                            <button onClick={() => toggleRow(record.id)} className="text-blue-600 hover:text-blue-800">
                                                {expandedRow === record.id ? 'Hide' : 'Justification'}
                                            </button>
                                        </td>
                                    </tr>
                                    {expandedRow === record.id && (
                                         <tr className="bg-slate-50">
                                            <td colSpan={4} className="px-6 py-4">
                                                <div className="p-4 bg-white rounded-md border border-slate-200 animate-fade-in">
                                                    <h4 className="text-sm font-semibold text-slate-700 mb-2">AI Justification:</h4>
                                                    <p className="text-sm text-slate-600 whitespace-pre-wrap">{record.result.justification}</p>
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </React.Fragment>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default Analytics;