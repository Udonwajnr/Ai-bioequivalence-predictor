import React from 'react';
import { DrugIcon, DashboardIcon, ChartBarIcon, CogIcon, LogoutIcon } from './icons/Icons';
import type { Page } from '../types';

interface SidebarProps {
    currentPage: Page;
    onNavigate: (page: Page) => void;
}

interface NavItemProps {
    icon: React.ReactNode;
    label: string;
    isActive: boolean;
    onClick: () => void;
}

const NavItem: React.FC<NavItemProps> = ({ icon, label, isActive, onClick }) => (
    <button
        onClick={onClick}
        className={`w-full flex items-center px-4 py-3 text-left text-sm font-medium rounded-lg transition-all duration-200 ${
            isActive
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-slate-600 hover:bg-slate-200 hover:text-slate-900'
        }`}
    >
        {icon}
        <span className="ml-3">{label}</span>
    </button>
);

const Sidebar: React.FC<SidebarProps> = ({ currentPage, onNavigate }) => {
    
    const handleLogout = () => {
        alert("Logout functionality is not implemented in this demo.");
    };

    return (
        <aside className="w-64 bg-white border-r border-slate-200 flex flex-col p-4 shadow-sm">
            <div className="flex items-center justify-start px-2 mb-8">
                <DrugIcon className="h-10 w-10 text-blue-600" />
                <h1 className="ml-2 text-xl font-bold text-slate-800">
                    Bioequivalence AI
                </h1>
            </div>

            <nav className="flex-1 space-y-2">
                <NavItem
                    icon={<DashboardIcon className="h-6 w-6" />}
                    label="Dashboard"
                    isActive={currentPage === 'dashboard'}
                    onClick={() => onNavigate('dashboard')}
                />
                <NavItem
                    icon={<DrugIcon className="h-6 w-6" />}
                    label="Bioequivalence Forecast"
                    isActive={currentPage === 'bioequivalence-forecast'}
                    onClick={() => onNavigate('bioequivalence-forecast')}
                />
                <NavItem
                    icon={<ChartBarIcon className="h-6 w-6" />}
                    label="Analytics"
                    isActive={currentPage === 'analytics'}
                    onClick={() => onNavigate('analytics')}
                />
                <NavItem
                    icon={<CogIcon className="h-6 w-6" />}
                    label="Settings"
                    isActive={currentPage === 'settings'}
                    onClick={() => onNavigate('settings')}
                />
            </nav>

            <div className="mt-auto">
                 <NavItem
                    icon={<LogoutIcon className="h-6 w-6" />}
                    label="Logout"
                    isActive={false}
                    onClick={handleLogout}
                />
            </div>
        </aside>
    );
};

export default Sidebar;