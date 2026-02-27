import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signUp, logIn } from '../models/authModel';
import { saveUserToDB } from '../models/dbModel';

const Auth = () => {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        try {
            if (isLogin) {
                await logIn(email, password);
                navigate('/home');
            } else {
                if (password !== confirmPassword) {
                    setError('Passwords do not match');
                    return;
                }
                const user = await signUp(email, password);
                await saveUserToDB(user.uid, user.email);
                navigate('/home');
            }
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <div className="flex w-full min-h-screen bg-[#240a2b] font-['Space_Grotesk'] overflow-hidden">
            {/* Left side (iterai Logo) */}
            <div className="hidden md:flex flex-1 items-center justify-center">
                <h1 className="text-white text-7xl font-bold tracking-wider">iterai</h1>
            </div>

            {/* Right side (Form as floating curve rectangle) */}
            <div className="w-full md:w-[450px] lg:w-[600px] p-3 md:p-5 md:pl-0">
                <div className="w-full h-full bg-[#1a1a1b] p-10 md:p-14 rounded-[40px] shadow-2xl flex flex-col justify-between">

                    {/* Top Heading */}
                    <div className="text-center w-full">
                        <h2 className="text-white text-5xl font-medium mt-2">
                            {isLogin ? 'Log In' : 'Sign Up'}
                        </h2>
                    </div>

                    <div className="flex flex-col items-center flex-1 justify-center">

                        <form onSubmit={handleSubmit} className="w-full flex w-full flex-col gap-6">
                            <input
                                type="email"
                                placeholder="Email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                className="w-full bg-transparent border border-gray-400 rounded-full px-6 py-4 text-white text-lg placeholder-white focus:outline-none focus:border-white transition"
                            />
                            <input
                                type="password"
                                placeholder="Password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                className="w-full bg-transparent border border-gray-400 rounded-full px-6 py-4 text-white text-lg placeholder-white focus:outline-none focus:border-white transition"
                            />

                            {!isLogin && (
                                <input
                                    type="password"
                                    placeholder="Confirm Password"
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    required
                                    className="w-full bg-transparent border border-gray-400 rounded-full px-6 py-4 text-white text-lg placeholder-white focus:outline-none focus:border-white transition"
                                />
                            )}

                            {error && <p className="text-red-500 text-sm text-center">{error}</p>}

                            {/* Hidden submit button to allow Enter key submission */}
                            <button type="submit" className="hidden">
                                {isLogin ? 'Log In' : 'Sign Up'}
                            </button>
                        </form>
                    </div>

                    <div className="text-center text-xs text-white mb-2">
                        {isLogin ? "Don't Have An Account? " : "Already Have An Account? "}
                        <button
                            onClick={() => {
                                setIsLogin(!isLogin);
                                setError('');
                                setEmail('');
                                setPassword('');
                                setConfirmPassword('');
                            }}
                            className="text-blue-600 hover:underline font-medium"
                            type="button"
                        >
                            {isLogin ? "sign up" : "log in"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Auth;
