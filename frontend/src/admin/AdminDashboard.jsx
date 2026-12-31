import React, { useState, useEffect } from 'react';
import {
    TrendingUp, Calendar, FileText, Trash2, Edit, Download, Upload, X, Check, Search, Users, Star, Eye, Copy, Plus, GripVertical, Layers
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCallback } from 'react';
import axios from 'axios';
import {
    BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import AdminLayout from '../components/Layout/AdminLayout';
import EditQuestionBankModal from '../components/EditQuestionBankModal';
import VideoManagement from './VideoManagement';
const API_URL = process.env.REACT_APP_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:5000' : "https://jclsiddhaacademy.in");

const formatReportScore = (score) => Number(Number(score).toPrecision(12)).toString();
const escapeReportHtml = (value) => String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const AdminDashboard = () => {
    const [activeTab, setActiveTab] = useState('Overview');
    const [stats, setStats] = useState({
        totalUsers: 0,
        totalStudents: 0,
        totalTests: 0,
        globalAverage: 0,
        activeToday: 0
    });
    const [chartData, setChartData] = useState({ performanceDistribution: [], performanceTrend: [] });
    const [users, setUsers] = useState([]);
    const [downloadingReport, setDownloadingReport] = useState(null);
    const [downloadingData, setDownloadingData] = useState(false);
    const [isAdmin, setIsAdmin] = useState(false);
    const [questionBanks, setQuestionBanks] = useState([]);
    const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
    const [editingBank, setEditingBank] = useState(null);
    const [selectedStudent, setSelectedStudent] = useState(null);
    const [editingStudent, setEditingStudent] = useState(null);
    const [reattemptRequests, setReattemptRequests] = useState([]);
    const [pendingRegistrations, setPendingRegistrations] = useState([]);
    const [enquiries, setEnquiries] = useState([]);
    const [requestType, setRequestType] = useState('registration'); // 'registration' or 'reattempt'
    const [reviews, setReviews] = useState([]);
    const [editingReview, setEditingReview] = useState(null);
    const [statsBank, setStatsBank] = useState(null);
    const [statsData, setStatsData] = useState({ viewers: [], attempts: [] });
    const [loadingStats, setLoadingStats] = useState(false);
    const [analyzingAttempt, setAnalyzingAttempt] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [studentSearchQuery, setStudentSearchQuery] = useState('');
    const [selectedVaultCategory, setSelectedVaultCategory] = useState(null);
    const [selectedVaultBatch, setSelectedVaultBatch] = useState('All');
    const [categories, setCategories] = useState([
        { name: 'Both', batches: [] },
        { name: 'MRB', batches: [] },
        { name: 'AIAPGET', batches: [] },
        { name: 'Crash Course', batches: [] }
    ]);
    const [showAddBatchModal, setShowAddBatchModal] = useState(false);
    const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
    const [targetCategoryForBatch, setTargetCategoryForBatch] = useState(null);
    const [newBatchName, setNewBatchName] = useState('');
    const [newCategoryName, setNewCategoryName] = useState('');
    const [batchLoading, setBatchLoading] = useState(false);
    const [categoryLoading, setCategoryLoading] = useState(false);
    const [duplicatingBank, setDuplicatingBank] = useState(null);
    const [draggedBankId, setDraggedBankId] = useState(null);
    const [dragOverBatch, setDragOverBatch] = useState(null);
    const [selectedPaperIds, setSelectedPaperIds] = useState([]);
    const [showCombineModal, setShowCombineModal] = useState(false);

    const navigate = useNavigate();

    const getCatName = (cat) => typeof cat === 'string' ? cat : (cat?.name || '');
    const getCatBatches = (catName) => {
        const found = categories.find(c => getCatName(c) === catName);
        return (found && typeof found === 'object' && Array.isArray(found.batches)) ? found.batches : [];
    };

    const getCardAvailableBatches = (bank) => {
        const batchSet = new Set();
        if (selectedVaultCategory) {
            getCatBatches(selectedVaultCategory).forEach(b => batchSet.add(b));
        } else {
            const cats = Array.isArray(bank?.category) ? bank.category : (bank?.category ? [bank.category] : ['Both']);
            cats.forEach(c => {
                getCatBatches(c).forEach(b => batchSet.add(b));
            });
        }
        return Array.from(batchSet);
    };

    const isBankVisibleInCategory = (bank, categoryName) => {
        if (!bank) return false;
        const cats = Array.isArray(bank.category) ? bank.category : (bank.category ? [bank.category] : []);
        if (!cats.length) return categoryName === 'Both';
        if (categoryName === 'Both') return cats.includes('Both');
        return cats.includes(categoryName);
    };

    const getCategoryQuestionCount = (categoryName) => questionBanks.filter(bank => isBankVisibleInCategory(bank, categoryName)).length;

    const fetchAllData = useCallback(async () => {
        try {
            const token = localStorage.getItem('token');
            const config = { headers: { Authorization: `Bearer ${token}` } };

            const [
                statsRes,
                usersRes,
                qbRes,
                reRes,
                pendingRegRes,
                reviewsRes,
                enquiriesRes,
                catRes
            ] = await Promise.allSettled([
                axios.get(`${API_URL}/api/admin/dashboard-stats`, config),
                axios.get(`${API_URL}/api/admin/users`, config),
                axios.get(`${API_URL}/api/admin/question-banks`, config),
                axios.get(`${API_URL}/api/admin/reattempt-requests`, config),
                axios.get(`${API_URL}/api/admin/pending-registrations`, config),
                axios.get(`${API_URL}/api/admin/reviews`, config),
                axios.get(`${API_URL}/api/admin/enquiries`, config),
                axios.get(`${API_URL}/api/categories`)
            ]);

            if (statsRes.status === 'fulfilled') {
                setStats(statsRes.value.data.stats);
                setChartData(statsRes.value.data.charts);
            }
            if (usersRes.status === 'fulfilled') setUsers(usersRes.value.data);
            if (qbRes.status === 'fulfilled') setQuestionBanks(qbRes.value.data);
            if (reRes.status === 'fulfilled') setReattemptRequests(reRes.value.data);
            if (pendingRegRes.status === 'fulfilled') setPendingRegistrations(pendingRegRes.value.data);
            if (reviewsRes.status === 'fulfilled') setReviews(reviewsRes.value.data);
            if (enquiriesRes.status === 'fulfilled') setEnquiries(enquiriesRes.value.data);
            if (catRes.status === 'fulfilled' && Array.isArray(catRes.value.data) && catRes.value.data.length > 0) {
                setCategories(catRes.value.data);
            }

        } catch (err) {
            console.log("Fetch failed or unauthorized", err);
            if (err.response && (err.response.status === 401 || err.response.status === 403)) {
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                navigate('/login');
            }
        }
    }, [navigate]);

    const handleAddBatch = async (e) => {
        e.preventDefault();
        const cat = targetCategoryForBatch || selectedVaultCategory;
        if (!cat) {
            alert('Please select a category first');
            return;
        }
        if (!newBatchName.trim()) return;
        setBatchLoading(true);
        try {
            const token = localStorage.getItem('token');
            await axios.post(`${API_URL}/api/admin/categories/${encodeURIComponent(cat)}/batches`, { batchName: newBatchName.trim() }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            alert(`Batch "${newBatchName.trim()}" added to ${cat} successfully!`);
            setNewBatchName('');
            setShowAddBatchModal(false);
            setTargetCategoryForBatch(null);
            fetchAllData();
        } catch (err) {
            alert(err.response?.data?.message || 'Failed to add batch');
        } finally {
            setBatchLoading(false);
        }
    };

    const handleDeleteBatch = async (catName, batchName) => {
        if (!window.confirm(`Are you sure you want to delete batch "${batchName}" from ${catName}? Tests assigned to this batch will still exist.`)) return;
        try {
            const token = localStorage.getItem('token');
            await axios.delete(`${API_URL}/api/admin/categories/${encodeURIComponent(catName)}/batches/${encodeURIComponent(batchName)}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (selectedVaultBatch === batchName) setSelectedVaultBatch('All');
            fetchAllData();
        } catch (err) {
            alert(err.response?.data?.message || 'Failed to delete batch');
        }
    };

    const handleAddCategory = async (e) => {
        e.preventDefault();
        const trimmed = newCategoryName.trim();
        if (!trimmed) return;
        setCategoryLoading(true);
        try {
            const token = localStorage.getItem('token');
            await axios.post(`${API_URL}/api/admin/categories`, { name: trimmed }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            alert(`Category "${trimmed}" added successfully!`);
            setNewCategoryName('');
            setShowAddCategoryModal(false);
            fetchAllData();
        } catch (err) {
            alert(err.response?.data?.message || 'Failed to add category');
        } finally {
            setCategoryLoading(false);
        }
    };

    const handleDeleteCategory = async (categoryName) => {
        if (['Both', 'MRB', 'AIAPGET', 'Crash Course'].includes(categoryName)) {
            alert('Default categories cannot be deleted.');
            return;
        }

        if (!window.confirm(`Delete category "${categoryName}"? This will remove it from the category list and clean any test assignments to it.`)) {
            return;
        }

        try {
            const token = localStorage.getItem('token');
            await axios.delete(`${API_URL}/api/admin/categories/${encodeURIComponent(categoryName)}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (selectedVaultCategory === categoryName) {
                setSelectedVaultCategory(null);
                setSelectedVaultBatch('All');
            }
            fetchAllData();
        } catch (err) {
            alert(err.response?.data?.message || 'Failed to delete category');
        }
    };

    const getCategoryStyle = (name) => {
        switch (name) {
            case 'Both': return { icon: '📚', bg: 'bg-teal-50', border: 'border-teal-200', badge: 'bg-teal-100 text-teal-700', hover: 'hover:border-teal-400 hover:shadow-teal-100' };
            case 'MRB': return { icon: '🏥', bg: 'bg-orange-50', border: 'border-orange-200', badge: 'bg-orange-100 text-orange-700', hover: 'hover:border-orange-400 hover:shadow-orange-100' };
            case 'AIAPGET': return { icon: '🎓', bg: 'bg-indigo-50', border: 'border-indigo-200', badge: 'bg-indigo-100 text-indigo-700', hover: 'hover:border-indigo-400 hover:shadow-indigo-100' };
            case 'Crash Course': return { icon: '⚡', bg: 'bg-rose-50', border: 'border-rose-200', badge: 'bg-rose-100 text-rose-700', hover: 'hover:border-rose-400 hover:shadow-rose-100' };
            default: return { icon: '👥', bg: 'bg-purple-50', border: 'border-purple-200', badge: 'bg-purple-100 text-purple-700', hover: 'hover:border-purple-400 hover:shadow-purple-100' };
        }
    };

    const fetchBankStats = async (bankId) => {
        setLoadingStats(true);
        try {
            const token = localStorage.getItem('token');
            const res = await axios.get(`${API_URL}/api/admin/question-banks/${bankId}/stats`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setStatsData(res.data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoadingStats(false);
        }
    };

    const handleDownloadStudentProgress = async (student, format) => {
        setDownloadingReport({ id: student._id, format });
        try {
            const token = localStorage.getItem('token');
            const response = await axios.get(`${API_URL}/api/admin/users/${student._id}/progress`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const report = response.data;
            if (!report.history.length) {
                alert('This student has no completed assessments to include in a progress report.');
                return;
            }

            const filename = `${String(report.student.fullName || 'student').trim().replace(/[^\w-]+/g, '-')}-progress`;
            if (format === 'word') {
                const rows = report.history.map((attempt, index) => (
                    `<tr><td>${index + 1}</td><td>${escapeReportHtml(attempt.testTitle)}</td><td>${escapeReportHtml(new Date(attempt.date).toLocaleString())}</td><td>${escapeReportHtml(formatReportScore(attempt.score))}%</td><td>${escapeReportHtml(formatReportScore(attempt.netMarks))} / ${attempt.totalQuestions}</td><td>${attempt.correct}</td><td>${attempt.wrong}</td><td>${escapeReportHtml(formatReportScore(attempt.penaltyMarks))}</td></tr>`
                )).join('');
                const documentHtml = `
                    <!doctype html><html><head><meta charset="utf-8"><style>
                    body { font-family: Arial, sans-serif; color: #172033; }
                    h1 { color: #0f172a; } table { border-collapse: collapse; width: 100%; }
                    th, td { border: 1px solid #cbd5e1; padding: 7px; text-align: left; }
                    th { background: #eff6ff; }
                    </style></head><body>
                    <h1>Student Progress Report</h1>
                    <p><strong>Student:</strong> ${escapeReportHtml(report.student.fullName)}</p>
                    <p><strong>Email:</strong> ${escapeReportHtml(report.student.email || 'N/A')}</p>
                    <p><strong>Starting score:</strong> ${escapeReportHtml(formatReportScore(report.stats.startingScore))}%</p>
                    <p><strong>Latest score:</strong> ${escapeReportHtml(formatReportScore(report.stats.latestScore))}%</p>
                    <p><strong>Progress since first assessment:</strong> ${report.stats.improvement > 0 ? '+' : ''}${escapeReportHtml(formatReportScore(report.stats.improvement))} percentage points</p>
                    <p><strong>Average score:</strong> ${escapeReportHtml(formatReportScore(report.stats.averageScore))}%</p>
                    <h2>Assessment history</h2>
                    <table><thead><tr><th>#</th><th>Assessment</th><th>Date</th><th>Score</th><th>Net marks</th><th>Correct</th><th>Wrong</th><th>Penalty marks</th></tr></thead><tbody>${rows}</tbody></table>
                    </body></html>`;
                const blob = new Blob([documentHtml], { type: 'application/msword;charset=utf-8' });
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = `${filename}.doc`;
                document.body.appendChild(link);
                link.click();
                link.remove();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
                return;
            }

            const { jsPDF } = await import('jspdf');
            const pdf = new jsPDF();
            const margin = 14;
            let y = 18;
            const addLine = (text, fontSize = 10) => {
                const lines = pdf.splitTextToSize(String(text), pdf.internal.pageSize.getWidth() - margin * 2);
                if (y + lines.length * (fontSize * 0.5 + 2) > pdf.internal.pageSize.getHeight() - margin) {
                    pdf.addPage();
                    y = 18;
                }
                pdf.setFontSize(fontSize);
                pdf.text(lines, margin, y);
                y += lines.length * (fontSize * 0.5 + 2) + 2;
            };
            addLine('Student Progress Report', 16);
            addLine(`Student: ${report.student.fullName}`);
            addLine(`Email: ${report.student.email || 'N/A'}`);
            addLine(`Starting score: ${formatReportScore(report.stats.startingScore)}%`);
            addLine(`Latest score: ${formatReportScore(report.stats.latestScore)}%`);
            addLine(`Progress since first assessment: ${report.stats.improvement > 0 ? '+' : ''}${formatReportScore(report.stats.improvement)} percentage points`);
            addLine(`Average score: ${formatReportScore(report.stats.averageScore)}%`);
            y += 3;
            addLine('Assessment history', 13);
            report.history.forEach((attempt, index) => {
                addLine(`${index + 1}. ${attempt.testTitle} | ${new Date(attempt.date).toLocaleString()}`);
                addLine(`Score: ${formatReportScore(attempt.score)}% | Net marks: ${formatReportScore(attempt.netMarks)} / ${attempt.totalQuestions} | Correct: ${attempt.correct} | Wrong: ${attempt.wrong} | Penalty: ${formatReportScore(attempt.penaltyMarks)} marks`);
            });
            pdf.save(`${filename}.pdf`);
        } catch (err) {
            console.error('Failed to download student progress report:', err);
            const message = err.response?.data?.message || (
                err.response?.status === 404
                    ? 'The progress-report API was not found. Restart or deploy the updated backend, then try again.'
                    : err.message
            );
            alert(`Failed to download progress report: ${message}`);
        } finally {
            setDownloadingReport(null);
        }
    };

    const handleDownloadAllTestData = async () => {
        setDownloadingData(true);
        try {
            const token = localStorage.getItem('token');
            const response = await axios.get(`${API_URL}/api/admin/data-export`, {
                headers: { Authorization: `Bearer ${token}` },
                responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.download = `test-data-and-marks-${new Date().toISOString().slice(0, 10)}.xlsx`;
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
        } catch (err) {
            console.error('Failed to download test data and marks:', err);
            alert(`Failed to download test data and marks: ${err.message}`);
        } finally {
            setDownloadingData(false);
        }
    };

    const handleDeleteStudent = async (id) => {
        if (!window.confirm("Are you sure you want to delete this student and all their records?")) return;
        try {
            const token = localStorage.getItem('token');
            await axios.delete(`${API_URL}/api/admin/users/${id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            fetchAllData();
        } catch (err) {
            alert('Failed to delete student: ' + (err.response?.data?.message || err.message));
        }
    };

    const handleReattemptAction = async (requestId, status) => {
        try {
            const token = localStorage.getItem('token');
            await axios.put(`${API_URL}/api/admin/reattempt-requests/${requestId}`, { status }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            fetchAllData();
        } catch (err) {
            alert('Action failed: ' + (err.response?.data?.message || err.message));
        }
    };

    const handleApprovalAction = async (id, action) => {
        try {
            const token = localStorage.getItem('token');
            const endpoint = action === 'approve'
                ? `${API_URL}/api/admin/approve-registration/${id}`
                : `${API_URL}/api/admin/reject-registration/${id}`;

            await axios.put(endpoint, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            fetchAllData();
        } catch (err) {
            alert('Action failed: ' + (err.response?.data?.message || err.message));
        }
    };

    const handleToggleStatus = async (bank) => {
        const id = bank._id || bank.id;
        if (!id) {
            alert('Error: Question bank ID not found');
            return;
        }
        const newStatus = bank.status === 'published' ? 'disabled' : 'published';
        try {
            const token = localStorage.getItem('token');
            console.log(`Toggling status for ${id} to ${newStatus}`);
            await axios.patch(`${API_URL}/api/admin/question-banks/${id}/status`, { status: newStatus }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            fetchAllData();
        } catch (err) {
            console.error("Status update error", err);
            alert('Failed to update test status: ' + (err.response?.data?.message || err.message));
        }
    };

    const handleReviewAction = async (id, status) => {
        try {
            const token = localStorage.getItem('token');
            await axios.put(`${API_URL}/api/admin/reviews/${id}`, { status }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            fetchAllData();
        } catch (err) {
            alert('Action failed: ' + (err.response?.data?.message || err.message));
        }
    };

    const handleReviewDelete = async (id) => {
        if (!window.confirm("Delete this review?")) return;
        try {
            const token = localStorage.getItem('token');
            await axios.delete(`${API_URL}/api/admin/reviews/${id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            fetchAllData();
        } catch (err) {
            alert('Delete failed: ' + (err.response?.data?.message || err.message));
        }
    };

    const requestUpdateReview = async (id, newText) => {
        if (!newText.trim()) return;
        try {
            const token = localStorage.getItem('token');
            await axios.put(`${API_URL}/api/admin/reviews/${id}`, { text: newText }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setEditingReview(null);
            fetchAllData();
        } catch (err) {
            alert('Failed to update review: ' + (err.response?.data?.message || err.message));
        }
    };

    // Role guard: redirect if user is not admin or faculty
    useEffect(() => {
        try {
            const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
            if (!storedUser?.role || (storedUser.role !== 'admin' && storedUser.role !== 'faculty')) {
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                navigate('/login');
                return;
            }
            setIsAdmin(storedUser.role === 'admin');
        } catch (e) {
            navigate('/login');
            return;
        }
        fetchAllData();
    }, [fetchAllData, navigate]);

    const handleLogout = () => {
        localStorage.removeItem('token');
        navigate('/login');
    };

    const handleUploadSuccess = () => {
        setIsUploadModalOpen(false);
        setEditingBank(null);
        fetchAllData();
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this question paper? This action cannot be undone.")) return;
        try {
            const token = localStorage.getItem('token');
            await axios.delete(`${API_URL}/api/admin/question-banks/${id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setSelectedPaperIds(prev => prev.filter(paperId => paperId !== id));
            fetchAllData();
        } catch (err) {
            console.error("Delete failed", err);
            const msg = err.response?.data?.message || err.message;
            alert(`Failed to delete: ${msg}`);
        }
    };

    const togglePaperSelection = (id) => {
        setSelectedPaperIds(prev => prev.includes(id) ? prev.filter(paperId => paperId !== id) : [...prev, id]);
    };

    const handleDuplicate = (bank) => {
        setDuplicatingBank(bank);
    };

    const handleUpdateBankBatches = async (bankId, newBatches) => {
        const batchesArray = Array.isArray(newBatches) ? newBatches : [newBatches];
        try {
            const token = localStorage.getItem('token');
            // Optimistically update local state for snappy UI
            setQuestionBanks(prev => prev.map(b => (b._id === bankId || b.id === bankId) ? { ...b, batches: batchesArray } : b));
            await axios.patch(`${API_URL}/api/admin/question-banks/${bankId}/batches`, { batches: batchesArray }, {
                headers: { Authorization: `Bearer ${token}` }
            });
        } catch (err) {
            console.error("Batch update failed", err);
            alert(err.response?.data?.message || 'Failed to update batch');
            fetchAllData();
        }
    };

    const handleDownload = async (bank) => {
        try {
            const token = localStorage.getItem('token');
            const response = await axios.get(`${API_URL}/api/admin/question-banks/${bank._id}/download`, {
                headers: { Authorization: `Bearer ${token}` }
            });

            const questionData = response.data;
            const contentType = (response.headers['content-type'] || response.headers['Content-Type'] || "");
            if (contentType.includes('application/octet-stream') || contentType.includes('application/pdf') || !Array.isArray(questionData)) {
                console.log("[DEBUG] Server sent a file or non-array data, downloading directly...");
                const blobResponse = await axios.get(`${API_URL}/api/admin/question-banks/${bank._id}/download`, {
                    headers: { Authorization: `Bearer ${token}` },
                    responseType: 'blob'
                });
                const url = window.URL.createObjectURL(new Blob([blobResponse.data]));
                const link = document.createElement('a');
                link.href = url;
                link.setAttribute('download', bank.filename || `${bank.title.replace(/\s+/g, '_')}.pdf`);
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                window.URL.revokeObjectURL(url);
                return;
            }

            // Open a preview page where users can natively print or download via html2pdf
            const printWindow = window.open('', '_blank');
            printWindow.document.write(`
                <html>
                <head>
                    <title>${bank.title}</title>
                    <script src="https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js"></script>
                    <style>
                        body { font-family: 'Arial', sans-serif; padding: 20px; color: #111827; background: #f8fafc; }
                        #content { background: white; padding: 30px; border-radius: 8px; max-width: 800px; margin: 0 auto; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1); }
                        .toolbar { text-align: center; margin-bottom: 20px; padding: 15px; background: white; border-radius: 8px; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1); position: sticky; top: 0; z-index: 10; }
                        .btn { padding: 10px 20px; font-size: 14px; font-weight: bold; cursor: pointer; border: none; border-radius: 6px; margin: 0 5px; transition: all 0.2s; }
                        .btn-print { background: #2563eb; color: white; }
                        .btn-print:hover { background: #1d4ed8; }
                        .btn-download { background: #16a34a; color: white; }
                        .btn-download:hover { background: #15803d; }
                        h2 { text-align: center; color: #1e3a8a; margin-bottom: 5px; }
                        .meta { text-align: center; color: #6b7280; font-size: 14px; margin-bottom: 20px; }
                        hr { margin-bottom: 25px; border: 1px solid #e5e7eb; }
                        .question-block { 
                            margin-bottom: 20px; 
                            page-break-inside: avoid; 
                            break-inside: avoid;
                            display: inline-block;
                            width: 100%;
                        }
                        .question-text { font-weight: 600; font-size: 14px; margin-bottom: 10px; white-space: pre-wrap; }
                        .option-text { margin-left: 20px; font-size: 13px; margin-bottom: 4px; color: #374151; white-space: pre-wrap; }
                        .answer-text { margin-left: 20px; color: #16a34a; font-size: 13px; font-style: italic; margin-top: 8px; }
                        .desc-text { margin-left: 18px; color: #475569; font-size: 12px; margin-top: 6px; white-space: pre-wrap; }
                        @media print {
                            body { padding: 0; background: white; }
                            #content { box-shadow: none; max-width: none; padding: 0; }
                            .toolbar { display: none !important; }
                            .question-block { page-break-inside: avoid; break-inside: avoid; display: block; }
                        }
                    </style>
                </head>
                <body>
                    <div class="toolbar">
                        <button class="btn btn-print" onclick="window.print()">🖨️ Print Document</button>
                        <button class="btn btn-download" onclick="downloadPDF()">⬇️ Download PDF</button>
                        <p style="font-size: 12px; color: #64748b; margin-top: 10px; margin-bottom: 0;">If you are on mobile, use "Download PDF". For best quality on Desktop, use "Print" and select "Save as PDF".</p>
                    </div>
                    <div id="content">
                        <h2>${bank.title}</h2>
                        <p class="meta">
                            Difficulty: ${bank.difficulty || 'N/A'} | Total Questions: ${questionData.length}
                        </p>
                        ${bank.description ? `<p class="meta" style="white-space:pre-wrap;">${bank.description}</p>` : ''}
                        <hr/>
                        ${questionData.map((q, i) => `
                            <div class="question-block">
                                <p class="question-text">${i + 1}. ${q.question}</p>
                                ${q.description ? `<p class="desc-text">${q.description}</p>` : ''}
                                ${q.options && Array.isArray(q.options) ? q.options.map((opt, j) => `
                                    <p class="option-text">${String.fromCharCode(97 + j)}) ${opt}</p>
                                `).join('') : ''}
                                ${q.answer !== undefined ? `
                                    <p class="answer-text">Answer: ${typeof q.answer === 'number' && q.options ? q.options[q.answer] : q.answer}</p>
                                ` : ''}
                            </div>
                        `).join('')}
                    </div>
                    <script>
                        function downloadPDF() {
                            const element = document.getElementById('content');
                            const opt = {
                                margin: [10, 10, 10, 10],
                                filename: '${bank.title.replace(/\s+/g, '_')}.pdf',
                                image: { type: 'jpeg', quality: 0.98 },
                                html2canvas: { scale: 2, useCORS: true },
                                jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
                                pagebreak: { mode: ['css', 'legacy'] }
                            };
                            
                            // Temporarily remove max-width and padding for perfect PDF scaling
                            element.style.maxWidth = 'none';
                            element.style.padding = '10px';
                            element.style.boxShadow = 'none';

                            html2pdf().set(opt).from(element).save().then(() => {
                                // Restore styles
                                element.style.maxWidth = '800px';
                                element.style.padding = '30px';
                                element.style.boxShadow = '0 4px 6px -1px rgb(0 0 0 / 0.1)';
                            });
                        }
                    </script>
                </body>
                </html>
            `);
            printWindow.document.close();
            console.log("[DEBUG] Native browser print triggered.");
            console.log("[DEBUG] PDF download triggered.");

        } catch (err) {
            console.error("Download failed", err);
            const msg = err.response?.data?.message || err.message;
            alert("Failed to download or generate PDF: " + msg);
        }
    };

    const filteredQuestionBanks = questionBanks.filter(bank => {
        const haystack = `${bank.title || ''} ${bank.description || ''}`.toLowerCase();
        const titleMatch = haystack.includes(searchQuery.toLowerCase());
        if (!selectedVaultCategory) return titleMatch;

        const categoryMatch = isBankVisibleInCategory(bank, selectedVaultCategory);
        if (!categoryMatch) return false;

        if (selectedVaultBatch && selectedVaultBatch !== 'All') {
            const batches = Array.isArray(bank.batches) ? bank.batches : (bank.batches ? [bank.batches] : []);
            const batchMatch = batches.includes(selectedVaultBatch);
            return titleMatch && batchMatch;
        }
        return titleMatch;
    }).sort((a, b) => (a.title || "").localeCompare(b.title || ""));

    const filteredStudents = users.filter(u => 
        (u.role || 'student').toLowerCase() === 'student' &&
        (u.fullName?.toLowerCase().includes(studentSearchQuery.toLowerCase()) || 
         u.email?.toLowerCase().includes(studentSearchQuery.toLowerCase()))
    );

return (
    <AdminLayout activeTab={activeTab} setActiveTab={setActiveTab}>
        <div className="p-4 md:p-8 lg:p-12">

            {/* Header for all pages */}
            <header className="flex flex-col md:flex-row justify-between items-start mb-8 lg:mb-10 gap-6">
                <div>
                    {activeTab === 'Overview' && (
                        <>
                            <h2 className="text-4xl font-serif font-bold text-[#0F172A] mb-2">Dashboard Overview</h2>
                            <p className="text-slate-500">Monitor global performance and insights</p>
                        </>
                    )}
                    {activeTab === 'Question Vault' && (
                        <>
                            <h2 className="text-4xl font-serif font-bold text-[#0F172A] mb-2">Question Bank Vault</h2>
                            <p className="text-slate-500">Manage your question repositories</p>
                        </>
                    )}
                    {activeTab === 'Students' && (
                        <>
                            <h2 className="text-2xl md:text-3xl lg:text-4xl font-serif font-bold text-[#0F172A] mb-1 md:mb-2">Student Management</h2>
                            <p className="text-slate-500 text-sm md:text-base">Track individual student progress</p>
                        </>
                    )}
                    {activeTab === 'Requests' && (
                        <>
                            <h2 className="text-4xl font-serif font-bold text-[#0F172A] mb-2">Requests & Enquiries</h2>
                            <p className="text-slate-500">Review registrations, re-attempts, and student enquiries</p>
                        </>
                    )}

                    {activeTab === 'Approvals' && (
                        <>
                            <h2 className="text-4xl font-serif font-bold text-[#0F172A] mb-2">Registration Approvals</h2>
                            <p className="text-slate-500">Approve or reject new user registrations</p>
                        </>
                    )}
                    {activeTab === 'Reviews' && (
                        <>
                            <h2 className="text-4xl font-serif font-bold text-[#0F172A] mb-2">Review Management</h2>
                            <p className="text-slate-500">Moderate and approve student testimonials</p>
                        </>
                    )}
                    {activeTab === 'Videos' && (
                        <>
                            <h2 className="text-4xl font-serif font-bold text-[#0F172A] mb-2">Video Library & Storage</h2>
                            <p className="text-slate-500">Upload, stream, and manage lecture videos and Object Storage media</p>
                        </>
                    )}
                </div>

                <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
                    {activeTab === 'Overview' && isAdmin && (
                        <button
                            onClick={handleDownloadAllTestData}
                            disabled={downloadingData}
                            className="w-full sm:w-auto bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white px-4 py-2.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-lg shadow-teal-900/10"
                        >
                            <Download size={16} />
                            {downloadingData ? 'Preparing export...' : 'Download all test data & marks'}
                        </button>
                    )}
                    {activeTab === 'Question Vault' && selectedVaultCategory && (
                        <button
                            onClick={() => setIsUploadModalOpen(true)}
                            className="w-full sm:w-auto bg-[#C2410C] hover:bg-[#9a3412] text-white px-4 py-2.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-lg shadow-orange-900/10"
                        >
                            <Upload size={16} /> Upload New
                        </button>
                    )}
                    {/* Tab buttons removed as they are now in the sidebar */}
                </div>
            </header>

            {/* CONTENT: OVERVIEW */}
            {activeTab === 'Overview' && (
                <div className="space-y-12">
                    {/* Stats Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-8">
                        <OverviewCard icon={<Users size={24} className="text-blue-500" />} value={stats.totalStudents} label="Total Students" />
                        <OverviewCard icon={<FileText size={24} className="text-teal-500" />} value={stats.totalTests} label="Total Tests" />
                        <OverviewCard icon={<TrendingUp size={24} className="text-orange-500" />} value={`${stats.globalAverage}%`} label="Global Average" />
                        <OverviewCard icon={<Calendar size={24} className="text-green-500" />} value={stats.activeToday} label="Active Today" />
                    </div>

                    {/* Charts */}
                    <div className="grid min-w-0 grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
                        <div className="min-w-0 w-full">
                            <h3 className="text-xl font-serif font-bold text-gray-800 mb-6">Performance Distribution</h3>
                            <div className="h-64 w-full min-w-0">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={chartData.performanceDistribution} barSize={40}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                        <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} />
                                        <YAxis />
                                        <Tooltip />
                                        <Bar dataKey="score" fill="#0D9488" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                        <div className="min-w-0 w-full">
                            <h3 className="text-xl font-serif font-bold text-gray-800 mb-6">Monthly Performance Trend</h3>
                            <div className="h-64 w-full min-w-0">
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={chartData.performanceTrend}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                        <XAxis dataKey="month" />
                                        <YAxis />
                                        <Tooltip />
                                        <Line type="monotone" dataKey="score" stroke="#C2410C" strokeWidth={3} dot={{ r: 4 }} />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* CONTENT: QUESTION VAULT */}
            {activeTab === 'Question Vault' && (
                <div>
                    {!selectedVaultCategory ? (
                        /* ── CATEGORY LANDING GRID ── */
                        <div>
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6">
                                <div>
                                    <p className="text-slate-500 text-sm">Select a category to view its batches and tests.</p>
                                    <p className="text-[11px] text-slate-400 mt-0.5">Tests set for a specific batch are visible ONLY to students of that batch.</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setShowAddCategoryModal(true)}
                                    className="flex items-center gap-1.5 px-3 py-2 bg-[#0F172A] hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer whitespace-nowrap self-start sm:self-auto"
                                >
                                    <Plus size={14} /> Add Category
                                </button>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                                {categories.map((catObj) => {
                                    const name = getCatName(catObj);
                                    const batches = getCatBatches(name);
                                    const { icon, bg, border, badge, hover } = getCategoryStyle(name);
                                    const count = getCategoryQuestionCount(name);

                                    return (
                                        <div
                                            key={name}
                                            onClick={() => { setSelectedVaultCategory(name); setSelectedVaultBatch('All'); setSearchQuery(''); }}
                                            className={`group relative text-left p-6 rounded-2xl border-2 ${bg} ${border} ${hover} shadow-sm hover:shadow-lg transition-all duration-200 cursor-pointer flex flex-col justify-between`}
                                        >
                                            <div>
                                                <div className="flex justify-between items-start mb-3">
                                                    <div className="text-3xl">{icon}</div>
                                                    <div className="flex items-center gap-2">
                                                        {name !== 'Both' && name !== 'MRB' && name !== 'AIAPGET' && name !== 'Crash Course' && (
                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    handleDeleteCategory(name);
                                                                }}
                                                                className="p-1.5 rounded-lg bg-white/80 border border-slate-200 text-slate-500 hover:text-red-600 hover:border-red-200 transition-colors"
                                                                title={`Delete ${name}`}
                                                            >
                                                                <Trash2 size={12} />
                                                            </button>
                                                        )}
                                                        <span className="text-[10px] font-bold text-slate-500 bg-white/80 px-2.5 py-0.5 rounded-full border border-slate-200/60 shadow-xs">
                                                            {batches.length} {batches.length === 1 ? 'batch' : 'batches'}
                                                        </span>
                                                    </div>
                                                </div>
                                                <h3 className="text-lg font-bold text-slate-800 mb-1">{name}</h3>
                                                <p className="text-xs text-slate-500 font-medium line-clamp-1">
                                                    {batches.length > 0 ? batches.join(', ') : 'All Batches'}
                                                </p>
                                            </div>
                                            <div className="flex items-center justify-between mt-5 pt-3 border-t border-slate-200/50">
                                                <span className={`text-[11px] font-black uppercase px-2.5 py-1 rounded-full ${badge}`}>
                                                    {count} {count === 1 ? 'test' : 'tests'}
                                                </span>
                                                <span className="text-slate-400 group-hover:translate-x-1 transition-transform text-lg">→</span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ) : (
                        /* ── CATEGORY DETAIL VIEW ── */
                        <div>
                            {/* Breadcrumb + back */}
                            <div className="flex items-center gap-2 mb-4">
                                <button
                                    onClick={() => { setSelectedVaultCategory(null); setSelectedVaultBatch('All'); setSearchQuery(''); }}
                                    className="flex items-center gap-1.5 text-slate-500 hover:text-slate-800 text-sm font-medium transition-colors"
                                >
                                    ← All Categories
                                </button>
                                <span className="text-slate-300">/</span>
                                <span className={`text-[11px] font-black uppercase px-2.5 py-1 rounded-full ${
                                    selectedVaultCategory === 'AIAPGET' ? 'bg-indigo-100 text-indigo-700' :
                                    selectedVaultCategory === 'MRB' ? 'bg-orange-100 text-orange-700' :
                                    selectedVaultCategory === 'Crash Course' ? 'bg-rose-100 text-rose-700' :
                                    'bg-teal-100 text-teal-700'
                                }`}>{selectedVaultCategory}</span>
                            </div>

                            {/* Batches bar inside selected category */}
                            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm mb-6">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                                    <div>
                                        <h4 className="text-xs font-black uppercase tracking-wider text-slate-600 flex items-center gap-2">
                                            <span>Batches in {selectedVaultCategory}</span>
                                            <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200">
                                                {getCatBatches(selectedVaultCategory).length} Batches
                                            </span>
                                        </h4>
                                        <p className="text-[11px] text-slate-400 mt-0.5">
                                            Tests set for a specific batch are visible ONLY to students of that batch.
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setTargetCategoryForBatch(selectedVaultCategory);
                                            setNewBatchName('');
                                            setShowAddBatchModal(true);
                                        }}
                                        className="flex items-center gap-1.5 px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer whitespace-nowrap self-start sm:self-auto"
                                    >
                                        <Plus size={14} /> + Add Batch to {selectedVaultCategory}
                                    </button>
                                </div>

                                {/* Drag-and-drop indicator banner when dragging */}
                                {draggedBankId && (
                                    <div className="mb-3 py-2 px-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-center justify-between animate-pulse">
                                        <span>🎯 Drop on any batch below to reassign this question paper!</span>
                                        <span className="text-[10px] font-bold bg-emerald-200 text-emerald-900 px-2 py-0.5 rounded-full uppercase">Drop Target Ready</span>
                                    </div>
                                )}

                                {/* Batch pills */}
                                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                                    <button
                                        type="button"
                                        onClick={() => setSelectedVaultBatch('All')}
                                        onDragOver={(e) => {
                                            e.preventDefault();
                                            e.dataTransfer.dropEffect = 'move';
                                            if (dragOverBatch !== 'All') setDragOverBatch('All');
                                        }}
                                        onDragLeave={() => {
                                            if (dragOverBatch === 'All') setDragOverBatch(null);
                                        }}
                                        onDrop={async (e) => {
                                            e.preventDefault();
                                            const bankId = e.dataTransfer.getData('text/plain') || draggedBankId;
                                            setDragOverBatch(null);
                                            setDraggedBankId(null);
                                            if (bankId) await handleUpdateBankBatches(bankId, ['All']);
                                        }}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                                            dragOverBatch === 'All'
                                                ? 'ring-2 ring-emerald-500 bg-emerald-100 text-emerald-900 scale-105'
                                                : selectedVaultBatch === 'All'
                                                    ? 'bg-[#0F172A] text-white shadow-sm'
                                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                        }`}
                                    >
                                        All Batches
                                    </button>
                                    {getCatBatches(selectedVaultCategory).map(bName => {
                                        const bCount = questionBanks.filter(b => {
                                            const cats = Array.isArray(b.category) ? b.category : (b.category ? [b.category] : ['Both']);
                                            if (!cats.includes(selectedVaultCategory) && !cats.includes('Both')) return false;
                                            const bArr = Array.isArray(b.batches) ? b.batches : (b.batches ? [b.batches] : []);
                                            return bArr.includes(bName);
                                        }).length;
                                        const isHoveredForDrop = dragOverBatch === bName;
                                        return (
                                            <div
                                                key={bName}
                                                onDragOver={(e) => {
                                                    e.preventDefault();
                                                    e.dataTransfer.dropEffect = 'move';
                                                    if (dragOverBatch !== bName) setDragOverBatch(bName);
                                                }}
                                                onDragLeave={() => {
                                                    if (dragOverBatch === bName) setDragOverBatch(null);
                                                }}
                                                onDrop={async (e) => {
                                                    e.preventDefault();
                                                    const bankId = e.dataTransfer.getData('text/plain') || draggedBankId;
                                                    setDragOverBatch(null);
                                                    setDraggedBankId(null);
                                                    if (bankId) await handleUpdateBankBatches(bankId, [bName]);
                                                }}
                                                className={`flex items-center rounded-lg p-0.5 transition-all ${
                                                    isHoveredForDrop
                                                        ? 'ring-2 ring-emerald-500 bg-emerald-100 text-emerald-900 scale-105 shadow-md'
                                                        : 'bg-slate-100'
                                                }`}
                                            >
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedVaultBatch(bName)}
                                                    className={`px-3 py-1 rounded-md text-xs font-bold transition-all flex items-center gap-1.5 ${
                                                        isHoveredForDrop
                                                            ? 'text-emerald-900 font-black'
                                                            : selectedVaultBatch === bName
                                                                ? 'bg-teal-700 text-white shadow-sm'
                                                                : 'text-slate-700 hover:bg-slate-200'
                                                    }`}
                                                >
                                                    <span>{bName}</span>
                                                    <span className="text-[10px] opacity-75">({bCount})</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteBatch(selectedVaultCategory, bName)}
                                                    className="p-1 text-slate-400 hover:text-red-500 rounded hover:bg-white transition"
                                                    title={`Delete batch "${bName}" from ${selectedVaultCategory}`}
                                                >
                                                    <X size={12} />
                                                </button>
                                            </div>
                                        );
                                    })}
                                    {getCatBatches(selectedVaultCategory).length === 0 && (
                                        <span className="text-xs text-slate-400 italic">No custom batches yet in {selectedVaultCategory}. Click "+ Add Batch" above.</span>
                                    )}
                                </div>
                            </div>

                            {/* Search + combine */}
                            <div className="mb-6 flex flex-col lg:flex-row lg:items-center gap-3">
                                <div className="relative w-full md:w-96">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                    <input
                                        type="text"
                                        placeholder={`Search in ${selectedVaultCategory}...`}
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        className="pl-10 pr-4 py-2 w-full rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500/20 text-sm"
                                    />
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (selectedPaperIds.length < 2) {
                                                alert('Select at least two question papers, then combine them.');
                                                return;
                                            }
                                            setShowCombineModal(true);
                                        }}
                                        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm"
                                    >
                                        <Layers size={14} /> Combine papers
                                        {selectedPaperIds.length > 0 ? ` (${selectedPaperIds.length})` : ''}
                                    </button>
                                    {selectedPaperIds.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={() => setSelectedPaperIds([])}
                                            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                                        >
                                            Clear selection
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Tests list */}
                            <div className="space-y-4">
                                {filteredQuestionBanks.length > 0 ?
                                    filteredQuestionBanks.map((bank) => (
                                        <div
                                            key={bank._id || bank.id}
                                            draggable={true}
                                            onDragStart={(e) => {
                                                e.dataTransfer.setData('text/plain', bank._id || bank.id);
                                                setDraggedBankId(bank._id || bank.id);
                                            }}
                                            onDragEnd={() => {
                                                setDraggedBankId(null);
                                                setDragOverBatch(null);
                                            }}
                                            className={`bg-white p-4 md:p-6 rounded-xl border flex flex-col md:flex-row justify-between items-start md:items-center gap-4 md:gap-0 hover:shadow-md transition-all ${
                                                selectedPaperIds.includes(bank._id || bank.id) ? 'border-indigo-300 ring-2 ring-indigo-200' : 'border-slate-100'
                                            } ${
                                                draggedBankId === (bank._id || bank.id) ? 'opacity-50 ring-2 ring-teal-500 shadow-lg' : ''
                                            }`}
                                        >
                                            <div className="w-full flex items-start gap-2.5">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedPaperIds.includes(bank._id || bank.id)}
                                                    onChange={() => togglePaperSelection(bank._id || bank.id)}
                                                    onClick={(e) => e.stopPropagation()}
                                                    className="mt-1.5 w-4 h-4 accent-indigo-600 cursor-pointer shrink-0"
                                                    title="Select to combine"
                                                />
                                                <div
                                                    className="cursor-grab active:cursor-grabbing text-slate-300 hover:text-slate-600 pt-1 -ml-1 transition hidden sm:block"
                                                    title="Drag and drop onto a batch above to assign"
                                                >
                                                    <GripVertical size={18} />
                                                </div>
                                                <div className="w-full">
                                                    <div className="flex flex-wrap items-center gap-2 md:gap-3 mb-2 md:mb-1">
                                                        <h4 className="text-base md:text-lg font-bold text-slate-900">{bank.title}</h4>
                                                        {(Array.isArray(bank.category) ? bank.category : (bank.category ? [bank.category] : ['Both'])).map((cat, idx) => (
                                                            <span key={idx} className={`text-[10px] px-2 py-0.5 rounded-full font-black tracking-wider ${cat === 'AIAPGET' ? 'bg-indigo-100 text-indigo-700' : cat === 'MRB' ? 'bg-orange-100 text-orange-700' : cat === 'Crash Course' ? 'bg-rose-100 text-rose-700' : 'bg-teal-100 text-teal-700'}`}>
                                                                {cat}
                                                            </span>
                                                        ))}

                                                        {/* Batch Selector on the card for quick changes */}
                                                        {(() => {
                                                            const availableBatches = getCardAvailableBatches(bank);
                                                            const currentBatch = Array.isArray(bank.batches) && bank.batches[0] ? bank.batches[0] : 'All';
                                                            const selectValue = (currentBatch === 'All' || availableBatches.includes(currentBatch)) ? currentBatch : 'All';
                                                            return (
                                                                <div className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200/80 transition-colors border border-slate-200/90 rounded-lg px-2 py-0.5 text-xs">
                                                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Batch:</span>
                                                                    <select
                                                                        value={selectValue}
                                                                        onChange={(e) => handleUpdateBankBatches(bank._id || bank.id, [e.target.value])}
                                                                        onClick={(e) => e.stopPropagation()}
                                                                        className="bg-transparent font-bold text-teal-800 hover:text-teal-900 border-none outline-none cursor-pointer pr-1 text-xs"
                                                                        title="Change batch for this question paper"
                                                                    >
                                                                        <option value="All">All Batches</option>
                                                                        {availableBatches.map((b) => (
                                                                            <option key={b} value={b}>{b}</option>
                                                                        ))}
                                                                    </select>
                                                                </div>
                                                            );
                                                        })()}
                                                    </div>
                                                    <div className="flex flex-wrap items-center gap-y-1 gap-x-4 text-xs text-slate-500 font-medium">
                                                        <span>{bank.questionsCount || bank.questions} questions</span>
                                                        <span>Uploaded {new Date(bank.createdAt || bank.uploaded).toLocaleDateString()}</span>
                                                        <span>{bank.attempts} attempts</span>
                                                    </div>
                                                    {bank.description ? (
                                                        <p className="text-xs text-slate-500 mt-1.5 line-clamp-2" title={bank.description}>{bank.description}</p>
                                                    ) : null}
                                                </div>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-2 md:gap-4 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 pt-3 md:pt-0 border-slate-100">
                                                <div className="flex items-center gap-3">
                                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter md:hidden">
                                                        {bank.status === 'published' ? 'Published' : bank.status === 'draft' ? 'Draft (hidden)' : 'Disabled'}
                                                    </span>
                                                    <div className="flex flex-col items-center">
                                                        <span className="text-[10px] font-bold text-slate-400 mb-1 uppercase tracking-tighter hidden md:block">Test Status</span>
                                                        <button
                                                            onClick={() => handleToggleStatus(bank)}
                                                            aria-label={bank.status === 'published' ? 'Unpublish question paper' : 'Publish question paper'}
                                                            title={bank.status === 'published' ? 'Unpublish question paper' : 'Publish question paper'}
                                                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${bank.status === 'published' ? 'bg-green-500' : 'bg-slate-300'}`}
                                                        >
                                                            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${bank.status === 'published' ? 'translate-x-6' : 'translate-x-1'}`} />
                                                        </button>
                                                        <span className={`text-[10px] font-bold mt-1 uppercase hidden md:block ${bank.status === 'published' ? 'text-green-600' : 'text-slate-400'}`}>
                                                            {bank.status === 'published' ? 'Published' : bank.status === 'draft' ? 'Draft (hidden)' : 'Disabled'}
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="w-px h-8 bg-slate-100 mx-1 hidden md:block"></div>
                                                <div className="flex items-center gap-1">
                                                    <button
                                                        onClick={() => { setStatsBank(bank); fetchBankStats(bank._id); }}
                                                        className="p-2 text-slate-400 hover:text-indigo-600 transition-colors"
                                                        title="Viewers & Attempts"
                                                    >
                                                        <Eye size={18} />
                                                    </button>
                                                    <button onClick={() => handleDownload(bank)} className="p-2 text-slate-400 hover:text-teal-600 transition-colors" title="Download"><Download size={18} /></button>
                                                    <button onClick={() => handleDuplicate(bank)} className="p-2 text-slate-400 hover:text-purple-600 transition-colors" title="Duplicate Question Paper"><Copy size={18} /></button>
                                                    <button onClick={() => setEditingBank(bank)} className="p-2 text-slate-400 hover:text-blue-600 transition-colors" title="Edit"><Edit size={18} /></button>
                                                    <button onClick={() => handleDelete(bank._id)} className="p-2 text-slate-400 hover:text-red-600 transition-colors" title="Delete"><Trash2 size={18} /></button>
                                                </div>
                                            </div>
                                        </div>
                                    )) : (
                                        <div className="text-center py-16 text-slate-400">
                                            <div className="text-4xl mb-3">📭</div>
                                            <p className="font-medium">No tests found in <span className="font-bold">{selectedVaultCategory}</span>.</p>
                                            <p className="text-sm mt-1">Click "Upload New" to add the first test here.</p>
                                        </div>
                                    )}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* CONTENT: STUDENTS */}
            {
                activeTab === 'Students' && (
                    <div>
                        <div className="mb-8">
                            <div className="relative w-full md:w-96">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                <input
                                    type="text"
                                    placeholder="Search students..."
                                    value={studentSearchQuery}
                                    onChange={(e) => setStudentSearchQuery(e.target.value)}
                                    className="pl-10 pr-4 py-2 w-full rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500/20 text-sm"
                                />
                            </div>
                        </div>

                        {/* DESKTOP VIEW */}
                        <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm hidden md:block">
                            <table className="w-full text-left">
                                <thead className="bg-slate-50 text-xs font-bold text-slate-500 uppercase tracking-wider">
                                    <tr>
                                        <th className="px-6 py-4">Student</th>
                                        <th className="px-6 py-4 text-center">Course</th>
                                        <th className="px-6 py-4 text-center">Tests</th>
                                        <th className="px-6 py-4 text-center">Avg Score</th>
                                        <th className="px-6 py-4 text-center">Trend</th>
                                        <th className="px-6 py-4">Last Active</th>
                                        <th className="px-6 py-4 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 text-sm">
                                    {filteredStudents.map((user, i) => (
                                        <tr key={i} className="hover:bg-slate-50 transition-colors">
                                            <td className="px-6 py-4">
                                                <div>
                                                    <p className="font-bold text-slate-900">{user.fullName}</p>
                                                    <p className="text-slate-400 text-xs">{user.email}</p>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <div className="flex flex-col items-center gap-1">
                                                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-black tracking-wider ${
                                                        user.category === 'AIAPGET' ? 'bg-indigo-100 text-indigo-700' :
                                                        user.category === 'Crash Course' ? 'bg-rose-100 text-rose-700' :
                                                        user.category === 'Both' ? 'bg-teal-100 text-teal-700' :
                                                        'bg-orange-100 text-orange-700'
                                                    }`}>
                                                        {user.category || 'Both'}
                                                    </span>
                                                    {(user.batches?.length || (user.batch && user.batch !== 'All')) ? (
                                                        <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-slate-100 text-slate-700 border border-slate-200">
                                                            {(user.batches?.length ? user.batches : [user.batch]).join(', ')}
                                                        </span>
                                                    ) : (
                                                        <span className="text-[9px] font-semibold text-slate-400">All Batches</span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-center font-medium">{user.testsCompleted || 0}</td>
                                            <td className="px-6 py-4 text-center">
                                                <span className="bg-teal-100 text-teal-700 px-2 py-1 rounded font-bold text-xs">{user.averageScore || '-'}%</span>
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <div className="flex justify-center text-green-500"><TrendingUp size={16} /></div>
                                            </td>
                                            <td className="px-6 py-4 text-slate-500 font-medium">
                                                {user.lastActive ? new Date(user.lastActive).toLocaleDateString() : 'Never'}
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <div className="flex flex-wrap justify-end items-center gap-3">
                                                    <button
                                                        onClick={() => handleDownloadStudentProgress(user, 'word')}
                                                        disabled={downloadingReport?.id === user._id}
                                                        className="text-indigo-600 font-bold hover:underline text-xs disabled:opacity-50"
                                                        title="Download Word progress report"
                                                    >
                                                        Word
                                                    </button>
                                                    <button
                                                        onClick={() => handleDownloadStudentProgress(user, 'pdf')}
                                                        disabled={downloadingReport?.id === user._id}
                                                        className="text-indigo-600 font-bold hover:underline text-xs disabled:opacity-50"
                                                        title="Download PDF progress report"
                                                    >
                                                        PDF
                                                    </button>
                                                    <button onClick={() => setEditingStudent(user)} className="text-teal-600 font-bold hover:underline text-xs flex items-center gap-1">
                                                        <Edit size={13} /> Edit
                                                    </button>
                                                    <button onClick={() => setSelectedStudent(user)} className="text-blue-600 font-bold hover:underline text-xs">View</button>
                                                    <button onClick={() => handleDeleteStudent(user._id)} className="text-red-600 font-bold hover:underline text-xs">Delete</button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    {filteredStudents.length === 0 && (
                                        <tr>
                                            <td colSpan="7" className="text-center py-8 text-slate-400">
                                                No students found. (Total Users fetched: {users.length})
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* MOBILE VIEW */}
                        <div className="space-y-4 block md:hidden">
                            {filteredStudents.length > 0 ? (
                                filteredStudents.map((user, i) => (
                                    <div key={i} className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex flex-col gap-3">
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <p className="font-bold text-slate-900">{user.fullName}</p>
                                                <p className="text-slate-400 text-xs">{user.email}</p>
                                            </div>
                                            <div className="flex flex-col items-end gap-1">
                                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-black tracking-wider ${
                                                    user.category === 'AIAPGET' ? 'bg-indigo-100 text-indigo-700' :
                                                    user.category === 'Crash Course' ? 'bg-rose-100 text-rose-700' :
                                                    user.category === 'Both' ? 'bg-teal-100 text-teal-700' :
                                                    'bg-orange-100 text-orange-700'
                                                }`}>
                                                    {user.category || 'Both'}
                                                </span>
                                                <span className="text-[10px] text-slate-500">
                                                    {user.lastActive ? new Date(user.lastActive).toLocaleDateString() : 'Never'}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap gap-2 text-xs font-medium">
                                            <div className="bg-slate-50 px-3 py-1.5 rounded-lg flex-1">
                                                <span className="text-slate-400 block mb-0.5 text-[10px] uppercase">Tests</span>
                                                {user.testsCompleted || 0}
                                            </div>
                                            <div className="bg-teal-50 px-3 py-1.5 rounded-lg flex-1 text-teal-700">
                                                <span className="text-teal-400 block mb-0.5 text-[10px] uppercase">Avg Score</span>
                                                {user.averageScore || '-'}%
                                            </div>
                                            <div className="bg-green-50 px-3 py-1.5 rounded-lg flex-1 text-green-600 flex flex-col justify-center items-center">
                                                <span className="text-green-400 block mb-0.5 text-[10px] uppercase">Trend</span>
                                                <TrendingUp size={14} />
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap justify-end items-center gap-3 pt-2 border-t border-slate-50">
                                            <button
                                                onClick={() => handleDownloadStudentProgress(user, 'word')}
                                                disabled={downloadingReport?.id === user._id}
                                                className="text-indigo-600 font-bold hover:underline text-xs p-1 disabled:opacity-50"
                                            >
                                                Word report
                                            </button>
                                            <button
                                                onClick={() => handleDownloadStudentProgress(user, 'pdf')}
                                                disabled={downloadingReport?.id === user._id}
                                                className="text-indigo-600 font-bold hover:underline text-xs p-1 disabled:opacity-50"
                                            >
                                                PDF report
                                            </button>
                                            <button onClick={() => setEditingStudent(user)} className="text-teal-600 font-bold hover:underline text-xs p-1 flex items-center gap-1">
                                                <Edit size={13} /> Edit Course
                                            </button>
                                            <button onClick={() => setSelectedStudent(user)} className="text-blue-600 font-bold hover:underline text-xs p-1">View Details</button>
                                            <button onClick={() => handleDeleteStudent(user._id)} className="text-red-600 font-bold hover:underline text-xs p-1">Delete</button>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="bg-white p-6 rounded-xl border border-slate-100 text-center text-slate-400 font-medium text-sm">
                                    No students found.
                                </div>
                            )}
                        </div>
                    </div>
                )
            }
            {/* CONTENT: REQUESTS */}
            {
                activeTab === 'Requests' && (
                    <div className="space-y-6">
                        <div className="flex bg-slate-100 p-1 rounded-xl w-fit">
                            <button
                                onClick={() => setRequestType('registration')}
                                className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${requestType === 'registration' ? 'bg-white text-[#C2410C] shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                            >
                                Registration ({pendingRegistrations.length})
                            </button>
                            <button
                                onClick={() => setRequestType('reattempt')}
                                className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${requestType === 'reattempt' ? 'bg-white text-[#C2410C] shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                            >
                                Re-attempts ({reattemptRequests.filter(r => r.status === 'pending').length})
                            </button>
                            <button
                                onClick={() => setRequestType('enquiries')}
                                className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${requestType === 'enquiries' ? 'bg-white text-[#C2410C] shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                            >
                                Enquiries ({enquiries.length})
                            </button>
                        </div>

                        <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm">
                            {requestType === 'registration' ? (
                                <>
                                    {/* DESKTOP VIEW */}
                                    <div className="hidden md:block overflow-x-auto">
                                        <table className="w-full text-left md:min-w-full">
                                    <thead className="bg-slate-50 text-xs font-bold text-slate-500 uppercase tracking-wider">
                                        <tr>
                                            <th className="px-6 py-4">User Details</th>
                                            <th className="px-6 py-4">Role</th>
                                            <th className="px-6 py-4 text-center">Course</th>
                                            <th className="px-6 py-4">Registration Date</th>
                                            <th className="px-6 py-4 text-right">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 text-sm">
                                        {pendingRegistrations.map((user, i) => (
                                            <tr key={i} className="hover:bg-slate-50">
                                                <td className="px-6 py-4">
                                                    <p className="font-bold text-slate-900">{user.fullName}</p>
                                                    <p className="text-xs text-slate-400">{user.email}</p>
                                                </td>
                                                <td className="px-6 py-4 uppercase font-bold text-xs text-slate-500">
                                                    {user.role}
                                                </td>
                                                <td className="px-6 py-4 text-center">
                                                    <span className={`px-2 py-1 rounded-full text-[10px] font-black tracking-wider ${user.category === 'AIAPGET' ? 'bg-indigo-100 text-indigo-700' : user.category === 'Crash Course' ? 'bg-rose-100 text-rose-700' : 'bg-orange-100 text-orange-700'}`}>
                                                        {user.category || 'MRB'}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-slate-500">{new Date(user.createdAt).toLocaleDateString()}</td>
                                                <td className="px-6 py-4 text-right flex justify-end gap-2">
                                                    <button onClick={() => setSelectedStudent(user)} className="bg-blue-50 text-blue-600 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-blue-100 transition-colors flex items-center gap-1">
                                                        <Users size={14} /> View Details
                                                    </button>
                                                    <button onClick={() => handleApprovalAction(user._id, 'approve')} className="bg-green-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-green-700 transition-colors flex items-center gap-1">
                                                        <Check size={14} /> Approve
                                                    </button>
                                                    <button onClick={() => handleApprovalAction(user._id, 'reject')} className="bg-red-50 text-red-600 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-red-100 transition-colors flex items-center gap-1">
                                                        <X size={14} /> Reject
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                        {pendingRegistrations.length === 0 && (
                                            <tr>
                                                <td colSpan="5" className="text-center py-10 text-slate-400 font-medium italic">No pending registrations found</td>
                                            </tr>
                                        )}
                                    </tbody>
                                        </table>
                                    </div>

                                    {/* MOBILE VIEW */}
                                    <div className="md:hidden divide-y divide-slate-100">
                                        {pendingRegistrations.map((user, i) => (
                                            <div key={i} className="p-4 space-y-4">
                                                <div className="flex justify-between items-start">
                                                    <div>
                                                        <p className="font-bold text-slate-900">{user.fullName}</p>
                                                        <p className="text-xs text-slate-400">{user.email}</p>
                                                    </div>
                                                    <span className={`px-2 py-1 rounded-full text-[10px] font-black tracking-wider ${user.category === 'AIAPGET' ? 'bg-indigo-100 text-indigo-700' : user.category === 'Crash Course' ? 'bg-rose-100 text-rose-700' : 'bg-orange-100 text-orange-700'}`}>
                                                        {user.category || 'MRB'}
                                                    </span>
                                                </div>
                                                <div className="flex justify-between text-[10px] font-bold text-slate-400 uppercase">
                                                    <span>Role: {user.role}</span>
                                                    <span>Date: {new Date(user.createdAt).toLocaleDateString()}</span>
                                                </div>
                                                <div className="flex flex-col gap-2">
                                                    <button onClick={() => setSelectedStudent(user)} className="w-full bg-blue-50 text-blue-600 py-2 rounded-lg text-xs font-bold hover:bg-blue-100 transition-colors flex items-center justify-center gap-2">
                                                        <Users size={14} /> View Details
                                                    </button>
                                                    <div className="flex gap-2">
                                                        <button onClick={() => handleApprovalAction(user._id, 'approve')} className="flex-1 bg-green-600 text-white py-2 rounded-lg text-xs font-bold hover:bg-green-700 transition-colors flex items-center justify-center gap-2">
                                                            <Check size={14} /> Approve
                                                        </button>
                                                        <button onClick={() => handleApprovalAction(user._id, 'reject')} className="flex-1 bg-red-50 text-red-600 py-2 rounded-lg text-xs font-bold hover:bg-red-100 transition-colors flex items-center justify-center gap-2">
                                                            <X size={14} /> Reject
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                        {pendingRegistrations.length === 0 && (
                                            <div className="p-10 text-center text-slate-400 font-medium italic">No pending registrations found</div>
                                        )}
                                    </div>
                                </>
                            ) : requestType === 'reattempt' ? (
                                <>
                                    {/* DESKTOP VIEW */}
                                    <div className="hidden md:block overflow-x-auto">
                                        <table className="w-full text-left md:min-w-full">
                                    <thead className="bg-slate-50 text-xs font-bold text-slate-500 uppercase tracking-wider">
                                        <tr>
                                            <th className="px-6 py-4">Student</th>
                                            <th className="px-6 py-4">Assessment</th>
                                            <th className="px-6 py-4">Date</th>
                                            <th className="px-6 py-4 text-right">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 text-sm">
                                        {reattemptRequests.filter(r => r.status === 'pending').map((req, i) => (
                                            <tr key={i} className="hover:bg-slate-50">
                                                <td className="px-6 py-4">
                                                    <p className="font-bold text-slate-900">{req.userId?.fullName}</p>
                                                    <p className="text-xs text-slate-400">{req.userId?.email}</p>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <p className="font-medium text-slate-700">{req.testId?.title}</p>
                                                </td>
                                                <td className="px-6 py-4 text-slate-500">{new Date(req.createdAt).toLocaleDateString()}</td>
                                                <td className="px-6 py-4 text-right flex justify-end gap-2">
                                                    <button onClick={() => handleReattemptAction(req._id, 'approved')} className="bg-green-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-green-700 transition-colors flex items-center gap-1">
                                                        <Check size={14} /> Approve
                                                    </button>
                                                    <button onClick={() => handleReattemptAction(req._id, 'rejected')} className="bg-red-50 text-red-600 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-red-100 transition-colors flex items-center gap-1">
                                                        <X size={14} /> Reject
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                        {reattemptRequests.filter(r => r.status === 'pending').length === 0 && (
                                            <tr>
                                                <td colSpan="4" className="text-center py-10 text-slate-400 font-medium italic">No pending re-attempt requests</td>
                                            </tr>
                                        )}
                                    </tbody>
                                        </table>
                                    </div>

                                    {/* MOBILE VIEW */}
                                    <div className="md:hidden divide-y divide-slate-100">
                                        {reattemptRequests.filter(r => r.status === 'pending').map((req, i) => (
                                            <div key={i} className="p-4 space-y-4">
                                                <div className="flex justify-between items-start">
                                                    <div>
                                                        <p className="font-bold text-slate-900">{req.userId?.fullName}</p>
                                                        <p className="text-xs text-slate-400">{req.userId?.email}</p>
                                                    </div>
                                                    <span className="text-[10px] text-slate-400 font-medium">{new Date(req.createdAt).toLocaleDateString()}</span>
                                                </div>
                                                <div>
                                                    <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Assessment</p>
                                                    <p className="text-sm font-medium text-slate-700">{req.testId?.title}</p>
                                                </div>
                                                <div className="flex gap-2">
                                                    <button onClick={() => handleReattemptAction(req._id, 'approved')} className="flex-1 bg-green-600 text-white py-2 rounded-lg text-xs font-bold hover:bg-green-700 transition-colors flex items-center justify-center gap-2">
                                                        <Check size={14} /> Approve
                                                    </button>
                                                    <button onClick={() => handleReattemptAction(req._id, 'rejected')} className="flex-1 bg-red-50 text-red-600 py-2 rounded-lg text-xs font-bold hover:bg-red-100 transition-colors flex items-center justify-center gap-2">
                                                        <X size={14} /> Reject
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                        {reattemptRequests.filter(r => r.status === 'pending').length === 0 && (
                                            <div className="p-10 text-center text-slate-400 font-medium italic">No pending re-attempt requests</div>
                                        )}
                                    </div>
                                </>
                            ) : (
                                <div className="divide-y divide-slate-100">
                                    {enquiries.length > 0 ? enquiries.map((enquiry) => (
                                        <article key={enquiry._id} className="p-5 md:p-6">
                                            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 mb-3">
                                                <div>
                                                    <p className="font-bold text-slate-900">{enquiry.name}</p>
                                                    <a href={`tel:${enquiry.phone}`} className="text-sm text-blue-700 hover:underline">{enquiry.phone}</a>
                                                    {enquiry.email && (
                                                        <a href={`mailto:${enquiry.email}`} className="block text-sm text-blue-700 hover:underline break-all">{enquiry.email}</a>
                                                    )}
                                                    {enquiry.academicYear && (
                                                        <p className="mt-1 text-xs font-bold text-slate-500">Academic Year: {enquiry.academicYear}</p>
                                                    )}
                                                </div>
                                                <time className="text-xs text-slate-400">
                                                    {new Date(enquiry.createdAt).toLocaleString()}
                                                </time>
                                            </div>
                                            <p className="text-sm text-slate-600 whitespace-pre-wrap break-words">{enquiry.message}</p>
                                        </article>
                                    )) : (
                                        <p className="p-10 text-center text-slate-400 font-medium italic">No enquiries received yet</p>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                )
            }
            {/* CONTENT: REVIEWS */}
            {activeTab === 'Reviews' && (
                <div className="space-y-6">
                    {/* DESKTOP VIEW */}
                    <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm hidden md:block">
                        <table className="w-full text-left">
                            <thead className="bg-slate-50 text-xs font-bold text-slate-500 uppercase">
                                <tr>
                                    <th className="px-6 py-4">Student</th>
                                    <th className="px-6 py-4">Review content</th>
                                    <th className="px-6 py-4 text-center">Rating</th>
                                    <th className="px-6 py-4">Status</th>
                                    <th className="px-6 py-4 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-sm">
                                {reviews.map((review, i) => (
                                    <tr key={i} className="hover:bg-slate-50">
                                        <td className="px-6 py-4">
                                            <p className="font-bold text-slate-900">{review.name}</p>
                                            <p className="text-xs text-slate-400">{review.userId?.email || 'N/A'}</p>
                                        </td>
                                        <td className="px-6 py-4 max-w-md">
                                            {editingReview?._id === review._id ? (
                                                <div className="flex flex-col gap-2">
                                                    <textarea
                                                        value={editingReview.text}
                                                        onChange={(e) => setEditingReview({ ...editingReview, text: e.target.value })}
                                                        className="w-full p-2 border rounded-lg text-sm"
                                                        rows="3"
                                                    />
                                                    <div className="flex gap-2">
                                                        <button onClick={() => requestUpdateReview(review._id, editingReview.text)} className="text-green-600 text-xs font-bold hover:underline">Save</button>
                                                        <button onClick={() => setEditingReview(null)} className="text-red-500 text-xs font-bold hover:underline">Cancel</button>
                                                    </div>
                                                </div>
                                            ) : (
                                                <p className="text-slate-600 truncate" title={review.text}>{review.text}</p>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <div className="flex justify-center gap-0.5">
                                                {[...Array(5)].map((_, idx) => (
                                                    <Star key={idx} size={12} className={idx < review.rating ? "text-amber-400 fill-amber-400" : "text-slate-200"} />
                                                ))}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`px-2 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${review.status === 'approved' ? 'bg-green-100 text-green-700' :
                                                review.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                                                }`}>
                                                {review.status}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex justify-end gap-2">
                                                <button onClick={() => setEditingReview(review)} className="text-blue-600 hover:bg-blue-50 p-1.5 rounded-lg transition-colors border border-blue-100" title="Edit">
                                                    <Edit size={16} />
                                                </button>
                                                {review.status !== 'approved' && (
                                                    <button onClick={() => handleReviewAction(review._id, 'approved')} className="text-green-600 hover:bg-green-50 p-1.5 rounded-lg transition-colors border border-green-100" title="Approve">
                                                        <Check size={16} />
                                                    </button>
                                                )}
                                                {review.status !== 'rejected' && review.status !== 'approved' && (
                                                    <button onClick={() => handleReviewAction(review._id, 'rejected')} className="text-amber-600 hover:bg-amber-50 p-1.5 rounded-lg transition-colors border border-amber-100" title="Reject">
                                                        <X size={16} />
                                                    </button>
                                                )}
                                                <button onClick={() => handleReviewDelete(review._id)} className="text-red-600 hover:bg-red-50 p-1.5 rounded-lg transition-colors border border-red-100" title="Delete">
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {reviews.length === 0 && (
                                    <tr>
                                        <td colSpan="5" className="text-center py-10 text-slate-400">No reviews found</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* MOBILE VIEW */}
                    <div className="space-y-4 block md:hidden">
                        {reviews.length > 0 ? reviews.map((review, i) => (
                            <div key={i} className="bg-white p-4 md:p-6 rounded-xl border border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:shadow-sm transition-shadow">
                                <div className="w-full md:w-1/4">
                                    <p className="font-bold text-slate-900">{review.name}</p>
                                    <p className="text-xs text-slate-400">{review.userId?.email || 'N/A'}</p>
                                    <div className="flex items-center gap-0.5 mt-2">
                                        {[...Array(5)].map((_, idx) => (
                                            <Star key={idx} size={12} className={idx < review.rating ? "text-amber-400 fill-amber-400" : "text-slate-200"} />
                                        ))}
                                    </div>
                                </div>

                                <div className="w-full md:w-1/2">
                                    {editingReview?._id === review._id ? (
                                        <div className="flex flex-col gap-2">
                                            <textarea
                                                value={editingReview.text}
                                                onChange={(e) => setEditingReview({ ...editingReview, text: e.target.value })}
                                                className="w-full p-2 border rounded-lg text-sm"
                                                rows="3"
                                            />
                                            <div className="flex gap-2">
                                                <button onClick={() => requestUpdateReview(review._id, editingReview.text)} className="text-green-600 text-xs font-bold hover:underline">Save</button>
                                                <button onClick={() => setEditingReview(null)} className="text-red-500 text-xs font-bold hover:underline">Cancel</button>
                                            </div>
                                        </div>
                                    ) : (
                                        <p className="text-sm text-slate-600" title={review.text}>{review.text}</p>
                                    )}
                                </div>

                                <div className="flex flex-wrap items-center gap-4 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 pt-3 md:pt-0 border-slate-100">
                                    <span className={`px-2 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${review.status === 'approved' ? 'bg-green-100 text-green-700' :
                                        review.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                                        }`}>
                                        {review.status}
                                    </span>
                                    <div className="flex items-center gap-1">
                                        <button onClick={() => setEditingReview(review)} className="text-blue-600 hover:bg-blue-50 p-2 rounded-lg transition-colors" title="Edit">
                                            <Edit size={16} />
                                        </button>
                                        {review.status !== 'approved' && (
                                            <button onClick={() => handleReviewAction(review._id, 'approved')} className="text-green-600 hover:bg-green-50 p-2 rounded-lg transition-colors" title="Approve">
                                                <Check size={16} />
                                            </button>
                                        )}
                                        {review.status !== 'rejected' && review.status !== 'approved' && (
                                            <button onClick={() => handleReviewAction(review._id, 'rejected')} className="text-amber-600 hover:bg-amber-50 p-2 rounded-lg transition-colors" title="Reject">
                                                <X size={16} />
                                            </button>
                                        )}
                                        <button onClick={() => handleReviewDelete(review._id)} className="text-red-600 hover:bg-red-50 p-2 rounded-lg transition-colors" title="Delete">
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )) : (
                            <div className="bg-white rounded-2xl border border-slate-100 p-10 text-center text-slate-400">
                                No reviews found
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* CONTENT: VIDEOS */}
            {activeTab === 'Videos' && (
                <VideoManagement API_URL={API_URL} />
            )}

            {/* Modals */}
            {isUploadModalOpen && (
                <UploadModal
                    onClose={() => setIsUploadModalOpen(false)}
                    onSuccess={handleUploadSuccess}
                    onAuthError={handleLogout}
                    defaultCategory={selectedVaultCategory}
                    categories={categories}
                />
            )}
            {editingBank && (
                <EditQuestionBankModal
                    bank={editingBank}
                    onClose={() => setEditingBank(null)}
                    onSuccess={handleUploadSuccess}
                    categories={categories}
                />
            )}
            {selectedStudent && (
                <StudentDetailsModal
                    student={selectedStudent}
                    onClose={() => setSelectedStudent(null)}
                    onEdit={(student) => setEditingStudent(student)}
                />
            )}
            {editingStudent && (
                <EditStudentModal
                    student={editingStudent}
                    categories={categories}
                    onClose={() => setEditingStudent(null)}
                    onSuccess={() => {
                        setEditingStudent(null);
                        fetchAllData();
                    }}
                />
            )}
            {showAddCategoryModal && (
                <div className="fixed inset-0 bg-black/60 z-[90] flex items-center justify-center p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl p-6 relative animate-in zoom-in duration-200">
                        <button
                            onClick={() => setShowAddCategoryModal(false)}
                            className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-slate-100 text-slate-400"
                        >
                            <X size={18} />
                        </button>
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center font-bold">
                                <Plus size={20} />
                            </div>
                            <div>
                                <h3 className="font-bold text-slate-800 text-base">Add New Category</h3>
                                <p className="text-[11px] text-slate-400">Create a category to organize question banks and videos.</p>
                            </div>
                        </div>
                        <form onSubmit={handleAddCategory} className="space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                                    Category Name
                                </label>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g. Clinical, Surgery, Revision"
                                    value={newCategoryName}
                                    onChange={(e) => setNewCategoryName(e.target.value)}
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/20 text-sm font-medium"
                                    autoFocus
                                />
                            </div>
                            <div className="flex gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setShowAddCategoryModal(false)}
                                    className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-50 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={categoryLoading || !newCategoryName.trim()}
                                    className="flex-1 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs shadow-md shadow-orange-700/20 disabled:opacity-50 transition-all"
                                >
                                    {categoryLoading ? 'Creating...' : 'Create Category'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
            {showAddBatchModal && (
                <div className="fixed inset-0 bg-black/60 z-[90] flex items-center justify-center p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl p-6 relative animate-in zoom-in duration-200">
                        <button
                            onClick={() => setShowAddBatchModal(false)}
                            className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-slate-100 text-slate-400"
                        >
                            <X size={18} />
                        </button>
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center font-bold">
                                <Plus size={20} />
                            </div>
                            <div>
                                <h3 className="font-bold text-slate-800 text-base">
                                    Add Batch to {targetCategoryForBatch || selectedVaultCategory}
                                </h3>
                                <p className="text-[11px] text-slate-400">Tests set for this batch will be visible only to its students.</p>
                            </div>
                        </div>
                        <form onSubmit={handleAddBatch} className="space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                                    Category
                                </label>
                                <input
                                    type="text"
                                    disabled
                                    value={targetCategoryForBatch || selectedVaultCategory || ''}
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-700 text-sm font-bold cursor-not-allowed"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                                    New Batch Name
                                </label>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g. Batch 3, 2025 Batch, Morning Batch"
                                    value={newBatchName}
                                    onChange={(e) => setNewBatchName(e.target.value)}
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500/20 text-sm font-medium"
                                    autoFocus
                                />
                            </div>
                            <div className="flex gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setShowAddBatchModal(false)}
                                    className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-50 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={batchLoading || !newBatchName.trim()}
                                    className="flex-1 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-md shadow-teal-700/20 disabled:opacity-50 transition-all"
                                >
                                    {batchLoading ? 'Creating...' : 'Create Batch'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
            {duplicatingBank && (
                <DuplicateQuestionBankModal
                    bank={duplicatingBank}
                    categories={categories}
                    onClose={() => setDuplicatingBank(null)}
                    onSuccess={(newBank) => {
                        setDuplicatingBank(null);
                        fetchAllData();
                        if (newBank) {
                            setEditingBank(newBank);
                        }
                    }}
                />
            )}
            {showCombineModal && (
                <CombinePapersModal
                    papers={questionBanks.filter(bank => selectedPaperIds.includes(bank._id || bank.id))}
                    categories={categories}
                    defaultCategory={selectedVaultCategory}
                    defaultBatch={selectedVaultBatch}
                    onClose={() => setShowCombineModal(false)}
                    onSuccess={(newBank) => {
                        setShowCombineModal(false);
                        setSelectedPaperIds([]);
                        fetchAllData();
                        if (newBank) setEditingBank(newBank);
                    }}
                />
            )}
            {statsBank && (
                <QuestionBankStatsModal
                    bank={statsBank}
                    data={statsData}
                    loading={loadingStats}
                    onClose={() => setStatsBank(null)}
                    setAnalyzingAttempt={setAnalyzingAttempt}
                />
            )}
            {analyzingAttempt && (
                <AttemptAnalysisModal
                    attempt={analyzingAttempt}
                    questions={statsData.questions}
                    onClose={() => setAnalyzingAttempt(null)}
                />
            )}
        </div >
    </AdminLayout >
);
};

// Sub-components
const OverviewCard = ({ icon, value, label }) => (
    <div className="bg-white p-6 rounded-2xl border border-slate-100 flex flex-col items-center text-center hover:shadow-md transition-shadow">
        <div className="mb-4 bg-slate-50 p-3 rounded-xl">{icon}</div>
        <h3 className="text-3xl font-serif font-bold text-slate-800 mb-1">{value}</h3>
        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{label}</p>
    </div>
);

const CombinePapersModal = ({ papers, categories = [], defaultCategory, defaultBatch, onClose, onSuccess }) => {
    const getCatName = (cat) => typeof cat === 'string' ? cat : (cat?.name || '');
    const getCatBatches = (catName) => {
        const found = categories.find(c => getCatName(c) === catName);
        return (found && typeof found === 'object' && Array.isArray(found.batches)) ? found.batches : [];
    };

    const sourceTitles = papers.map(p => p.title).filter(Boolean);
    const suggestedTitle = sourceTitles.length ? `${sourceTitles.slice(0, 3).join(' + ')}${sourceTitles.length > 3 ? ' + more' : ''}` : 'Combined Question Paper';
    const totalQuestions = papers.reduce((sum, paper) => {
        const count = paper.questionsCount || (Array.isArray(paper.questions) ? paper.questions.length : 0);
        return sum + (Number(count) || 0);
    }, 0);
    const totalDuration = papers.reduce((sum, paper) => sum + (Number(paper.duration) || 0), 0) || 60;

    const [title, setTitle] = useState(suggestedTitle);
    const [description, setDescription] = useState('');
    const [difficulty, setDifficulty] = useState(papers[0]?.difficulty || 'Medium');
    const [duration, setDuration] = useState(totalDuration);
    const [status, setStatus] = useState('published');
    const [negativeMarking, setNegativeMarking] = useState(papers.some(p => p.negativeMarking));
    const [targetCategory, setTargetCategory] = useState(defaultCategory || getCatName(categories[0]) || 'Both');
    const [targetBatch, setTargetBatch] = useState(defaultBatch && defaultBatch !== 'All' ? defaultBatch : 'All');
    const [loading, setLoading] = useState(false);

    const availableBatches = getCatBatches(targetCategory);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (papers.length < 2) return alert('Select at least two question papers.');
        if (!title.trim()) return alert('Enter a title for the combined paper.');
        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const res = await axios.post(`${API_URL}/api/admin/question-banks/combine`, {
                ids: papers.map(p => p._id || p.id),
                title: title.trim(),
                description,
                difficulty,
                category: [targetCategory],
                batches: [targetBatch || 'All'],
                duration: Number(duration) || 60,
                negativeMarking,
                status
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            alert(`Combined ${papers.length} papers into one (${res.data.questionsCount || totalQuestions} questions). The paper is ${status === 'published' ? 'published and visible to eligible students' : 'saved as a draft'}.`);
            onSuccess(res.data.bank);
        } catch (err) {
            alert(err.response?.data?.message || 'Failed to combine question papers');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/60 z-[90] flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl p-6 relative">
                <button onClick={onClose} className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-slate-100 text-slate-400">
                    <X size={18} />
                </button>
                <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                        <Layers size={20} />
                    </div>
                    <div>
                        <h3 className="text-lg font-serif font-bold text-slate-800">Combine question papers</h3>
                        <p className="text-xs text-slate-500">{papers.length} papers · about {totalQuestions} questions</p>
                    </div>
                </div>
                <ul className="mb-4 max-h-28 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs text-slate-600 space-y-1">
                    {papers.map(paper => (
                        <li key={paper._id || paper.id} className="truncate">• {paper.title}</li>
                    ))}
                </ul>
                <form onSubmit={handleSubmit} className="space-y-3">
                    <div>
                        <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">New paper title</label>
                        <input
                            required
                            value={title}
                            onChange={e => setTitle(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">Description</label>
                        <textarea
                            value={description}
                            onChange={e => setDescription(e.target.value)}
                            placeholder="Describe the combined paper"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm min-h-[72px] resize-y focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">Difficulty</label>
                            <select value={difficulty} onChange={e => setDifficulty(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
                                <option>Easy</option>
                                <option>Medium</option>
                                <option>Hard</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">Duration (min)</label>
                            <input type="number" min="1" value={duration} onChange={e => setDuration(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">Category</label>
                            <select
                                value={targetCategory}
                                onChange={e => { setTargetCategory(e.target.value); setTargetBatch('All'); }}
                                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                            >
                                {categories.map(c => {
                                    const name = getCatName(c);
                                    return <option key={name} value={name}>{name}</option>;
                                })}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">Batch</label>
                            <select value={targetBatch} onChange={e => setTargetBatch(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
                                <option value="All">All Batches</option>
                                {availableBatches.map(b => <option key={b} value={b}>{b}</option>)}
                            </select>
                        </div>
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">Save as</label>
                        <select value={status} onChange={e => setStatus(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
                            <option value="draft">Draft (hidden until you publish)</option>
                            <option value="published">Published</option>
                        </select>
                    </div>
                    <label className="flex items-center gap-2 text-sm text-slate-700">
                        <input type="checkbox" checked={negativeMarking} onChange={e => setNegativeMarking(e.target.checked)} className="w-4 h-4 accent-indigo-600" />
                        Negative marking
                    </label>
                    <div className="flex gap-2 pt-2">
                        <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-50">Cancel</button>
                        <button type="submit" disabled={loading || papers.length < 2} className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs disabled:opacity-50">
                            {loading ? 'Combining...' : 'Create combined paper'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const DuplicateQuestionBankModal = ({ bank, categories = [], onClose, onSuccess }) => {
    const getCatName = (cat) => typeof cat === 'string' ? cat : (cat?.name || '');
    const getCatBatches = (catName) => {
        const found = categories.find(c => getCatName(c) === catName);
        return (found && typeof found === 'object' && Array.isArray(found.batches)) ? found.batches : [];
    };

    const initialCat = Array.isArray(bank.category) && bank.category[0] ? bank.category[0] : (bank.category || 'MRB');
    const initialBatches = getCatBatches(initialCat);
    const initialBatchVal = Array.isArray(bank.batches) && initialBatches.includes(bank.batches[0]) ? bank.batches[0] : 'All';
    const [title, setTitle] = useState(`${bank.title} (Copy)`);
    const [targetCategory, setTargetCategory] = useState(initialCat);
    const [targetBatch, setTargetBatch] = useState(initialBatchVal);
    const [loading, setLoading] = useState(false);

    const availableBatches = getCatBatches(targetCategory);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!title.trim()) {
            alert('Please enter a paper title');
            return;
        }
        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const validBatch = (targetBatch === 'All' || availableBatches.includes(targetBatch)) ? targetBatch : 'All';
            const res = await axios.post(
                `${API_URL}/api/admin/question-banks/${bank._id || bank.id}/duplicate`,
                {
                    title: title.trim(),
                    category: [targetCategory],
                    batches: [validBatch]
                },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            alert(`Question paper duplicated successfully to "${targetCategory}" (Batch: ${validBatch})! Opening editor...`);
            onSuccess(res.data?.bank);
        } catch (err) {
            console.error("Duplicate failed", err);
            const msg = err.response?.data?.message || err.message;
            alert(`Failed to duplicate: ${msg}`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/60 z-[95] flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl p-6 relative animate-in zoom-in duration-200">
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-slate-100 text-slate-400 transition"
                >
                    <X size={18} />
                </button>
                <div className="flex items-center gap-2 mb-2">
                    <div className="p-2 bg-purple-100 text-purple-700 rounded-xl">
                        <Copy size={20} />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-slate-900">Duplicate Question Paper</h3>
                        <p className="text-[11px] text-slate-500">Clone into MRB, Crash Course, or any category & batch</p>
                    </div>
                </div>

                <div className="bg-purple-50/60 border border-purple-100 rounded-xl p-3 mb-4 text-xs text-purple-900">
                    <span className="font-bold text-purple-700 block mb-0.5">Original Source Paper:</span>
                    <span className="font-semibold text-slate-800">{bank.title}</span>
                    <div className="text-[11px] text-slate-500 mt-1">
                        Current Category: <span className="font-medium text-slate-700">{(Array.isArray(bank.category) ? bank.category : [bank.category || 'Both']).join(', ')}</span> | 
                        Batch: <span className="font-medium text-slate-700">{(Array.isArray(bank.batches) ? bank.batches : [bank.batches || 'All']).join(', ')}</span>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                            New Question Paper Title
                        </label>
                        <input
                            type="text"
                            required
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="e.g. Crash Course Model Paper 1"
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 font-medium"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                            Target Category / Exam
                        </label>
                        <select
                            value={targetCategory}
                            onChange={(e) => {
                                const newCat = e.target.value;
                                setTargetCategory(newCat);
                                setTargetBatch('All');
                            }}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 bg-white font-semibold text-slate-800 cursor-pointer"
                        >
                            {categories.map((c) => {
                                const cName = getCatName(c);
                                return <option key={cName} value={cName}>{cName}</option>;
                            })}
                        </select>
                        <p className="text-[11px] text-slate-400 mt-1">
                            Easily move or adapt papers across MRB, Crash Course, AIAPGET, or Both.
                        </p>
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                            Target Batch in {targetCategory}
                        </label>
                        <select
                            value={targetBatch}
                            onChange={(e) => setTargetBatch(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 bg-white font-semibold text-slate-800 cursor-pointer"
                        >
                            <option value="All">All Batches (Open to all {targetCategory} students)</option>
                            {availableBatches.map((b) => (
                                <option key={b} value={b}>{b}</option>
                            ))}
                        </select>
                        {availableBatches.length === 0 ? (
                            <p className="text-[11px] text-slate-400 mt-1">
                                No custom batches in {targetCategory} yet. Paper will be set to All Batches.
                            </p>
                        ) : (
                            <p className="text-[11px] text-teal-600 mt-1 font-medium">
                                {availableBatches.length} custom batch{availableBatches.length > 1 ? 'es' : ''} available in {targetCategory}.
                            </p>
                        )}
                    </div>

                    <div className="flex gap-2.5 pt-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-50 transition"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading || !title.trim()}
                            className="flex-1 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-600/20 disabled:opacity-50 transition"
                        >
                            {loading ? 'Duplicating...' : 'Duplicate Question Paper'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const UploadModal = ({ onClose, onSuccess, onAuthError, defaultCategory, categories = ['Both', 'MRB', 'AIAPGET', 'Crash Course'] }) => {
    const DRAFT_KEY = 'questionbank_draft';

    const getSavedDraft = () => {
        try {
            const saved = localStorage.getItem(DRAFT_KEY);
            return saved ? JSON.parse(saved) : null;
        } catch { return null; }
    };

    const draft = getSavedDraft();

    const getCatName = (cat) => typeof cat === 'string' ? cat : (cat?.name || '');
    const getCatBatches = (catName) => {
        const found = categories.find(c => getCatName(c) === catName);
        return (found && typeof found === 'object' && Array.isArray(found.batches)) ? found.batches : [];
    };

    const [formData, setFormData] = useState(draft?.formData || {
        title: '',
        description: '',
        difficulty: 'Easy',
        category: defaultCategory ? [defaultCategory] : ['Both'],
        batches: ['All'],
        negativeMarking: false,
        duration: 60,
        status: 'published',
        isSampleTest: false
    });

    const activeSelectedCats = Array.isArray(formData.category) ? formData.category : [formData.category];
    const availableBatchesForSelection = Array.from(new Set(
        activeSelectedCats.flatMap(cat => getCatBatches(cat))
    ));
    const [questions, setQuestions] = useState(draft?.questions || [
        { question: '', description: '', options: ['', '', '', ''], answer: null }
    ]);
    const [loading, setLoading] = useState(false);
    const [autoSaveStatus, setAutoSaveStatus] = useState(draft ? `Restored draft from ${new Date(draft.savedAt).toLocaleTimeString()}` : 'Auto-save ON');

    // Auto-save to localStorage every 30s and on change
    const saveDraft = React.useCallback(() => {
        try {
            localStorage.setItem(DRAFT_KEY, JSON.stringify({
                formData,
                questions: questions.map(q => ({ ...q, image: undefined, imagePreview: undefined })),
                savedAt: new Date().toISOString()
            }));
            setAutoSaveStatus(`Saved at ${new Date().toLocaleTimeString()}`);
        } catch (e) { console.error('Draft save failed', e); }
    }, [formData, questions]);

    useEffect(() => {
        const interval = setInterval(saveDraft, 30000);
        return () => clearInterval(interval);
    }, [saveDraft]);

    // Save on every change (debounced via interval above, also save immediately on unmount)
    useEffect(() => {
        setAutoSaveStatus('Unsaved changes...');
        const t = setTimeout(() => saveDraft(), 2000);
        return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [formData, questions]);



    const handleAddQuestion = () => {
        setQuestions([...questions, { question: '', description: '', options: ['', '', '', ''], answer: null, image: null, imagePreview: null }]);
    };

    const handleInsertQuestion = (index) => {
        const updatedQuestions = [...questions];
        updatedQuestions.splice(index, 0, { question: '', description: '', options: ['', '', '', ''], answer: null, image: null, imagePreview: null });
        setQuestions(updatedQuestions);
    };

    const handleRemoveQuestion = (index) => {
        const updatedQuestions = questions.filter((_, i) => i !== index);
        setQuestions(updatedQuestions);
    };

    const handleQuestionChange = (index, field, value) => {
        const updatedQuestions = [...questions];
        if (field === 'options') {
            const { optIdx, val } = value;
            updatedQuestions[index].options[optIdx] = val;
        } else if (field === 'image') {
            const file = value;
            updatedQuestions[index].image = file;
            updatedQuestions[index].imagePreview = file ? URL.createObjectURL(file) : null;
        } else {
            updatedQuestions[index][field] = value;
        }
        setQuestions(updatedQuestions);
    };


    const handleSubmit = async (e) => {
        e.preventDefault();
        if (questions.length === 0) return alert('Please add at least one question');
        const missingAnswerIdx = questions.findIndex(q => q.answer === null || q.answer === undefined || q.answer === '');
        if (missingAnswerIdx !== -1) {
            return alert(`Please select the correct option for Question ${missingAnswerIdx + 1}`);
        }

        setLoading(true);
        const data = new FormData();
        data.append('title', formData.title);
        data.append('description', formData.description || '');
        data.append('difficulty', formData.difficulty);
        data.append('category', formData.category);
        data.append('negativeMarking', formData.negativeMarking);
        data.append('duration', formData.duration);
        data.append('status', formData.status);
        data.append('isSampleTest', formData.isSampleTest);

        // Prepare questions for backend
        // We need to keep track of which file belongs to which question
        // Backend expects 'files' array and 'manualQuestions' JSON
        const questionsToSave = questions.map((q, index) => {
            if (q.image) {
                data.append('questionImages', q.image, `q-${index}`);
            }
            return {
                question: q.question,
                description: q.description || '',
                options: q.options,
                answer: q.answer
            };
        });

        data.append('manualQuestions', JSON.stringify(questionsToSave));
        data.append('questionsCount', questionsToSave.length);

        try {
            const token = localStorage.getItem('token');
            await axios.post(`${API_URL}/api/admin/question-banks`, data, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'multipart/form-data'
                }
            });
            onSuccess();
            localStorage.removeItem('questionbank_draft');
        } catch (err) {
            console.error(err);
            if (err.response && (err.response.status === 401 || err.response.status === 403)) {
                onAuthError();
            } else {
                alert('Upload failed: ' + (err.response?.data?.message || err.message));
            }
        } finally {
            setLoading(false);
        }
    };

    const triggerSubmit = async (e, forceStatus) => {
        e.preventDefault();
        const updatedStatus = forceStatus || formData.status;

        if (questions.length === 0) return alert('Please add at least one question');
        if (updatedStatus === 'published') {
            const missingAnswerIdx = questions.findIndex(q => q.answer === null || q.answer === undefined || q.answer === '');
            if (missingAnswerIdx !== -1) {
                return alert(`Please select the correct option for Question ${missingAnswerIdx + 1}`);
            }
        }

        setLoading(true);
        const data = new FormData();
        data.append('title', formData.title);
        data.append('description', formData.description || '');
        data.append('difficulty', formData.difficulty);
        data.append('category', Array.isArray(formData.category) ? formData.category.join(',') : formData.category);
        data.append('batches', Array.isArray(formData.batches) ? formData.batches.join(',') : (formData.batches || 'All'));
        data.append('negativeMarking', formData.negativeMarking);
        data.append('duration', formData.duration);
        data.append('status', updatedStatus);
        data.append('isSampleTest', formData.isSampleTest);

        const questionsToSave = questions.map((q, index) => {
            if (q.image) {
                data.append('questionImages', q.image, `q-${index}`);
            }
            return {
                question: q.question,
                description: q.description || '',
                options: q.options,
                answer: q.answer
            };
        });

        data.append('manualQuestions', JSON.stringify(questionsToSave));
        data.append('questionsCount', questionsToSave.length);

        try {
            const token = localStorage.getItem('token');
            await axios.post(`${API_URL}/api/admin/question-banks`, data, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'multipart/form-data'
                }
            });
            onSuccess();
            localStorage.removeItem('questionbank_draft');
        } catch (err) {
            console.error(err);
            if (err.response && (err.response.status === 401 || err.response.status === 403)) {
                onAuthError();
            } else {
                alert('Upload failed: ' + (err.response?.data?.message || err.message));
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in duration-200">
                <div className="p-4 md:p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                    <h3 className="text-lg md:text-xl font-serif font-bold text-slate-800">Create Question Bank</h3>
                    <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-full transition-colors"><X size={20} className="text-gray-500" /></button>
                </div>

                {/* Auto-save status bar */}
                <div className="flex items-center gap-2 px-4 md:px-6 py-2 bg-green-50 border-b border-green-100">
                    <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                    </span>
                    <span className="text-[11px] font-bold text-green-700 uppercase tracking-wider">Auto-save ON</span>
                    <span className="text-[11px] text-green-600 ml-1">• {autoSaveStatus}</span>
                </div>

                <div className="flex-1 overflow-y-auto p-6">
                    <form id="upload-form" onSubmit={handleSubmit} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                            <div className="md:col-span-2 lg:col-span-4">
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Title</label>
                                <input
                                    required
                                    type="text"
                                    className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#C2410C]/20 text-sm"
                                    placeholder="e.g., Annual Exam"
                                    value={formData.title}
                                    onChange={e => setFormData({ ...formData, title: e.target.value })}
                                />
                            </div>
                            <div className="md:col-span-2 lg:col-span-4">
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Description</label>
                                <textarea
                                    className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#C2410C]/20 text-sm min-h-[72px] resize-y"
                                    placeholder="Describe this question paper, topics covered, or instructions"
                                    value={formData.description || ''}
                                    onChange={e => setFormData({ ...formData, description: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Difficulty</label>
                                <select
                                    className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#C2410C]/20 text-sm bg-white"
                                    value={formData.difficulty}
                                    onChange={e => setFormData({ ...formData, difficulty: e.target.value })}
                                >
                                    <option>Easy</option>
                                    <option>Medium</option>
                                    <option>Hard</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Category</label>
                                <div className="flex flex-wrap gap-x-4 gap-y-2 mt-1">
                                    {categories.map(cat => {
                                        const catName = getCatName(cat);
                                        return (
                                            <label key={catName} className="flex items-center gap-1.5 cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    name="upload-category"
                                                    value={catName}
                                                    checked={Array.isArray(formData.category) ? formData.category.includes(catName) : formData.category === catName}
                                                    onChange={e => {
                                                        const checked = e.target.checked;
                                                        let newCats = Array.isArray(formData.category) ? [...formData.category] : [formData.category];
                                                        if (checked) {
                                                            if (catName === 'Both') newCats = ['Both'];
                                                            else {
                                                                newCats = newCats.filter(c => c !== 'Both');
                                                                if (!newCats.includes(catName)) newCats.push(catName);
                                                            }
                                                        } else {
                                                            newCats = newCats.filter(c => c !== catName);
                                                            if (newCats.length === 0) newCats = ['Both'];
                                                        }
                                                        setFormData({ ...formData, category: newCats, batches: ['All'] });
                                                    }}
                                                    className="w-4 h-4 accent-[#C2410C] rounded"
                                                />
                                                <span className="text-sm font-medium text-slate-700">{catName}</span>
                                            </label>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Batches Selection for selected categories */}
                            <div className="md:col-span-2 lg:col-span-4 bg-slate-100/80 p-3 rounded-xl border border-slate-200">
                                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                                    Target Batches (Tests will be visible ONLY to selected batches)
                                </label>
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                                    <label className="flex items-center gap-1.5 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={formData.batches?.includes('All')}
                                            onChange={e => {
                                                if (e.target.checked) {
                                                    setFormData({ ...formData, batches: ['All'] });
                                                } else {
                                                    setFormData({ ...formData, batches: [] });
                                                }
                                            }}
                                            className="w-4 h-4 accent-teal-600 rounded"
                                        />
                                        <span className="text-xs font-bold text-slate-800">All Batches</span>
                                    </label>
                                    {availableBatchesForSelection.map(bName => (
                                        <label key={bName} className="flex items-center gap-1.5 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={!formData.batches?.includes('All') && formData.batches?.includes(bName)}
                                                onChange={e => {
                                                    let cur = formData.batches?.filter(b => b !== 'All') || [];
                                                    if (e.target.checked) {
                                                        cur = [...cur, bName];
                                                    } else {
                                                        cur = cur.filter(b => b !== bName);
                                                    }
                                                    if (cur.length === 0) cur = ['All'];
                                                    setFormData({ ...formData, batches: cur });
                                                }}
                                                className="w-4 h-4 accent-teal-600 rounded"
                                            />
                                            <span className="text-xs font-medium text-slate-700">{bName}</span>
                                        </label>
                                    ))}
                                    {availableBatchesForSelection.length === 0 && (
                                        <span className="text-xs text-slate-400 italic">No custom batches yet in this category. Test will be available to All Batches.</span>
                                    )}
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Duration (Min)</label>
                                <input
                                    required
                                    type="number"
                                    className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#C2410C]/20 text-sm"
                                    value={formData.duration}
                                    onChange={e => setFormData({ ...formData, duration: e.target.value })}
                                />
                            </div>
                        </div>

                        <div className="flex items-center justify-between p-4 bg-orange-50 rounded-xl border border-orange-100">
                            <div>
                                <h4 className="text-sm font-bold text-slate-800">Negative Marking</h4>
                                <p className="text-xs text-slate-500">Enable to deduct -0.25 marks for each incorrect answer.</p>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={formData.negativeMarking}
                                    onChange={e => setFormData({ ...formData, negativeMarking: e.target.checked })}
                                    className="sr-only peer"
                                />
                                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#C2410C]"></div>
                            </label>
                        </div>

                        <label className="flex items-start gap-3 p-4 bg-blue-50 rounded-xl border border-blue-200 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={Boolean(formData.isSampleTest)}
                                onChange={e => setFormData({ ...formData, isSampleTest: e.target.checked })}
                                className="mt-1 h-4 w-4 accent-blue-700"
                            />
                            <span>
                                <span className="block font-semibold text-blue-900">Publish this as the public sample mock test</span>
                                <span className="block text-sm text-blue-800">Prospective students can take it after submitting an enquiry. This becomes the only active sample test.</span>
                            </span>
                        </label>

                        <div className="space-y-4">
                            <div className="flex justify-between items-center">
                                <h4 className="font-bold text-slate-800 uppercase tracking-widest text-xs">Questions ({questions.length})</h4>
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={handleAddQuestion}
                                        className="bg-slate-800 text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-slate-900 transition-colors flex items-center gap-2"
                                    >
                                        + Add Question
                                    </button>
                                </div>
                            </div>

                            <div className="space-y-4">
                                {questions.map((q, qIdx) => (
                                    <div key={qIdx} className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm relative group animate-in slide-in-from-top-2">
                                        <div className="flex items-center justify-between mb-3">
                                            <span className="text-[10px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                                                Question {qIdx + 1}
                                            </span>
                                            <div className="flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => handleInsertQuestion(qIdx)}
                                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors"
                                                    title={`Insert a new question before Question ${qIdx + 1}`}
                                                >
                                                    <Plus size={12} /> Insert before
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveQuestion(qIdx)}
                                                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                                                    title="Remove Question"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                                            {/* Text Content */}
                                            <div className="md:col-span-12 space-y-4">
                                                <div>
                                                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Question {qIdx + 1} Text</label>
                                                    <textarea
                                                        className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#C2410C]/20 text-sm h-20 resize-none font-medium"
                                                        placeholder={`Enter question ${qIdx + 1} content...`}
                                                        value={q.question}
                                                        onChange={e => handleQuestionChange(qIdx, 'question', e.target.value)}
                                                    />
                                                </div>
                                                <div>
                                                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Description (optional)</label>
                                                    <textarea
                                                        className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#C2410C]/20 text-sm h-16 resize-y"
                                                        placeholder="Explanation or extra notes for this question"
                                                        value={q.description || ''}
                                                        onChange={e => handleQuestionChange(qIdx, 'description', e.target.value)}
                                                    />
                                                </div>

                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                                    {q.options.map((opt, oIdx) => (
                                                        <div key={oIdx} className="flex items-center gap-2">
                                                            <div className={`w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-bold ${q.answer === oIdx ? 'bg-[#C2410C] text-white' : 'bg-slate-100 text-slate-400'}`}>
                                                                {String.fromCharCode(65 + oIdx)}
                                                            </div>
                                                            <input
                                                                type="text"
                                                                className="flex-1 px-3 py-1.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#C2410C]/20 text-sm"
                                                                placeholder={`Option ${String.fromCharCode(65 + oIdx)}`}
                                                                value={opt}
                                                                onChange={e => handleQuestionChange(qIdx, 'options', { optIdx: oIdx, val: e.target.value })}
                                                            />
                                                            <input
                                                                type="radio"
                                                                name={`answer-${qIdx}`}
                                                                checked={q.answer === oIdx}
                                                                onChange={() => handleQuestionChange(qIdx, 'answer', oIdx)}
                                                                className="w-4 h-4 accent-[#C2410C] cursor-pointer"
                                                            />
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className="flex justify-center mt-6">
                                <button
                                    type="button"
                                    onClick={handleAddQuestion}
                                    className="bg-[#C2410C]/10 text-[#C2410C] border border-[#C2410C]/20 px-6 py-2.5 rounded-xl text-sm font-bold hover:bg-[#C2410C]/20 transition-colors flex items-center gap-2"
                                >
                                    + Add Next Question
                                </button>
                            </div>
                        </div>
                    </form>
                </div>

                <div className="p-4 md:p-6 border-t border-gray-100 bg-gray-50 flex flex-col md:flex-row gap-3 md:gap-4">
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-full md:flex-1 py-3 rounded-xl border border-gray-200 font-bold text-slate-600 hover:bg-gray-100 transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={(e) => triggerSubmit(e, 'draft')}
                        disabled={loading}
                        className="w-full md:flex-1 py-3 rounded-xl border-2 border-slate-200 font-bold text-slate-700 hover:bg-slate-100 transition-all disabled:opacity-70"
                    >
                        Save Draft
                    </button>
                    <button
                        onClick={(e) => triggerSubmit(e, 'published')}
                        type="button"
                        disabled={loading}
                        className="w-full md:flex-1 py-3 rounded-xl bg-[#0F172A] hover:bg-black text-white font-bold shadow-lg shadow-slate-900/10 transition-all disabled:opacity-70"
                    >
                        {loading ? 'Creating...' : 'Post Question Bank'}
                    </button>
                </div>
            </div >
        </div >
    );
};

// eslint-disable-next-line no-unused-vars
const EditModal = ({ bank, onClose, onSuccess }) => {
    const [formData, setFormData] = useState({
        title: bank.title,
        difficulty: bank.difficulty || 'Easy',
        category: Array.isArray(bank.category) ? bank.category : (bank.category ? [bank.category] : ['Both']),
        duration: bank.duration || 60,
        status: bank.status || 'published',
        negativeMarking: bank.negativeMarking || false
    });

    const [questions, setQuestions] = useState(
        (bank.questions || []).map((q) => ({
            ...q,
            answer: typeof q.answer === 'number' ? q.answer : (q.answer !== undefined && q.answer !== null && q.answer !== '' ? Number(q.answer) : null),
            imagePreview: q.filename ? `${API_URL}/uploads/${q.filename}` : null
        }))
    );
    const [loading, setLoading] = useState(false);
    const [autoSaveStatus, setAutoSaveStatus] = useState('Auto-save ON');

    // Auto-save to server for Edit (has existing ID)
    const autoSaveToServer = React.useCallback(async () => {
        if (!bank._id) return;
        setAutoSaveStatus('Saving...');
        try {
            const data = new FormData();
            data.append('title', formData.title);
            data.append('difficulty', formData.difficulty);
            data.append('category', formData.category);
            data.append('negativeMarking', formData.negativeMarking);
            data.append('duration', formData.duration);
            data.append('status', formData.status);
            const questionsToSave = questions.map(q => ({
                question: q.question, options: q.options, answer: q.answer, filename: q.filename, _id: q._id
            }));
            data.append('updatedQuestions', JSON.stringify(questionsToSave));
            data.append('updatedFilenames', JSON.stringify([]));
            const token = localStorage.getItem('token');
            await axios.put(`${API_URL}/api/admin/question-banks/${bank._id}`, data, {
                headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' }
            });
            setAutoSaveStatus(`Saved at ${new Date().toLocaleTimeString()}`);
        } catch (e) {
            setAutoSaveStatus('Auto-save failed');
        }
    }, [bank._id, formData, questions]);

    useEffect(() => {
        const interval = setInterval(autoSaveToServer, 30000);
        return () => clearInterval(interval);
    }, [autoSaveToServer]);

    useEffect(() => {
        setAutoSaveStatus('Unsaved changes...');
        const t = setTimeout(() => autoSaveToServer(), 3000);
        return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [formData, questions]);

    const handleAddQuestion = () => {
        setQuestions([...questions, { question: '', options: ['', '', '', ''], answer: null }]);
    };

    const handleInsertQuestion = (index) => {
        const updatedQuestions = [...questions];
        updatedQuestions.splice(index, 0, { question: '', options: ['', '', '', ''], answer: null });
        setQuestions(updatedQuestions);
    };

    const handleRemoveQuestion = (index) => {
        if (window.confirm('Are you sure you want to remove this question?')) {
            const updatedQuestions = questions.filter((_, i) => i !== index);
            setQuestions(updatedQuestions);
        }
    };

    const handleQuestionChange = (index, field, value) => {
        const updatedQuestions = [...questions];
        if (field === 'options') {
            const { optIdx, val } = value;
            updatedQuestions[index].options[optIdx] = val;
        } else if (field === 'image') {
            const file = value;
            updatedQuestions[index].image = file;
            updatedQuestions[index].imagePreview = file ? URL.createObjectURL(file) : null;
        } else {
            updatedQuestions[index][field] = value;
        }
        setQuestions(updatedQuestions);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const missingAnswerIdx = questions.findIndex(q => q.answer === null || q.answer === undefined || q.answer === '');
        if (missingAnswerIdx !== -1) {
            return alert(`Please select the correct option for Question ${missingAnswerIdx + 1}`);
        }
        setLoading(true);

        const data = new FormData();
        data.append('title', formData.title);
        data.append('difficulty', formData.difficulty);
        data.append('category', formData.category);
        data.append('negativeMarking', formData.negativeMarking);
        data.append('duration', formData.duration);
        data.append('status', formData.status);

        const questionsToSave = questions.map((q, index) => {
            if (q.image) {
                // We use a prefix to identify which question this image belongs to
                data.append('questionImages', q.image, `q-${index}`);
            }
            return {
                question: q.question,
                options: q.options,
                answer: q.answer,
                filename: q.filename, // Keep existing filename if not changed
                _id: q._id
            };
        });

        data.append('updatedQuestions', JSON.stringify(questionsToSave));
        data.append('updatedFilenames', JSON.stringify([]));

        try {
            const token = localStorage.getItem('token');
            await axios.put(`${API_URL}/api/admin/question-banks/${bank._id}`, data, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'multipart/form-data'
                }
            });
            onSuccess();
        } catch (err) {
            console.error("Update failed", err);
            alert(`Update failed: ${err.response?.data?.message || err.message}`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in duration-200">
                <div className="p-4 md:p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                    <h3 className="text-lg md:text-xl font-serif font-bold text-slate-800">Edit Question Bank</h3>
                    <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-full transition-colors"><X size={20} className="text-gray-500" /></button>
                </div>

                {/* Auto-save status bar */}
                <div className="flex items-center gap-2 px-4 md:px-6 py-2 bg-green-50 border-b border-green-100">
                    <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                    </span>
                    <span className="text-[11px] font-bold text-green-700 uppercase tracking-wider">Auto-save ON</span>
                    <span className="text-[11px] text-green-600 ml-1">• {autoSaveStatus}</span>
                </div>

                <div className="flex-1 overflow-y-auto p-6">
                    <form id="edit-form" onSubmit={handleSubmit} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Title</label>
                                <input
                                    required
                                    type="text"
                                    className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#C2410C]/20 text-sm"
                                    value={formData.title}
                                    onChange={e => setFormData({ ...formData, title: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Difficulty</label>
                                <select
                                    className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#C2410C]/20 text-sm bg-white"
                                    value={formData.difficulty}
                                    onChange={e => setFormData({ ...formData, difficulty: e.target.value })}
                                >
                                    <option>Easy</option>
                                    <option>Medium</option>
                                    <option>Hard</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Category</label>
                                <div className="flex flex-wrap gap-x-4 gap-y-2 mt-1">
                                    {['Both', 'MRB', 'AIAPGET', 'Crash Course'].map(cat => (
                                        <label key={cat} className="flex items-center gap-1.5 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                name="edit-category"
                                                value={cat}
                                                checked={Array.isArray(formData.category) ? formData.category.includes(cat) : formData.category === cat}
                                                onChange={e => {
                                                    const checked = e.target.checked;
                                                    let newCats = Array.isArray(formData.category) ? [...formData.category] : [formData.category];
                                                    if (checked) {
                                                        if (cat === 'Both') newCats = ['Both'];
                                                        else {
                                                            newCats = newCats.filter(c => c !== 'Both');
                                                            if (!newCats.includes(cat)) newCats.push(cat);
                                                        }
                                                    } else {
                                                        newCats = newCats.filter(c => c !== cat);
                                                        if (newCats.length === 0) newCats = ['Both'];
                                                    }
                                                    setFormData({ ...formData, category: newCats });
                                                }}
                                                className="w-4 h-4 accent-[#C2410C] rounded"
                                            />
                                            <span className="text-sm font-medium text-slate-700">{cat}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Duration (Min)</label>
                                <input
                                    required
                                    type="number"
                                    className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#C2410C]/20 text-sm"
                                    value={formData.duration}
                                    onChange={e => setFormData({ ...formData, duration: e.target.value })}
                                />
                            </div>
                        </div>

                        <div className="flex items-center justify-between p-4 bg-orange-50 rounded-xl border border-orange-100">
                            <div>
                                <h4 className="text-sm font-bold text-slate-800">Negative Marking</h4>
                                <p className="text-xs text-slate-500">Enable to deduct -0.25 marks for each incorrect answer.</p>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={formData.negativeMarking}
                                    onChange={e => setFormData({ ...formData, negativeMarking: e.target.checked })}
                                    className="sr-only peer"
                                />
                                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#C2410C]"></div>
                            </label>
                        </div>

                        <div className="space-y-4">
                            <div className="flex justify-between items-center">
                                <h4 className="font-bold text-slate-800 uppercase tracking-widest text-xs">Questions ({questions.length})</h4>
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={handleAddQuestion}
                                        className="bg-slate-800 text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-slate-900 transition-colors flex items-center gap-2"
                                    >
                                        + Add Manual Question
                                    </button>
                                </div>
                            </div>

                            <div className="space-y-4">
                                {questions.map((q, qIdx) => (
                                    <div key={qIdx} className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm relative group animate-in slide-in-from-top-2">
                                        <div className="flex items-center justify-between mb-3">
                                            <span className="text-[10px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                                                Question {qIdx + 1}
                                            </span>
                                            <div className="flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => handleInsertQuestion(qIdx)}
                                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors"
                                                    title={`Insert a new question before Question ${qIdx + 1}`}
                                                >
                                                    <Plus size={12} /> Insert before
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveQuestion(qIdx)}
                                                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                                                    title="Remove Question"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                                            {/* Text Content */}
                                            <div className="md:col-span-12 space-y-4">
                                                <div>
                                                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Question {qIdx + 1} Text</label>
                                                    <textarea
                                                        className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#C2410C]/20 text-sm h-20 resize-none font-medium"
                                                        placeholder={`Enter question ${qIdx + 1} text...`}
                                                        value={q.question}
                                                        onChange={e => handleQuestionChange(qIdx, 'question', e.target.value)}
                                                    />
                                                </div>

                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                                    {q.options.map((opt, oIdx) => (
                                                        <div key={oIdx} className="flex items-center gap-2">
                                                            <div className={`w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-bold ${q.answer === oIdx ? 'bg-[#C2410C] text-white' : 'bg-slate-100 text-slate-400'}`}>
                                                                {String.fromCharCode(65 + oIdx)}
                                                            </div>
                                                            <input
                                                                type="text"
                                                                className="flex-1 px-3 py-1.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#C2410C]/20 text-sm"
                                                                placeholder={`Option ${String.fromCharCode(65 + oIdx)}`}
                                                                value={opt}
                                                                onChange={e => handleQuestionChange(qIdx, 'options', { optIdx: oIdx, val: e.target.value })}
                                                            />
                                                            <input
                                                                type="radio"
                                                                name={`edit-answer-${qIdx}`}
                                                                checked={q.answer === oIdx}
                                                                onChange={() => handleQuestionChange(qIdx, 'answer', oIdx)}
                                                                className="w-4 h-4 accent-[#C2410C] cursor-pointer"
                                                            />
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className="flex justify-center mt-6">
                                <button
                                    type="button"
                                    onClick={handleAddQuestion}
                                    className="bg-[#C2410C]/10 text-[#C2410C] border border-[#C2410C]/20 px-6 py-2.5 rounded-xl text-sm font-bold hover:bg-[#C2410C]/20 transition-colors flex items-center gap-2"
                                >
                                    + Add Next Question
                                </button>
                            </div>
                        </div>
                    </form>
                </div>

                <div className="p-4 md:p-6 border-t border-gray-100 bg-gray-50 flex flex-col md:flex-row gap-3 md:gap-4">
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-full md:flex-1 py-3 rounded-xl border border-gray-200 font-bold text-slate-600 hover:bg-gray-100 transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        form="edit-form"
                        type="submit"
                        disabled={loading}
                        className="w-full md:flex-1 py-3 rounded-xl bg-[#C2410C] hover:bg-[#9a3412] text-white font-bold shadow-lg shadow-orange-900/20 transition-all disabled:opacity-70"
                    >
                        {loading ? 'Saving Changes...' : 'Save Changes'}
                    </button>
                </div>
            </div >
        </div >
    );
};

const StudentDetailsModal = ({ student, onClose, onEdit }) => {
    if (!student) return null;
    return (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl p-6 relative animate-in zoom-in duration-200">
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 p-2 rounded-full hover:bg-slate-100 transition-colors"
                >
                    <X size={20} className="text-slate-500" />
                </button>

                <div className="text-center mb-6">
                    <div className="w-16 h-16 md:w-20 md:h-20 bg-slate-100 rounded-full mx-auto mb-4 flex items-center justify-center text-3xl md:text-4xl">
                        🎓
                    </div>
                    <h2 className="text-xl md:text-2xl font-serif font-bold text-slate-800 break-words">{student.fullName}</h2>
                    <p className="text-sm text-slate-500 font-medium">{student.role || 'Student'}</p>
                </div>

                <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-slate-50 p-3 rounded-lg gap-1 sm:gap-4">
                        <span className="text-[10px] md:text-sm font-bold text-slate-500 uppercase flex-shrink-0">Email</span>
                        <span className="text-sm font-medium text-slate-900 break-all">{student.email}</span>
                    </div>
                    {student.gender && (
                        <div className="flex justify-between items-center bg-slate-50 p-3 rounded-lg">
                            <span className="text-sm font-bold text-slate-500">Gender</span>
                            <span className="text-sm font-medium text-slate-900">{student.gender}</span>
                        </div>
                    )}
                    {student.dob && (
                        <div className="flex justify-between items-center bg-slate-50 p-3 rounded-lg">
                            <span className="text-sm font-bold text-slate-500">Date of Birth</span>
                            <span className="text-sm font-medium text-slate-900">{student.dob}</span>
                        </div>
                    )}
                    {student.age && (
                        <div className="flex justify-between items-center bg-slate-50 p-3 rounded-lg">
                            <span className="text-sm font-bold text-slate-500">Age</span>
                            <span className="text-sm font-medium text-slate-900">{student.age}</span>
                        </div>
                    )}
                    <div className="h-px bg-slate-100 my-2"></div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Academic Information</p>
                    {student.ugYear && (
                        <div className="flex justify-between items-center bg-slate-50 p-3 rounded-lg border-l-4 border-blue-500">
                            <span className="text-sm font-bold text-slate-500">UG Academic Year</span>
                            <span className="text-sm font-medium text-slate-900">{student.ugYear}</span>
                        </div>
                    )}
                    {student.pgCollege && (
                        <div className="flex flex-col gap-1 bg-slate-50 p-3 rounded-lg border-l-4 border-blue-500">
                            <span className="text-sm font-bold text-slate-500">PG College Name</span>
                            <span className="text-sm font-medium text-slate-900">{student.pgCollege}</span>
                        </div>
                    )}
                    {student.pgYear && (
                        <div className="flex justify-between items-center bg-slate-50 p-3 rounded-lg border-l-4 border-blue-500">
                            <span className="text-sm font-bold text-slate-500">PG Academic Year</span>
                            <span className="text-sm font-medium text-slate-900">{student.pgYear}</span>
                        </div>
                    )}
                    {student.category && (
                        <div className="flex justify-between items-center bg-slate-50 p-3 rounded-lg border-l-4 border-blue-500">
                            <span className="text-sm font-bold text-slate-500">Registered Category</span>
                            <span className="text-sm font-medium text-slate-900 font-bold text-blue-900">{student.category}</span>
                        </div>
                    )}
                    {student.regNo && (
                        <div className="flex justify-between items-center bg-slate-50 p-3 rounded-lg border-l-4 border-blue-500">
                            <span className="text-sm font-bold text-slate-500">Register Number</span>
                            <span className="text-sm font-medium text-slate-900">{student.regNo}</span>
                        </div>
                    )}
                    <div className="h-px bg-slate-100 my-2"></div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Performance Overview</p>
                    <div className="flex justify-between items-center bg-slate-50 p-3 rounded-lg">
                        <span className="text-sm font-bold text-slate-500">Tests Taken</span>
                        <span className="text-sm font-medium text-slate-900">{student.testsCompleted || 0}</span>
                    </div>
                    <div className="flex justify-between items-center bg-slate-50 p-3 rounded-lg">
                        <span className="text-sm font-bold text-slate-500">Average Score</span>
                        <span className="text-sm font-medium text-blue-600 font-bold">{student.averageScore || 0}%</span>
                    </div>
                    <div className="flex justify-between items-center bg-slate-50 p-3 rounded-lg">
                        <span className="text-[10px] md:text-sm font-bold text-slate-500 uppercase tracking-widest">Joined On</span>
                        <span className="text-sm font-medium text-slate-900">
                            {student.createdAt ? new Date(student.createdAt).toLocaleDateString() : 'N/A'}
                        </span>
                    </div>

                    <div className="pt-2">
                        <button
                            onClick={() => {
                                onClose();
                                if (onEdit) onEdit(student);
                            }}
                            className="w-full py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition-colors shadow-sm"
                        >
                            <Edit size={14} /> Edit Course / Student Details
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

const EditStudentModal = ({ student, categories = [], onClose, onSuccess }) => {
    const getCatName = (cat) => typeof cat === 'string' ? cat : (cat?.name || '');
    const getCatBatches = (catName) => {
        const found = categories.find(c => getCatName(c) === catName);
        return (found && typeof found === 'object' && Array.isArray(found.batches)) ? found.batches : [];
    };

    const defaultCats = ['Both', 'MRB', 'AIAPGET', 'Crash Course'];
    const availableCategories = Array.from(new Set([
        ...categories.map(getCatName),
        ...defaultCats,
        student.category
    ].filter(Boolean)));

    const [formData, setFormData] = useState({
        fullName: student.fullName || '',
        category: student.category || 'MRB',
        batches: student.batches?.length ? student.batches : (student.batch && student.batch !== 'All' ? [student.batch] : []),
        regNo: student.regNo || '',
        status: student.status || 'approved'
    });
    const [loading, setLoading] = useState(false);

    const availableBatches = getCatBatches(formData.category);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const studentId = student._id || student.id;
            await axios.put(`${API_URL}/api/admin/users/${studentId}`, formData, {
                headers: { Authorization: `Bearer ${token}` }
            });
            alert('Student course/details updated successfully!');
            onSuccess();
        } catch (err) {
            console.error(err);
            alert('Update failed: ' + (err.response?.data?.message || err.message));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/60 z-[70] flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl p-6 relative animate-in zoom-in duration-200">
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 p-2 rounded-full hover:bg-slate-100 transition-colors text-slate-400 hover:text-slate-600"
                >
                    <X size={20} />
                </button>

                <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100">
                    <div className="w-12 h-12 bg-teal-50 text-teal-700 rounded-xl flex items-center justify-center text-xl font-bold">
                        <Edit size={22} />
                    </div>
                    <div>
                        <h3 className="text-lg font-serif font-bold text-slate-800">Edit Student / Batch</h3>
                        <p className="text-xs text-slate-400 break-all">{student.email}</p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                            Full Name
                        </label>
                        <input
                            type="text"
                            required
                            value={formData.fullName}
                            onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500/20 text-sm font-medium"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                            Category
                        </label>
                        <select
                            value={formData.category}
                            onChange={(e) => {
                                const newCat = e.target.value;
                                setFormData({ ...formData, category: newCat, batches: [] });
                            }}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500/20 text-sm font-semibold bg-white text-slate-800"
                        >
                            {availableCategories.map((cat) => (
                                <option key={cat} value={cat}>
                                    {cat === 'Both' ? 'Both (All Access)' : cat}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                            Target Batches inside {formData.category}
                        </label>
                        <div className="rounded-xl border border-slate-200 p-3 space-y-2">
                            <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                                <input
                                    type="checkbox"
                                    checked={formData.batches.length === 0}
                                    onChange={() => setFormData({ ...formData, batches: [] })}
                                />
                                All Batches
                            </label>
                            {Array.from(new Set([...availableBatches, ...formData.batches])).map((batchName) => (
                                <label key={batchName} className="flex items-center gap-2 text-sm font-medium text-slate-700">
                                    <input
                                        type="checkbox"
                                        checked={formData.batches.includes(batchName)}
                                        onChange={() => {
                                            const selected = formData.batches.includes(batchName)
                                                ? formData.batches.filter(value => value !== batchName)
                                                : [...formData.batches, batchName];
                                            setFormData({ ...formData, batches: selected });
                                        }}
                                    />
                                    {batchName}
                                </label>
                            ))}
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1">
                            Select one or more batches. All Batches applies when no specific batch is selected.
                        </p>
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                            Register Number
                        </label>
                        <input
                            type="text"
                            value={formData.regNo}
                            onChange={(e) => setFormData({ ...formData, regNo: e.target.value })}
                            placeholder="e.g. REG-2024-001"
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500/20 text-sm"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                            Account Status
                        </label>
                        <select
                            value={formData.status}
                            onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500/20 text-sm font-medium bg-white text-slate-800"
                        >
                            <option value="approved">Approved</option>
                            <option value="pending">Pending</option>
                            <option value="rejected">Rejected</option>
                        </select>
                    </div>

                    <div className="pt-4 flex gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 py-2.5 rounded-xl border border-slate-200 font-bold text-slate-600 hover:bg-slate-50 text-sm transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="flex-1 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm shadow-lg shadow-teal-700/20 transition-all disabled:opacity-70 flex items-center justify-center gap-2"
                        >
                            {loading ? 'Saving...' : 'Save Changes'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};


const AttemptAnalysisModal = ({ attempt, questions, onClose }) => {
    if (!attempt || !questions) return null;

    const correctCount = questions.reduce((acc, q, idx) => {
        const studentAns = attempt.answers[idx];
        const correctAns = attempt.correctAnswers ? attempt.correctAnswers[idx] : q.answer;
        return acc + (studentAns === correctAns ? 1 : 0);
    }, 0);
    const answeredCount = questions.reduce((acc, q, idx) => {
        const studentAns = attempt.answers[idx];
        return acc + (studentAns !== null && studentAns !== undefined && studentAns !== '' ? 1 : 0);
    }, 0);
    const wrongCount = answeredCount - correctCount;

    return (
        <div className="fixed inset-0 bg-black/60 z-[110] flex items-center justify-center p-4 backdrop-blur-md">
            <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in duration-300">
                <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-gradient-to-r from-slate-50 to-white">
                    <div>
                        <h3 className="text-xl md:text-2xl font-serif font-bold text-slate-800">Performance Analysis</h3>
                        <p className="text-[10px] md:text-sm text-slate-500 font-medium whitespace-normal">Detailed breakdown for {attempt.fullName}</p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors group">
                        <X size={24} className="text-slate-400 group-hover:text-slate-600" />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-8">
                    {/* Summary Stats */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        <div className="bg-teal-50 p-3 md:p-4 rounded-2xl border border-teal-100 shadow-sm flex flex-col justify-center">
                            <p className="text-[10px] font-bold text-teal-600 uppercase tracking-widest mb-1">Score</p>
                            <h4 className="text-xl md:text-2xl font-bold text-teal-900">{attempt.score}%</h4>
                        </div>
                        <div className="bg-green-50 p-3 md:p-4 rounded-2xl border border-green-100 shadow-sm flex flex-col justify-center">
                            <p className="text-[10px] font-bold text-green-600 uppercase tracking-widest mb-1">Correct</p>
                            <h4 className="text-xl md:text-2xl font-bold text-green-900">{correctCount}</h4>
                        </div>
                        <div className="bg-red-50 p-3 md:p-4 rounded-2xl border border-red-100 shadow-sm flex flex-col justify-center">
                            <p className="text-[10px] font-bold text-red-600 uppercase tracking-widest mb-1">Wrong</p>
                            <h4 className="text-xl md:text-2xl font-bold text-red-900">{wrongCount}</h4>
                        </div>
                        <div className="bg-slate-50 p-3 md:p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-center">
                            <p className="text-[10px] font-bold text-slate-600 uppercase tracking-widest mb-1">Skip</p>
                            <h4 className="text-xl md:text-2xl font-bold text-slate-900">{questions.length - answeredCount}</h4>
                        </div>
                    </div>

                    {/* Question List */}
                    <div className="space-y-6">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-slate-100 pb-2 gap-2">
                            <h4 className="text-sm font-bold text-slate-800 uppercase tracking-widest">Question Breakdown</h4>
                            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] font-bold uppercase tracking-tighter">
                                <span className="flex items-center gap-1 text-green-600"><div className="w-2 h-2 rounded-full bg-green-500"></div> Correct</span>
                                <span className="flex items-center gap-1 text-red-600"><div className="w-2 h-2 rounded-full bg-red-500"></div> Incorrect</span>
                                <span className="flex items-center gap-1 text-slate-400"><div className="w-2 h-2 rounded-full bg-slate-300"></div> Skip</span>
                            </div>
                        </div>
                        
                        {questions.map((q, idx) => {
                            const studentAnswer = attempt.answers[idx];
                            const correctAnswer = attempt.correctAnswers ? attempt.correctAnswers[idx] : q.answer;
                            const isCorrect = studentAnswer === correctAnswer;
                            const isUnanswered = studentAnswer === null || studentAnswer === undefined || studentAnswer === '';

                            return (
                                <div key={idx} className={`p-4 md:p-6 rounded-2xl border-2 transition-all ${isCorrect ? 'border-green-100 bg-green-50/20' : isUnanswered ? 'border-slate-100 bg-white' : 'border-red-100 bg-red-50/20'}`}>
                                    <div className="flex flex-col-reverse sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2 mb-2">
                                                <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-bold ${isCorrect ? 'bg-green-500 text-white' : isUnanswered ? 'bg-slate-200 text-slate-600' : 'bg-red-500 text-white'}`}>
                                                    {idx + 1}
                                                </span>
                                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Question Analysis</p>
                                            </div>
                                            <p className="font-bold text-slate-900 text-base md:text-xl leading-relaxed whitespace-pre-line">{q.question}</p>
                                        </div>
                                        {isCorrect ? (
                                            <div className="bg-green-100 text-green-700 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase flex items-center gap-1.5 shadow-sm shrink-0 border border-green-200 w-fit">
                                                <Check size={14} strokeWidth={3} /> Correct
                                            </div>
                                        ) : isUnanswered ? (
                                            <div className="bg-slate-100 text-slate-500 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase shrink-0 border border-slate-200 shadow-sm w-fit">
                                                Not Attempted
                                            </div>
                                        ) : (
                                            <div className="bg-red-100 text-red-700 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase flex items-center gap-1.5 shadow-sm shrink-0 border border-red-200 w-fit">
                                                <X size={14} strokeWidth={3} /> Incorrect
                                            </div>
                                        )}
                                    </div>

                                    <div className="grid grid-cols-1 gap-4">
                                        {q.options.map((opt, oIdx) => {
                                            const isSelected = studentAnswer === oIdx;
                                            const isRight = correctAnswer === oIdx;
                                            
                                            let borderClass = 'border-slate-100 hover:border-slate-200';
                                            let bgClass = 'bg-slate-50/50';
                                            let textClass = 'text-slate-600';
                                            let Icon = null;

                                            if (isSelected && isRight) {
                                                borderClass = 'border-green-500 shadow-md shadow-green-500/10';
                                                bgClass = 'bg-green-500 text-white';
                                                textClass = 'font-bold';
                                                Icon = <Check size={18} />;
                                            } else if (isSelected && !isRight) {
                                                borderClass = 'border-red-500 shadow-md shadow-red-500/10';
                                                bgClass = 'bg-red-500 text-white';
                                                textClass = 'font-bold';
                                                Icon = <X size={18} />;
                                            } else if (isRight) {
                                                borderClass = 'border-green-500 border-dashed';
                                                bgClass = 'bg-white';
                                                textClass = 'text-green-600 font-bold';
                                            }

                                            return (
                                                <div key={oIdx} className={`p-4 rounded-xl border-2 transition-all duration-200 ${borderClass} ${bgClass} ${textClass} text-sm flex items-center justify-between`}>
                                                    <div className="flex items-center gap-3">
                                                        <span className={`w-5 h-5 rounded flex items-center justify-center text-[10px] font-black ${isSelected ? 'bg-white/20' : 'bg-slate-200 text-slate-500'}`}>
                                                            {String.fromCharCode(65 + oIdx)}
                                                        </span>
                                                        <div className="flex-1">
                                                            <span className="whitespace-pre-line block">{opt}</span>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        {Icon}
                                                        {!isSelected && isRight && <span className="text-[10px] font-black uppercase bg-green-100 text-green-600 px-2 py-0.5 rounded">Correct Answer</span>}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                <div className="p-4 md:p-8 border-t border-slate-100 bg-slate-50/50 flex justify-center">
                    <button 
                        onClick={onClose}
                        className="w-full md:w-auto px-8 md:px-12 py-3 md:py-4 bg-[#0F172A] hover:bg-black text-white font-bold rounded-xl md:rounded-2xl shadow-xl shadow-slate-900/10 transition-all hover:-translate-y-1 active:translate-y-0"
                    >
                        Return to Stats
                    </button>
                </div>
            </div>
        </div>
    );
};


const QuestionBankStatsModal = ({ bank, data, loading, onClose, setAnalyzingAttempt }) => {
    // Group attempts by user to show unique students in the attempts list
    const uniqueAttempts = Object.values((data.attempts || []).reduce((acc, current) => {
        const uid = current.userId || current.fullName;
        if (!acc[uid] || new Date(current.date) > new Date(acc[uid].date)) {
            acc[uid] = current;
        }
        return acc;
    }, {}));

    return (
        <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[80vh] shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in duration-200">
                <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-slate-50">
                    <div>
                        <h3 className="text-lg md:text-xl font-serif font-bold text-slate-800">{bank.title} - Attempts</h3>
                        <p className="text-[10px] md:text-xs text-slate-500">Track student engagement and performance</p>
                    </div>
                    <button onClick={onClose} className="p-1 hover:bg-gray-200 rounded-full transition-colors"><X size={20} className="text-slate-500" /></button>
                </div>

                <div className="flex-1 overflow-y-auto p-4">
                    {loading ? (
                        <div className="flex justify-center items-center py-20">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1 mb-2">Student Attempts ({uniqueAttempts.length})</h4>
                            {uniqueAttempts.length > 0 ? uniqueAttempts.map((a, i) => {
                                const totalQuestions = data.questions?.length || a.answers?.length || 0;
                                const correctAnswers = a.correctAnswers?.length
                                    ? a.correctAnswers
                                    : (data.questions || []).map(question => question.answer);
                                const answeredCount = (a.answers || []).filter(answer => (
                                    answer !== null && answer !== undefined && answer !== ''
                                )).length;
                                const correctCount = (a.answers || []).reduce((count, answer, index) => (
                                    answer !== null && answer !== undefined && answer !== ''
                                        && Number(answer) === Number(correctAnswers[index])
                                        ? count + 1
                                        : count
                                ), 0);
                                const wrongCount = answeredCount - correctCount;
                                const negativeMarking = a.negativeMarking !== undefined
                                    ? a.negativeMarking
                                    : data.negativeMarking;
                                const penaltyMarks = negativeMarking ? wrongCount * 0.25 : 0;
                                const netMarks = correctCount - penaltyMarks;
                                const displayedScore = totalQuestions > 0
                                    ? Number(((netMarks / totalQuestions) * 100).toPrecision(12))
                                    : a.score;
                                return (
                                <div key={i} className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-4 rounded-xl border border-slate-100 bg-white hover:border-orange-100 transition-colors gap-4">
                                    <div className="flex items-center gap-3 md:gap-4">
                                        <div className="w-10 h-10 rounded-full bg-orange-50 flex items-center justify-center text-orange-600 font-bold shrink-0">
                                            {(a.fullName || 'S')[0]}
                                        </div>
                                        <div>
                                            <p className="font-bold text-slate-900 text-sm md:text-base">{a.fullName}</p>
                                            <p className="text-[10px] md:text-xs text-slate-400 break-all">{a.email || a.mobile || 'No contact'}</p>
                                        </div>
                                    </div>
                                    <div className="text-left sm:text-right w-full sm:w-auto border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-50">
                                        <div className="flex items-center gap-2 justify-start sm:justify-end mb-1">
                                            <span className="text-[10px] md:text-xs font-bold text-slate-400 uppercase">Latest Score:</span>
                                            <span className={`px-2 py-0.5 rounded text-[10px] font-black ${displayedScore >= 50 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                                {formatReportScore(displayedScore)}% ({formatReportScore(netMarks)}/{totalQuestions})
                                            </span>
                                        </div>
                                        <p className="text-[10px] font-medium text-red-600 mb-2">
                                            {correctCount} correct, {wrongCount} wrong{negativeMarking ? `, −${formatReportScore(penaltyMarks)} marks penalty` : ''}
                                        </p>
                                        <p className="text-[10px] font-medium text-slate-500 mb-2">{new Date(a.date).toLocaleString()}</p>
                                        <button 
                                            onClick={() => setAnalyzingAttempt(a)}
                                            className="w-full sm:w-auto text-[10px] font-bold text-indigo-600 hover:text-indigo-800 border border-indigo-200 px-3 py-1.5 rounded transition-colors"
                                        >
                                            View Analysis
                                        </button>
                                    </div>
                                </div>
                                );
                            }) : (
                                <div className="text-center py-10 text-slate-400 italic">No attempts made yet.</div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AdminDashboard;

