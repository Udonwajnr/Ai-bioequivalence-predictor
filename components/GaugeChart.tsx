
import React from 'react';
import { RadialBarChart, RadialBar, PolarAngleAxis, ResponsiveContainer } from 'recharts';

interface GaugeChartProps {
    value: number;
}

const GaugeChart: React.FC<GaugeChartProps> = ({ value }) => {
    const endAngle = 180 - (value / 100) * 180;
    const data = [{ name: 'likelihood', value }];

    const getColor = (val: number) => {
        if (val >= 80) return '#10B981'; // Green-500
        if (val >= 50) return '#F59E0B'; // Amber-500
        return '#EF4444'; // Red-500
    };

    const color = getColor(value);

    return (
        <div style={{ width: '100%', height: 180 }}>
            <ResponsiveContainer>
                <RadialBarChart
                    innerRadius="70%"
                    outerRadius="100%"
                    data={data}
                    startAngle={180}
                    endAngle={0}
                    barSize={30}
                >
                    <PolarAngleAxis
                        type="number"
                        domain={[0, 100]}
                        angleAxisId={0}
                        tick={false}
                    />
                    <RadialBar
                        background
                        dataKey="value"
                        angleAxisId={0}
                        fill={color}
                        cornerRadius={15}
                    />
                    <text
                        x="50%"
                        y="65%"
                        textAnchor="middle"
                        dominantBaseline="middle"
                        className="text-5xl font-bold"
                        fill={color}
                    >
                        {`${value}%`}
                    </text>
                     <text
                        x="50%"
                        y="85%"
                        textAnchor="middle"
                        dominantBaseline="middle"
                        className="text-lg font-medium"
                        fill="#475569" // slate-600
                    >
                        Likelihood
                    </text>
                </RadialBarChart>
            </ResponsiveContainer>
        </div>
    );
};

export default GaugeChart;
