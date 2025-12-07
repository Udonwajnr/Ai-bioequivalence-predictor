import React, { useMemo } from 'react';
import type { UserProfile, PredictionRecord, Page } from '../types';
import Header from '../components/Header';
import { ArrowRightIcon, DrugIcon } from '../components/icons/Icons';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts';

interface DashboardProps {
    history: PredictionRecord[];
    userProfile: UserProfile;
    onNavigate: (page: Page) => void;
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

const Dashboard: React.FC<DashboardProps> = ({ history, userProfile, onNavigate }) => {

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
            trendData,
        };
    }, [history]);

    const PIE_COLORS = ['#10B981', '#EF4444'];
    const recentActivity = history.slice(0, 3);

    return (
        <div className="max-w-7xl mx-auto space-y-8">
            <Header 
                title={`Welcome back, ${userProfile.name.split(' ')[0]}!`}
                subtitle="Here's a summary of your recent activity and key metrics."
                userProfile={userProfile}
            />

            <div className="bg-white p-6 rounded-lg shadow-md border border-slate-200 animate-fade-in">
                <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                    <div>
                        <h2 className="text-xl font-bold text-slate-800">Ready for a new analysis?</h2>
                        <p className="text-slate-600 mt-1">Start a new prediction to determine bioequivalence between two formulations.</p>
                    </div>
                    <button
                        onClick={() => onNavigate('bioequivalence-forecast')}
                        className="inline-flex items-center justify-center w-full md:w-auto px-6 py-3 bg-blue-600 text-white font-bold text-md rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-slate-100 transition-all duration-300 transform hover:scale-105"
                    >
                        <DrugIcon className="mr-2 h-5 w-5" />
                        Start New Forecast
                    </button>
                </div>
            </div>

            {history.length > 0 ? (
                <>
                    <div className="animate-fade-in" style={{ animationDelay: '100ms' }}>
                         <h2 className="text-2xl font-bold text-slate-800 mb-4">At a Glance</h2>
                         <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <StatCard title="Total Predictions" value={analyticsData.total} colorClass="text-blue-600" />
                            <StatCard title="Bioequivalent" value={analyticsData.bioequivalent} colorClass="text-green-600" />
                            <StatCard title="Not Bioequivalent" value={analyticsData.nonBioequivalent} colorClass="text-red-600" />
                        </div>
                    </div>

                    <div className="animate-fade-in" style={{ animationDelay: '200ms' }}>
                        <h2 className="text-2xl font-bold text-slate-800 mb-4">Visual Analytics Overview</h2>
                        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 mb-8">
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
                         <div className="bg-white p-6 rounded-lg shadow-md border border-slate-200">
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
                    </div>
                    
                    <div className="bg-white p-6 rounded-lg shadow-md border border-slate-200 animate-fade-in" style={{ animationDelay: '300ms' }}>
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-xl font-bold text-slate-800">Recent Activity</h2>
                            {history.length > 3 && (
                                <button
                                    onClick={() => onNavigate('analytics')}
                                    className="text-sm font-semibold text-blue-600 hover:text-blue-800 transition-colors"
                                >
                                    View All <ArrowRightIcon className="inline h-4 w-4" />
                                </button>
                            )}
                        </div>
                        <ul className="divide-y divide-slate-200">
                            {recentActivity.map(record => (
                                <li key={record.id} className="py-4 flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-medium text-slate-800">
                                            <span className="font-semibold">{record.referenceData.brandName}</span>
                                            <span className="text-slate-500 mx-2">vs.</span>
                                            <span className="font-semibold text-blue-600">{record.testData.brandName}</span>
                                        </p>
                                        <p className="text-sm text-slate-500">{record.timestamp}</p>
                                    </div>
                                    <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                        record.result.likelihood >= 80 ? 'bg-green-100 text-green-800' :
                                        record.result.likelihood >= 50 ? 'bg-amber-100 text-amber-800' :
                                        'bg-red-100 text-red-800'
                                    }`}>
                                        {record.result.likelihood}% Likelihood
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </>
            ) : (
                <div className="text-center py-12 bg-white rounded-lg shadow-md border animate-fade-in" style={{ animationDelay: '100ms' }}>
                    <h3 className="text-lg font-medium text-slate-700">No Prediction History</h3>
                    <p className="mt-1 text-sm text-slate-500">Run a forecast to see your dashboard stats and charts.</p>
                </div>
            )}
        </div>
    );
};

export default Dashboard;