import React from 'react';
import type { UserProfile } from '../types';

interface HeaderProps {
    title: string;
    subtitle: string;
    userProfile?: UserProfile;
}

const Header: React.FC<HeaderProps> = ({ title, subtitle, userProfile }) => {
    return (
        <div className="flex justify-between items-center mb-8">
            <div>
                <h1 className="text-3xl md:text-4xl font-bold text-slate-800">
                    {title}
                </h1>
                <p className="mt-2 text-md text-slate-600">
                    {subtitle}
                </p>
            </div>
            {userProfile && (
                 <div className="flex items-center space-x-4">
                    <img 
                        src={userProfile.avatar} 
                        alt="User Avatar"
                        className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-sm"
                    />
                    <div>
                        <span className="font-semibold text-slate-700">{userProfile.name}</span>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Header;