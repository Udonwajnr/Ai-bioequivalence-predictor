
import React, { useState, useRef, useEffect } from 'react';
import Header from '../components/Header';
import { UserCircleIcon, BellIcon, ShieldCheckIcon, PencilIcon } from '../components/icons/Icons';
import type { UserProfile } from '../types';

interface SettingsProps {
    historyCount: number;
    onClearHistory: () => void;
    userProfile: UserProfile;
    onUpdateProfile: (profile: UserProfile) => void;
}

// Reusable component for settings sections
const SettingsCard: React.FC<{ title: string; icon: React.ReactNode; children: React.ReactNode }> = ({ title, icon, children }) => (
    <div className="bg-white p-6 rounded-lg shadow-md border border-slate-200 animate-fade-in">
        <div className="flex items-center mb-4">
            {icon}
            <h2 className="text-xl font-bold ml-3 text-slate-800">{title}</h2>
        </div>
        <div className="space-y-4">
            {children}
        </div>
    </div>
);

// Reusable component for form fields
const SettingsInput: React.FC<{ label: string; type: string; value: string; placeholder?: string; disabled?: boolean; onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void; }> = ({ label, type, value, placeholder, disabled, onChange }) => (
    <div>
        <label className="block text-sm font-medium text-slate-600">{label}</label>
        <input
            type={type}
            value={value}
            placeholder={placeholder}
            disabled={disabled}
            onChange={onChange}
            className="mt-1 block w-full px-3 py-2 bg-white border border-slate-300 rounded-md shadow-sm placeholder-slate-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm disabled:bg-slate-50 disabled:text-slate-500 disabled:border-slate-200"
        />
    </div>
);

// Reusable component for toggle switches
const ToggleSwitch: React.FC<{ label: string; description: string; enabled: boolean; setEnabled: (enabled: boolean) => void }> = ({ label, description, enabled, setEnabled }) => (
    <div className="flex items-center justify-between">
        <div>
            <h4 className="font-medium text-slate-700">{label}</h4>
            <p className="text-sm text-slate-500">{description}</p>
        </div>
        <button
            type="button"
            onClick={() => setEnabled(!enabled)}
            className={`${
                enabled ? 'bg-blue-600' : 'bg-slate-200'
            } relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2`}
            role="switch"
            aria-checked={enabled}
        >
            <span
                aria-hidden="true"
                className={`${
                    enabled ? 'translate-x-5' : 'translate-x-0'
                } pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out`}
            />
        </button>
    </div>
);


const Settings: React.FC<SettingsProps> = ({ historyCount, onClearHistory, userProfile, onUpdateProfile }) => {
    const [name, setName] = useState(userProfile.name);
    const [avatar, setAvatar] = useState(userProfile.avatar);
    const [emailNotifications, setEmailNotifications] = useState(true);
    const [pushNotifications, setPushNotifications] = useState(false);
    const [twoFactor, setTwoFactor] = useState(true);
    const [isEditingPassword, setIsEditingPassword] = useState(false);
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [showPasswordSaved, setShowPasswordSaved] = useState(false);
    const [showHistoryCleared, setShowHistoryCleared] = useState(false);

    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        setName(userProfile.name);
        setAvatar(userProfile.avatar);
    }, [userProfile]);

    const handleClearClick = () => {
        if (window.confirm('Are you sure you want to delete all prediction history? This action cannot be undone.')) {
            onClearHistory();
            setShowHistoryCleared(true);
            setTimeout(() => {
                setShowHistoryCleared(false);
            }, 3000);
        }
    };
    
    const handleAvatarClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = () => {
                setAvatar(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSaveChanges = () => {
        onUpdateProfile({ name, avatar });
        alert("Profile updated successfully!");
    };

    const handlePasswordSave = () => {
        // In a real app, you would add validation here
        console.log("Password change saved (simulated).");
        setCurrentPassword('');
        setNewPassword('');
        setIsEditingPassword(false);
        setShowPasswordSaved(true);
        setTimeout(() => {
            setShowPasswordSaved(false);
        }, 3000); // Hide notification after 3 seconds
    };

    return (
        <div className="max-w-4xl mx-auto relative">
             <Header 
                title="Settings"
                subtitle="Manage your profile, notifications, and security preferences."
            />

            {/* Pop-up Notification for Clear History */}
            {showHistoryCleared && (
                <div className="fixed top-4 right-4 z-50 bg-green-600 text-white px-6 py-4 rounded-lg shadow-xl flex items-center space-x-3 animate-fade-in border border-green-700">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <div>
                        <p className="font-bold">Success</p>
                        <p className="text-sm">History has been cleared successfully.</p>
                    </div>
                    <button onClick={() => setShowHistoryCleared(false)} className="ml-4 text-green-200 hover:text-white">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                        </svg>
                    </button>
                </div>
            )}

            <div className="space-y-8">
                {/* Profile Settings */}
                <SettingsCard title="Profile Settings" icon={<UserCircleIcon className="h-6 w-6 text-slate-500" />}>
                     <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
                        <div className="relative flex justify-center md:col-span-1">
                             <img 
                                className="h-24 w-24 rounded-full object-cover" 
                                src={avatar}
                                alt="User avatar"
                            />
                            <button
                                onClick={handleAvatarClick} 
                                className="absolute bottom-0 right-[calc(50%-48px)] translate-x-1/2 translate-y-1/4 bg-white p-1 rounded-full shadow-md hover:bg-slate-100 transition"
                                aria-label="Edit profile picture"
                            >
                                <PencilIcon className="h-5 w-5 text-slate-600" />
                            </button>
                            <input
                                type="file"
                                ref={fileInputRef}
                                onChange={handleFileChange}
                                accept="image/*"
                                className="hidden"
                            />
                        </div>
                        <div className="space-y-4 md:col-span-2">
                           <SettingsInput label="Full Name" type="text" value={name} onChange={(e) => setName(e.target.value)} />
                           <SettingsInput label="Email Address" type="email" value="user@example.com" disabled />
                        </div>
                    </div>
                     <div className="pt-4 border-t border-slate-200 flex justify-end">
                        <button onClick={handleSaveChanges} className="px-4 py-2 bg-blue-600 text-white font-semibold text-sm rounded-md shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2">
                            Save Changes
                        </button>
                    </div>
                </SettingsCard>

                {/* Notification Settings */}
                <SettingsCard title="Notification Settings" icon={<BellIcon className="h-6 w-6 text-slate-500" />}>
                    <ToggleSwitch 
                        label="Email Notifications" 
                        description="Receive notifications and updates via email."
                        enabled={emailNotifications}
                        setEnabled={setEmailNotifications}
                    />
                    <hr className="border-slate-200" />
                    <ToggleSwitch 
                        label="Push Notifications" 
                        description="Get real-time alerts on your device."
                        enabled={pushNotifications}
                        setEnabled={setPushNotifications}
                    />
                </SettingsCard>
                
                 {/* Security Settings */}
                <SettingsCard title="Security Settings" icon={<ShieldCheckIcon className="h-6 w-6 text-slate-500" />}>
                    {showPasswordSaved && (
                        <div className="p-3 bg-green-100 text-green-800 border border-green-200 rounded-md text-sm animate-fade-in mb-4" role="alert">
                            Password Saved
                        </div>
                    )}
                    
                    <div>
                        <div className="flex items-center justify-between">
                            <div>
                                <h4 className="font-medium text-slate-700">Change Password</h4>
                                {!isEditingPassword && <p className="text-sm text-slate-500 mt-1">Update your password for enhanced security.</p>}
                            </div>
                            {!isEditingPassword && (
                                <button
                                    onClick={() => setIsEditingPassword(true)}
                                    className="p-2 rounded-full hover:bg-slate-100 transition"
                                    aria-label="Change password"
                                >
                                    <PencilIcon className="h-5 w-5 text-slate-600" />
                                </button>
                            )}
                        </div>
                        
                        {isEditingPassword && (
                            <div className="mt-4 space-y-4 animate-fade-in">
                                <SettingsInput
                                    label="Current Password"
                                    type="password"
                                    value={currentPassword}
                                    onChange={(e) => setCurrentPassword(e.target.value)}
                                    placeholder="••••••••"
                                />
                                <SettingsInput
                                    label="New Password"
                                    type="password"
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    placeholder="••••••••"
                                />
                                <div className="flex justify-end items-center space-x-3 pt-2">
                                    <button
                                        onClick={() => {
                                            setIsEditingPassword(false);
                                            setCurrentPassword('');
                                            setNewPassword('');
                                        }}
                                        className="px-4 py-2 bg-slate-100 text-slate-700 font-semibold text-sm rounded-md hover:bg-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-300 focus:ring-offset-2 transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={handlePasswordSave}
                                        className="px-4 py-2 bg-blue-600 text-white font-semibold text-sm rounded-md shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                                    >
                                        Save Password
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                    
                    <hr className="border-slate-200" />

                    <ToggleSwitch 
                        label="Two-Factor Authentication (2FA)" 
                        description="Add an extra layer of security to your account."
                        enabled={twoFactor}
                        setEnabled={setTwoFactor}
                    />
                     <hr className="border-slate-200" />
                     <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between">
                        <div>
                            <h3 className="font-medium text-slate-700">Clear Prediction History</h3>
                            <p className="text-sm text-slate-500 mt-1">
                                You have {historyCount} record(s) saved. This will permanently delete all data.
                            </p>
                        </div>
                        <button
                            onClick={handleClearClick}
                            disabled={historyCount === 0}
                            className="mt-3 sm:mt-0 px-4 py-2 bg-red-600 text-white font-semibold text-sm rounded-md shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors"
                        >
                            Clear History
                        </button>
                    </div>
                </SettingsCard>
            </div>
        </div>
    );
};

export default Settings;
