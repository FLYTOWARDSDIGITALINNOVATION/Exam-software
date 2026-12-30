import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ChevronRight, ChevronLeft, Check, User, BookOpen, Lock, Camera } from 'lucide-react';
import AuthLayout from '../../components/Layout/AuthLayout';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';

const steps = [
    { id: 1, title: 'Basic Details', icon: User },
    { id: 2, title: 'Academic', icon: BookOpen },
    { id: 3, title: 'Account', icon: Lock },
];

const StudentRegister = () => {
    const [currentStep, setCurrentStep] = useState(1);
    const [photoFile, setPhotoFile] = useState(null);
    const [photoPreview, setPhotoPreview] = useState('');
    const [categoriesData, setCategoriesData] = useState([
        { name: 'MRB' },
        { name: 'AIAPGET' },
        { name: 'Crash Course' }
    ]);
    const [formData, setFormData] = useState({
        category: 'MRB'
    });
    const navigate = useNavigate();

    const getCatName = (c) => typeof c === 'string' ? c : (c?.name || '');

    useEffect(() => {
        const apiUrl = process.env.REACT_APP_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:5000' : "https://jclsiddhaacademy.in");
        axios.get(`${apiUrl}/api/categories`)
            .then(res => {
                const data = res.data;
                const list = Array.isArray(data) ? data : (data?.categories || []);
                if (list.length > 0) {
                    const filtered = list.filter(c => (typeof c === 'string' ? c : c.name) !== 'Both');
                    setCategoriesData(filtered);
                    const firstCat = filtered[0];
                    const firstCatName = typeof firstCat === 'string' ? firstCat : firstCat.name;
                    setFormData(prev => ({
                        ...prev,
                        category: prev.category || firstCatName
                    }));
                }
            })
            .catch(() => {});
    }, []);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // If not on the last step (Account Setup), just move to the next step
        if (currentStep < steps.length) {
            nextStep();
            return;
        }

        // We are on the last step (Account Setup)
        if (!formData.email?.toLowerCase().endsWith('@gmail.com')) {
            alert('Please use a valid @gmail.com address for registration.');
            return;
        }

        if (!formData.password || formData.password !== formData.confirmPassword) {
            alert('Passwords do not match.');
            return;
        }

        try {
            const registrationData = new FormData();
            Object.entries({ ...formData, role: 'student' }).forEach(([key, value]) => {
                if (value !== undefined && value !== null) registrationData.append(key, value);
            });
            if (photoFile) registrationData.append('profilePhoto', photoFile);
            const response = await axios.post(`${process.env.REACT_APP_API_URL || "https://jclsiddhaacademy.in"}/api/auth/register`, registrationData);

            if (response.data.status === 'pending') {
                alert(response.data.message || 'Registration successful. Your account is pending admin approval.');
                navigate('/login');
            } else {
                alert('Registration successful! Please login to continue.');
                navigate('/login');
            }
        } catch (err) {
            alert(err.response?.data?.message || 'Registration failed');
        }
    };

    const nextStep = () => setCurrentStep((prev) => Math.min(prev + 1, steps.length));
    const prevStep = () => setCurrentStep((prev) => Math.max(prev - 1, 1));

    const renderStep = () => {
        switch (currentStep) {
            case 1:
                return (
                    <div className="space-y-4">
                        <h3 className="text-2xl font-serif font-black text-black mb-6">Student Basic Details</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Input label="Full Name" name="fullName" placeholder="John Doe" onChange={handleChange} required />
                            <Select label="Gender" name="gender" options={["Male", "Female", "Other"]} onChange={handleChange} />
                            <Input label="Date of Birth" name="dob" type="date" onChange={handleChange} required />
                            <Input label="Age" name="age" type="number" placeholder="18" onChange={handleChange} required />
                        </div>
                        <div className="flex items-center gap-4 rounded-xl border border-gray-200 bg-gray-50 p-4">
                            <div className="h-16 w-16 overflow-hidden rounded-full bg-white border border-gray-200 flex items-center justify-center">
                                {photoPreview
                                    ? <img src={photoPreview} alt="Profile preview" className="h-full w-full object-cover" />
                                    : <User size={28} className="text-gray-400" />}
                            </div>
                            <div className="flex-1">
                                <label htmlFor="registration-profile-photo" className="inline-flex items-center gap-2 text-sm font-bold text-slate-800 cursor-pointer hover:text-blue-700">
                                    <Camera size={16} /> Add profile photo (optional)
                                </label>
                                <input
                                    id="registration-profile-photo"
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={(event) => {
                                        const file = event.target.files?.[0];
                                        if (file) {
                                            setPhotoFile(file);
                                            setPhotoPreview(URL.createObjectURL(file));
                                        }
                                    }}
                                    className="sr-only"
                                />
                                <p className="mt-1 text-xs text-gray-500">JPEG, PNG, or WebP; maximum 5 MB.</p>
                            </div>
                        </div>
                    </div>
                );
            case 2:
                return (
                    <div className="space-y-4">
                        <h3 className="text-xl font-black text-black mb-4">Academic Details</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Input label="UG College Name" name="ugCollege" placeholder="Your College Name" onChange={handleChange} />
                            <Input label="UG College Academic Year" name="ugYear" placeholder="2018-2023" onChange={handleChange} />
                            <Input label="PG College Name" name="pgCollege" placeholder="Government Siddha Medical College" onChange={handleChange} />
                            <Select
                                label="Target Category"
                                name="category"
                                options={categoriesData.map(getCatName)}
                                value={formData.category}
                                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                            />
                            <div className="md:col-span-2 flex items-start gap-2 rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-xs text-slate-500">
                                <span className="text-slate-400">ℹ️</span>
                                <span>Your batch will be assigned by the admin after your account is approved.</span>
                            </div>
                            <Input label="Register Number" name="regNo" placeholder="REG-2024-001" onChange={handleChange} required />
                        </div>
                    </div>
                );
            case 3:
                return (
                    <div className="space-y-4">
                        <h3 className="text-xl font-black text-black mb-4">Account Setup</h3>
                        <Input
                            label="Email Address"
                            name="email"
                            type="email"
                            placeholder="muthu@gmail.com"
                            value={formData.email || ''}
                            onChange={handleChange}
                            required
                        />
                        <Input
                            label="Password"
                            name="password"
                            type="password"
                            placeholder="Create a strong password"
                            value={formData.password || ''}
                            onChange={handleChange}
                            required
                        />
                        <Input
                            label="Confirm Password"
                            name="confirmPassword"
                            type="password"
                            placeholder="Repeat password"
                            value={formData.confirmPassword || ''}
                            onChange={handleChange}
                            required
                        />
                    </div>
                );
            default:
                return null;
        }
    };

    return (
        <AuthLayout title="Student Registration" subtitle="Join our academic community">
            <div className="mb-10">
                {/* Progress Bar */}
                <div className="flex items-center justify-between relative px-2">
                    <div className="absolute left-0 top-[1.25rem] transform -translate-y-1/2 w-full h-0.5 bg-gray-100 -z-10" />
                    <div
                        className="absolute left-0 top-[1.25rem] transform -translate-y-1/2 h-0.5 bg-black transition-all duration-500 -z-10"
                        style={{ width: `${((currentStep - 1) / (steps.length - 1)) * 100}%` }}
                    />

                    {steps.map((step) => {
                        const Icon = step.icon;
                        const isActive = step.id === currentStep;
                        const isCompleted = step.id < currentStep;

                        return (
                            <div key={step.id} className="flex flex-col items-center gap-3">
                                <motion.div
                                    initial={false}
                                    animate={{
                                        scale: isActive ? 1.15 : 1,
                                        backgroundColor: isActive ? '#000' : isCompleted ? '#334155' : '#fff',
                                        borderColor: isActive ? '#000' : isCompleted ? '#334155' : '#e5e7eb'
                                    }}
                                    className={`w-10 h-10 rounded-full border flex items-center justify-center z-10 transition-all duration-300 shadow-sm ${isActive || isCompleted ? 'text-white' : 'text-gray-400'}`}
                                >
                                    {isCompleted ? <Check size={20} strokeWidth={3} /> : <Icon size={18} />}
                                </motion.div>
                                <span className={`text-[10px] font-black uppercase tracking-tighter transition-colors duration-300 ${isActive ? 'text-black' : 'text-gray-400'}`}>
                                    {step.title}
                                </span>
                            </div>
                        )
                    })}
                </div>
            </div>

            <form onSubmit={handleSubmit}>
                <AnimatePresence mode="wait">
                    <motion.div
                        key={currentStep}
                        initial={{ x: 10, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        exit={{ x: -10, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="min-h-[300px]"
                    >
                        {renderStep()}
                    </motion.div>
                </AnimatePresence>

                <div className="flex gap-4 mt-8 pt-6 border-t border-gray-100">
                    {currentStep > 1 && (
                        <Button onClick={prevStep} variant="outline" className="flex-1 !border-gray-200 !text-gray-700 hover:!bg-gray-50">
                            <ChevronLeft size={20} /> Previous
                        </Button>
                    )}

                    {currentStep < steps.length ? (
                        <Button type="submit" className="flex-1 !bg-black hover:!bg-gray-900 !text-white !font-black !shadow-lg">
                            Next <ChevronRight size={20} />
                        </Button>
                    ) : (
                        <Button type="submit" className="flex-1 !bg-black hover:!bg-gray-900 !text-white !font-black !shadow-lg">
                            Complete <Check size={20} />
                        </Button>
                    )}
                </div>
            </form>

            <div className="text-center mt-8">
                <p className="text-sm text-gray-500 font-medium">
                    Already have an account? <Link to="/login" className="text-black font-black hover:underline underline-offset-4 decoration-black/20">Sign in</Link>
                </p>
            </div>
        </AuthLayout>
    );
};

export default StudentRegister;
