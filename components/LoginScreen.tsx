import React, { useState, useEffect, useRef } from 'react';
import { Shield, Lock, Scan, Fingerprint, ChevronRight, CheckCircle, AlertOctagon } from 'lucide-react';

interface LoginScreenProps {
    onLogin: () => void;
}

const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin }) => {
    const [step, setStep] = useState<'credentials' | '2fa' | 'biometric'>('credentials');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [twoFaCode, setTwoFaCode] = useState(['', '', '', '', '', '']);
    const [isLoading, setIsLoading] = useState(false);
    const [biometricProgress, setBiometricProgress] = useState(0);

    const twoFaRefs = useRef<(HTMLInputElement | null)[]>([]);

    // Biometric animation
    useEffect(() => {
        if (step === 'biometric') {
            const interval = setInterval(() => {
                setBiometricProgress(prev => {
                    if (prev >= 100) {
                        clearInterval(interval);
                        setTimeout(onLogin, 800);
                        return 100;
                    }
                    return prev + 2;
                });
            }, 30);
            return () => clearInterval(interval);
        }
    }, [step, onLogin]);

    const handleLogin = (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setTimeout(() => {
            setIsLoading(false);
            setStep('2fa');
            // Auto-focus first 2FA input
            setTimeout(() => twoFaRefs.current[0]?.focus(), 100);
        }, 1500);
    };

    const handleTwoFaChange = (index: number, value: string) => {
        if (value.length > 1) return;

        const newCode = [...twoFaCode];
        newCode[index] = value;
        setTwoFaCode(newCode);

        // Auto-advance
        if (value && index < 5) {
            twoFaRefs.current[index + 1]?.focus();
        }

        // Check completion
        if (newCode.every(d => d !== '') && index === 5 && value !== '') {
            setIsLoading(true);
            setTimeout(() => {
                setIsLoading(false);
                setStep('biometric');
            }, 1500);
        }
    };

    const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
        if (e.key === 'Backspace' && !twoFaCode[index] && index > 0) {
            twoFaRefs.current[index - 1]?.focus();
        }
    };

    return (
        <div className="h-screen w-full bg-slate-950 flex items-center justify-center relative overflow-hidden">
            {/* Matrix Background Effect */}
            <div className="absolute inset-0 opacity-10 pointer-events-none">
                <div className="absolute inset-0 bg-[linear-gradient(0deg,transparent_24%,rgba(34,197,94,0.3)_25%,rgba(34,197,94,0.3)_26%,transparent_27%,transparent_74%,rgba(34,197,94,0.3)_75%,rgba(34,197,94,0.3)_76%,transparent_77%,transparent),linear-gradient(90deg,transparent_24%,rgba(34,197,94,0.3)_25%,rgba(34,197,94,0.3)_26%,transparent_27%,transparent_74%,rgba(34,197,94,0.3)_75%,rgba(34,197,94,0.3)_76%,transparent_77%,transparent)] bg-[length:50px_50px]"></div>
            </div>

            {/* Glow Orbs */}
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-green-500/10 rounded-full blur-3xl animate-pulse-slow"></div>
            <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl animate-pulse-slow delay-700"></div>

            <div className="relative z-10 w-full max-w-md mx-4">
                {/* Logo */}
                <div className="text-center mb-10">
                    <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xl shadow-green-500/20">
                        <Shield className="w-8 h-8 text-white" />
                    </div>
                    <h1 className="text-3xl font-bold text-white mb-2">NetSniffer</h1>
                    <p className="text-slate-400">Security Operations Center</p>
                </div>

                {/* Card */}
                <div className="bg-slate-900/80 border border-slate-700 backdrop-blur-xl rounded-2xl p-8 shadow-2xl">
                    {step === 'credentials' && (
                        <form onSubmit={handleLogin} className="space-y-6 animate-fade-in">
                            <div className="space-y-2">
                                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Agent ID</label>
                                <div className="relative">
                                    <Scan className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                                    <input
                                        type="text"
                                        value={email}
                                        onChange={e => setEmail(e.target.value)}
                                        className="w-full bg-slate-950 border border-slate-700 rounded-lg py-3 pl-10 pr-4 text-white placeholder-slate-600 focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 transition-all"
                                        placeholder="ENTER AGENT ID"
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Access Code</label>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                                    <input
                                        type="password"
                                        value={password}
                                        onChange={e => setPassword(e.target.value)}
                                        className="w-full bg-slate-950 border border-slate-700 rounded-lg py-3 pl-10 pr-4 text-white placeholder-slate-600 focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 transition-all"
                                        placeholder="••••••••"
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={isLoading}
                                className="w-full bg-green-600 hover:bg-green-500 text-white font-bold py-3 rounded-lg shadow-lg shadow-green-500/20 transition-all flex items-center justify-center gap-2 group"
                            >
                                {isLoading ? (
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                ) : (
                                    <>
                                        AUTHENTICATE <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                    </>
                                )}
                            </button>
                        </form>
                    )}

                    {step === '2fa' && (
                        <div className="space-y-6 animate-fade-in text-center">
                            <div className="w-16 h-16 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto mb-2">
                                <Lock className="w-8 h-8 text-blue-400" />
                            </div>
                            <div>
                                <h3 className="text-xl font-bold text-white">2FA Verification</h3>
                                <p className="text-sm text-slate-400 mt-1">Enter code from your authenticator</p>
                            </div>

                            <div className="flex justify-between gap-2">
                                {twoFaCode.map((digit, i) => (
                                    <input
                                        key={i}
                                        ref={el => twoFaRefs.current[i] = el}
                                        type="text"
                                        maxLength={1}
                                        value={digit}
                                        onChange={e => handleTwoFaChange(i, e.target.value)}
                                        onKeyDown={e => handleKeyDown(i, e)}
                                        className="w-12 h-14 bg-slate-950 border border-slate-700 rounded-lg text-center text-xl font-mono text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
                                    />
                                ))}
                            </div>

                            {isLoading && (
                                <div className="flex items-center justify-center gap-2 text-blue-400 text-sm">
                                    <div className="w-4 h-4 border-2 border-blue-400/30 border-t-blue-400 rounded-full animate-spin" />
                                    Verifying code...
                                </div>
                            )}
                        </div>
                    )}

                    {step === 'biometric' && (
                        <div className="space-y-8 animate-fade-in text-center py-4">
                            <div className="relative w-24 h-24 mx-auto">
                                <Fingerprint className={`w-full h-full transition-all duration-1000 ${biometricProgress === 100 ? 'text-green-500' : 'text-slate-600 animate-pulse'
                                    }`} />
                                {/* Scanning line */}
                                {biometricProgress < 100 && (
                                    <div
                                        className="absolute inset-0 bg-gradient-to-b from-transparent via-cyan-400/50 to-transparent h-4 w-full blur-sm"
                                        style={{ top: `${biometricProgress}%`, transition: 'top 0.1s linear' }}
                                    />
                                )}
                            </div>

                            <div>
                                <h3 className="text-xl font-bold text-white mb-2">
                                    {biometricProgress === 100 ? 'Identity Verified' : 'Biometric Scan'}
                                </h3>
                                <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                                    <div
                                        className={`h-full transition-all duration-300 ${biometricProgress === 100 ? 'bg-green-500' : 'bg-cyan-500'
                                            }`}
                                        style={{ width: `${biometricProgress}%` }}
                                    />
                                </div>
                                <p className="text-xs text-slate-500 mt-2 font-mono">
                                    {biometricProgress === 100 ? 'ACCESS GRANTED' : `ANALYZING RETINA... ${biometricProgress}%`}
                                </p>
                            </div>
                        </div>
                    )}
                </div>

                <div className="mt-8 flex justify-center gap-6 text-xs text-slate-500">
                    <div className="flex items-center gap-1">
                        <Shield className="w-3 h-3" /> Encrypted Connection
                    </div>
                    <div className="flex items-center gap-1">
                        <AlertOctagon className="w-3 h-3" /> Unauthorized Access Prohibited
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LoginScreen;
