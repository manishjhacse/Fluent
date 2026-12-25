'use client';

import { scheduleLoad } from '@/services/scheduleLoad';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext.js';
import Navbar from '../../components/Navbar.js';
import Footer from '../../components/Footer.js';
import api from '../../services/api.js';
import toast from '../../components/Toaster.js';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar } from 'recharts';
import {
  ShieldAlert, Users, CreditCard, Play, Settings, Loader2, Save, Sparkles,
  Plus, Trash2, Database, ToggleLeft, ToggleRight, Ticket, MessageSquare
} from 'lucide-react';

export default function AdminDashboard() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [interviewLogs, setInterviewLogs] = useState([]);
  const [prompts, setPrompts] = useState({
    resumeParserPrompt: '',
    questionGeneratorPrompt: '',
    answerEvaluatorPrompt: '',
    reportGeneratorPrompt: '',
  });

  const [payments, setPayments] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [systemLogs, setSystemLogs] = useState([]);
  const [questionTemplates, setQuestionTemplates] = useState([]);
  const [newTemplate, setNewTemplate] = useState({ role: '', type: 'conceptual', difficulty: 'mid', text: '', expectedTopics: '', codeSnippet: '' });
  const [featureFlags, setFeatureFlags] = useState({
    enableAIInterviews: true,
    enablePublicRegistration: true,
    enablePremiumPlans: true,
    enableMaintenanceMode: false,
  });

  const [loading, setLoading] = useState(true);
  const [savingPrompts, setSavingPrompts] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [userPage, setUserPage] = useState(1);

  const fetchAdminData = React.useCallback(async () => {
    try {
      const [
        statsRes, usersRes, logsRes, promptsRes,
        paymentsRes, feedbacksRes, sysLogsRes,
        templatesRes, flagsRes
      ] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/users'),
        api.get('/admin/interview-logs'),
        api.get('/admin/prompts'),
        api.get('/admin/payments'),
        api.get('/admin/feedback'),
        api.get('/admin/logs'),
        api.get('/admin/question-templates'),
        api.get('/admin/feature-flags'),
      ]);

      setStats(statsRes.data?.data);
      setUsers(usersRes.data?.data?.users || []);
      setInterviewLogs(logsRes.data?.data?.logs || []);
      if (promptsRes.data?.data?.promptTemplates) {
        setPrompts(promptsRes.data.data.promptTemplates);
      }
      setPayments(paymentsRes.data?.data?.payments || []);
      setFeedbacks(feedbacksRes.data?.data?.feedbacks || []);
      setSystemLogs(sysLogsRes.data?.data?.logs || []);
      setQuestionTemplates(templatesRes.data?.data?.questionTemplates || []);
      if (flagsRes.data?.data?.featureFlags) {
        setFeatureFlags(flagsRes.data.data.featureFlags);
      }
    } catch {
      toast.error('Failed to load admin controls.');
      router.push('/dashboard');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (!authLoading) {
      if (!isAuthenticated) {
        router.push('/login');
      } else if (user?.role !== 'admin') {
        toast.error('Unauthorized access. Admin role required.');
        router.push('/dashboard');
      } else {
        return scheduleLoad(fetchAdminData);
      }
    }
  }, [isAuthenticated, authLoading, user, router, fetchAdminData]);

  const handleUpdateRole = async (userId, currentRole) => {
    const nextRole = currentRole === 'admin' ? 'student' : 'admin';
    try {
      setActionLoading(true);
      const res = await api.patch('/admin/users/role', { userId, role: nextRole });
      if (res.data?.status === 'success') {
        toast.success(`Role updated successfully to ${nextRole}!`);
        setUsers(prev => prev.map(u => u._id === userId ? { ...u, role: nextRole } : u));
      }
    } catch {
      toast.error('Failed to update role.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleStatus = async (userId, currentStatus) => {
    try {
      setActionLoading(true);
      const res = await api.patch('/admin/users/status', { userId });
      if (res.data?.status === 'success') {
        const nextStatus = !currentStatus;
        toast.success(`User status updated! User is now ${nextStatus ? 'active' : 'banned'}.`);
        setUsers(prev => prev.map(u => u._id === userId ? { ...u, isActive: nextStatus } : u));
      }
    } catch (error) {
      console.error(error);
      toast.error(error.response?.data?.message || 'Failed to update status.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleGrantCredits = async (userId) => {
    const amtStr = window.prompt('Enter number of credits to grant this user:');
    if (!amtStr) return;
    const credits = Number(amtStr);
    if (!Number.isSafeInteger(credits) || credits <= 0 || credits > 10000) {
      return toast.error('Please enter a valid positive integer.');
    }

    try {
      setActionLoading(true);
      const res = await api.patch('/admin/users/credits', { userId, credits });
      if (res.data?.status === 'success') {
        toast.success(`Successfully granted ${credits} credits!`);
        setUsers(prev => prev.map(u => u._id === userId ? { ...u, credits: res.data.data.subscription.creditsRemaining } : u));
      }
    } catch (error) {
      console.error(error);
      toast.error(error.response?.data?.message || 'Failed to grant credits.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSavePrompts = async (e) => {
    e.preventDefault();
    setSavingPrompts(true);
    try {
      const res = await api.put('/admin/prompts', prompts);
      if (res.data?.status === 'success') {
        toast.success('AI Prompt Templates saved successfully!');
      }
    } catch {
      toast.error('Failed to save prompt templates.');
    } finally {
      setSavingPrompts(false);
    }
  };

  const handleCreateTemplate = async (e) => {
    e.preventDefault();
    if (!newTemplate.text.trim()) return;
    try {
      setActionLoading(true);
      const res = await api.post('/admin/question-templates', {
        ...newTemplate,
        expectedTopics: newTemplate.expectedTopics.split(',').map(t => t.trim()).filter(Boolean)
      });
      if (res.data?.status === 'success') {
        toast.success('Question template added to config!');
        setQuestionTemplates(res.data.data.questionTemplates);
        setNewTemplate({ role: '', type: 'conceptual', difficulty: 'mid', text: '', expectedTopics: '', codeSnippet: '' });
      }
    } catch {
      toast.error('Failed to add question template.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteTemplate = async (id) => {
    if (!window.confirm('Delete this question template?')) return;
    try {
      setActionLoading(true);
      const res = await api.delete(`/admin/question-templates/${id}`);
      if (res.data?.status === 'success') {
        toast.success('Question template deleted.');
        setQuestionTemplates(res.data.data.questionTemplates);
      }
    } catch {
      toast.error('Failed to delete template.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleFlag = async (key, currentValue) => {
    try {
      const nextFlags = { ...featureFlags, [key]: !currentValue };
      const res = await api.patch('/admin/feature-flags', nextFlags);
      if (res.data?.status === 'success') {
        toast.success(`Feature flag "${key}" updated!`);
        setFeatureFlags(res.data.data.featureFlags);
      }
    } catch {
      toast.error('Failed to update feature flags.');
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex flex-col min-h-screen bg-linen text-navy">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center gap-3 pt-16">
          <Loader2 className="h-9 w-9 text-cobalt animate-spin" />
          <p className="text-xs font-bold uppercase tracking-wider text-steel">Authorizing administrator console...</p>
        </div>
      </div>
    );
  }

  const overviewStats = stats?.stats || {};
  const planStats = stats?.planStats || {};
  const revenueTimeline = stats?.revenueTimeline || [];

  const planData = [
    { name: 'Completed orders', count: planStats.purchases || 0 },
    { name: 'Credits sold', count: planStats.credits || 0 },
  ];

  const adminTabsList = [
    { id: 'overview', label: 'Overview' },
    { id: 'users', label: 'Users' },
    { id: 'prompts', label: 'AI Prompts' },
    { id: 'templates', label: 'Templates' },
    { id: 'payments', label: 'Payments' },
    { id: 'logs', label: 'Logs' },
    { id: 'feedback', label: 'Feedback' },
    { id: 'flags', label: 'Flags' },
  ];

  const adminInputClass =
    'w-full px-4 py-2.5 rounded-2xl border border-bone-dark bg-white text-xs text-navy placeholder:text-steel-light focus:outline-none focus:border-cobalt font-semibold';

  return (
    <div className="flex flex-col min-h-screen bg-linen text-navy">
      <Navbar />

      <main className="admin flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-12 space-y-8">

        {/* Banner header */}
        <section className="rounded-3xl p-6 border border-cobalt-pale bg-white flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 text-left shadow-sm">
          <div className="space-y-1">
            <h1 className="text-xl md:text-2xl font-display font-normal text-navy flex items-center gap-2">
              <ShieldAlert className="h-6 w-6 text-cobalt" />
              Administration
            </h1>
            <p className="text-xs text-steel font-medium leading-relaxed">
              Manage accounts, interview settings, and payments.
            </p>
          </div>
          <div className="admin-tabs">
            {adminTabsList.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-cobalt-light text-cobalt border border-cobalt-pale'
                    : 'text-steel hover:text-navy hover:bg-surface-3 border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </section>

        {/* Tab 1: Overview */}
        {activeTab === 'overview' && (
          <div className="space-y-8 text-left">
            <div className="grid grid-cols-1 min-[410px]:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
              <div className="rounded-3xl p-5 border border-bone bg-white space-y-2 shadow-sm">
                <div className="flex items-center justify-between text-steel">
                  <span className="text-[11px] font-bold uppercase tracking-widest">Total Students</span>
                  <Users className="h-5 w-5 text-cobalt" />
                </div>
                <p className="text-2xl md:text-3xl font-display font-normal text-navy">{overviewStats.totalUsers}</p>
              </div>

              <div className="rounded-3xl p-5 border border-bone bg-white space-y-2 shadow-sm">
                <div className="flex items-center justify-between text-steel">
                  <span className="text-[11px] font-bold uppercase tracking-widest">Total Revenue</span>
                  <CreditCard className="h-5 w-5 text-success" />
                </div>
                <p className="text-2xl md:text-3xl font-display font-normal text-navy">₹{overviewStats.totalRevenue}</p>
              </div>

              <div className="rounded-3xl p-5 border border-bone bg-white space-y-2 shadow-sm">
                <div className="flex items-center justify-between text-steel">
                  <span className="text-[11px] font-bold uppercase tracking-widest">Paying customers</span>
                  <Sparkles className="h-5 w-5 text-cobalt" />
                </div>
                <p className="text-2xl md:text-3xl font-display font-normal text-navy">{overviewStats.totalSubscribers}</p>
              </div>

              <div className="rounded-3xl p-5 border border-bone bg-white space-y-2 shadow-sm">
                <div className="flex items-center justify-between text-steel">
                  <span className="text-[11px] font-bold uppercase tracking-widest">Mocks Run</span>
                  <Play className="h-5 w-5 text-warning" />
                </div>
                <p className="text-2xl md:text-3xl font-display font-normal text-navy">{overviewStats.totalInterviews}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-3xl p-5 border border-bone bg-white space-y-4 shadow-sm">
                <h3 className="text-xs font-bold text-steel uppercase tracking-widest">Revenue & Growth Timeline</h3>
                <div className="min-h-[250px] w-full overflow-hidden">
                  <ResponsiveContainer width="100%" height={250}>
                    <AreaChart data={revenueTimeline}>
                      <defs>
                        <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="var(--cobalt)" stopOpacity={0.2}/>
                          <stop offset="95%" stopColor="var(--cobalt)" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--bone)" />
                      <XAxis dataKey="name" tick={{ fill: 'var(--steel)', fontSize: 10 }} />
                      <YAxis width={42} tick={{ fill: 'var(--steel)', fontSize: 10 }} />
                      <Tooltip contentStyle={{ background: '#FFFFFF', border: '1px solid var(--bone)', color: 'var(--navy)', borderRadius: '10px' }} />
                      <Area type="monotone" dataKey="revenue" stroke="var(--cobalt)" strokeWidth={2.5} fillOpacity={1} fill="url(#colorRev)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-3xl p-5 border border-bone bg-white space-y-4 shadow-sm">
                <h3 className="text-xs font-bold text-steel uppercase tracking-widest">Credit orders</h3>
                <div className="min-h-[250px] w-full overflow-hidden">
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={planData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--bone)" />
                      <XAxis dataKey="name" tick={{ fill: 'var(--steel)', fontSize: 10 }} />
                      <YAxis width={42} tick={{ fill: 'var(--steel)', fontSize: 10 }} />
                      <Tooltip contentStyle={{ background: '#FFFFFF', border: '1px solid var(--bone)', color: 'var(--navy)', borderRadius: '10px' }} />
                      <Bar dataKey="count" fill="var(--cobalt)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Users Management */}
        {activeTab === 'users' && (() => {
          const filteredUsers = users.filter(u => {
            const matchesSearch = !userSearch.trim() ||
              u.name?.toLowerCase().includes(userSearch.toLowerCase()) ||
              u.email?.toLowerCase().includes(userSearch.toLowerCase());
            return matchesSearch;
          });

          const usersPageSize = 10;
          const totalUsersPages = Math.max(1, Math.ceil(filteredUsers.length / usersPageSize));
          const paginatedUsers = filteredUsers.slice((userPage - 1) * usersPageSize, userPage * usersPageSize);

          return (
            <div className="rounded-3xl p-5 border border-bone bg-white space-y-4 shadow-sm text-left">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <h3 className="text-xs font-bold text-steel uppercase tracking-widest">Registered Candidates</h3>
                <input
                  type="text"
                  placeholder="Search by name or email..."
                  value={userSearch}
                  onChange={(e) => { setUserSearch(e.target.value); setUserPage(1); }}
                  className="w-full sm:w-72 px-4 py-2 rounded-2xl border border-bone-dark bg-white text-xs text-navy placeholder:text-steel-light focus:outline-none focus:border-cobalt font-semibold"
                />
              </div>

              <div className="overflow-x-auto w-full">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-bone text-steel font-bold uppercase tracking-widest">
                      <th className="pb-3">Name</th>
                      <th className="pb-3">Email</th>
                      <th className="pb-3">Credits</th>
                      <th className="pb-3">Role</th>
                      <th className="pb-3">Status</th>
                      <th className="pb-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-3 font-semibold">
                    {paginatedUsers.map(u => (
                      <tr key={u._id} className="hover:bg-surface-3/50 transition-colors">
                        <td className="py-3 text-navy">{u.name}</td>
                        <td className="py-3 text-steel">{u.email}</td>
                        <td className="py-3">
                          <div className="flex items-center gap-2">
                            <span className="text-navy">{u.credits}</span>
                            <button
                              disabled={actionLoading}
                              onClick={() => handleGrantCredits(u._id)}
                              className="text-[11px] px-2 py-0.5 rounded bg-surface-3 hover:bg-bone border border-bone-dark font-bold uppercase cursor-pointer text-navy"
                            >
                              + Grant
                            </button>
                          </div>
                        </td>
                        <td className="py-3">
                          <span className={`px-2 py-0.5 rounded-lg text-[11px] font-bold uppercase ${
                            u.role === 'admin'
                              ? 'bg-error-light text-error border border-error-pale'
                              : 'bg-cobalt-light text-cobalt border border-cobalt-pale'
                          }`}>
                            {u.role}
                          </span>
                        </td>
                        <td className="py-3">
                          <span className={`px-2 py-0.5 rounded-lg text-[11px] font-bold uppercase ${
                            u.isActive !== false
                              ? 'bg-success-light text-success border border-success-pale'
                              : 'bg-error-light text-error border border-error-pale'
                          }`}>
                            {u.isActive !== false ? 'Active' : 'Banned'}
                          </span>
                        </td>
                        <td className="py-3 text-right space-x-3">
                          <button
                            disabled={actionLoading}
                            onClick={() => handleUpdateRole(u._id, u.role)}
                            className="text-xs font-bold text-cobalt hover:underline cursor-pointer"
                          >
                            Change Role
                          </button>
                          <button
                            disabled={actionLoading || u._id === user?._id}
                            onClick={() => handleToggleStatus(u._id, u.isActive !== false)}
                            className={`text-xs font-bold hover:underline cursor-pointer ${
                              u.isActive !== false ? 'text-error' : 'text-success'
                            }`}
                          >
                            {u.isActive !== false ? 'Ban User' : 'Unban User'}
                          </button>
                        </td>
                      </tr>
                    ))}
                    {paginatedUsers.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-xs text-steel italic font-semibold">
                          No candidates match your search filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalUsersPages > 1 && (
                <div className="flex justify-between items-center pt-4 text-xs font-bold uppercase tracking-wider text-steel">
                  <button
                    disabled={userPage === 1}
                    onClick={() => setUserPage(prev => prev - 1)}
                    className="px-3 py-1.5 rounded-xl border border-bone-dark bg-white text-navy hover:bg-surface-3 disabled:opacity-30 cursor-pointer"
                  >
                    Previous
                  </button>
                  <span>
                    Page {userPage} of {totalUsersPages}
                  </span>
                  <button
                    disabled={userPage === totalUsersPages}
                    onClick={() => setUserPage(prev => prev + 1)}
                    className="px-3 py-1.5 rounded-xl border border-bone-dark bg-white text-navy hover:bg-surface-3 disabled:opacity-30 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          );
        })()}

        {/* Tab 3: Prompts Editor */}
        {activeTab === 'prompts' && (
          <div className="rounded-3xl p-6 border border-bone bg-white space-y-6 shadow-sm text-left">
            <div className="space-y-1">
              <h3 className="text-xs font-bold text-steel uppercase tracking-widest flex items-center gap-1.5">
                <Settings className="h-4 w-4 text-cobalt" />
                Prompt System Editor
              </h3>
              <p className="text-xs text-steel font-medium leading-relaxed">Modify base instructions sent to DeepSeek.</p>
            </div>

            <form onSubmit={handleSavePrompts} className="space-y-6">
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-steel uppercase tracking-widest">Resume Parser Base System Instructions</label>
                  <textarea
                    value={prompts.resumeParserPrompt}
                    onChange={(e) => setPrompts({ ...prompts, resumeParserPrompt: e.target.value })}
                    rows={4}
                    className="w-full p-4 rounded-2xl border border-bone-dark bg-white text-navy text-xs leading-relaxed font-mono focus:outline-none focus:border-cobalt resize-none font-semibold"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-steel uppercase tracking-widest">Question Generator Prompt</label>
                  <textarea
                    value={prompts.questionGeneratorPrompt}
                    onChange={(e) => setPrompts({ ...prompts, questionGeneratorPrompt: e.target.value })}
                    rows={4}
                    className="w-full p-4 rounded-2xl border border-bone-dark bg-white text-navy text-xs leading-relaxed font-mono focus:outline-none focus:border-cobalt resize-none font-semibold"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-steel uppercase tracking-widest">Answer Evaluator Prompt</label>
                  <textarea
                    value={prompts.answerEvaluatorPrompt}
                    onChange={(e) => setPrompts({ ...prompts, answerEvaluatorPrompt: e.target.value })}
                    rows={4}
                    className="w-full p-4 rounded-2xl border border-bone-dark bg-white text-navy text-xs leading-relaxed font-mono focus:outline-none focus:border-cobalt resize-none font-semibold"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-steel uppercase tracking-widest">Report Card Generator Prompt</label>
                  <textarea
                    value={prompts.reportGeneratorPrompt}
                    onChange={(e) => setPrompts({ ...prompts, reportGeneratorPrompt: e.target.value })}
                    rows={4}
                    className="w-full p-4 rounded-2xl border border-bone-dark bg-white text-navy text-xs leading-relaxed font-mono focus:outline-none focus:border-cobalt resize-none font-semibold"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingPrompts}
                className="px-5 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider text-white bg-cobalt hover:bg-cobalt-hover disabled:opacity-50 transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
              >
                {savingPrompts ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save AI Prompts
              </button>
            </form>
          </div>
        )}

        {/* Tab 4: Question Templates */}
        {activeTab === 'templates' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-left">

            {/* Create form */}
            <div className="rounded-3xl p-5 border border-bone bg-white space-y-4 h-fit shadow-sm">
              <h3 className="text-xs font-bold text-steel uppercase tracking-widest flex items-center gap-1">
                <Plus className="h-4 w-4 text-cobalt" /> Add Template
              </h3>

              <form onSubmit={handleCreateTemplate} className="space-y-3 text-xs font-semibold">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-steel uppercase tracking-widest">Target Job Role</label>
                  <input
                    type="text"
                    required
                    value={newTemplate.role}
                    onChange={(e) => setNewTemplate({ ...newTemplate, role: e.target.value })}
                    placeholder="e.g. Frontend Engineer"
                    className={adminInputClass}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-steel uppercase tracking-widest">Difficulty</label>
                    <select
                      value={newTemplate.difficulty}
                      onChange={(e) => setNewTemplate({ ...newTemplate, difficulty: e.target.value })}
                      className={`${adminInputClass} cursor-pointer`}
                    >
                      <option value="entry" className="bg-white text-navy">Entry</option>
                      <option value="mid" className="bg-white text-navy">Mid</option>
                      <option value="senior" className="bg-white text-navy">Senior</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-steel uppercase tracking-widest">Question Type</label>
                    <select
                      value={newTemplate.type}
                      onChange={(e) => setNewTemplate({ ...newTemplate, type: e.target.value })}
                      className={`${adminInputClass} cursor-pointer`}
                    >
                      <option value="conceptual" className="bg-white text-navy">Conceptual</option>
                      <option value="coding" className="bg-white text-navy">Coding</option>
                      <option value="behavioral" className="bg-white text-navy">Behavioral</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-steel uppercase tracking-widest">Question Prompt Text</label>
                  <textarea
                    required
                    value={newTemplate.text}
                    onChange={(e) => setNewTemplate({ ...newTemplate, text: e.target.value })}
                    placeholder="Provide the question text prompt..."
                    rows={3}
                    className={`${adminInputClass} resize-none`}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-steel uppercase tracking-widest">Expected Keywords (comma sep)</label>
                  <input
                    type="text"
                    value={newTemplate.expectedTopics}
                    onChange={(e) => setNewTemplate({ ...newTemplate, expectedTopics: e.target.value })}
                    placeholder="React, Hooks, Virtual DOM"
                    className={adminInputClass}
                  />
                </div>

                {newTemplate.type === 'coding' && (
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-steel uppercase tracking-widest">Pre-filled Code Snippet</label>
                    <textarea
                      value={newTemplate.codeSnippet}
                      onChange={(e) => setNewTemplate({ ...newTemplate, codeSnippet: e.target.value })}
                      placeholder="function solve() {}"
                      rows={3}
                      className={`${adminInputClass} font-mono resize-none`}
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={actionLoading}
                  className="w-full py-3 rounded-2xl text-xs font-bold uppercase tracking-wider text-white bg-cobalt hover:bg-cobalt-hover disabled:opacity-50 transition-all cursor-pointer shadow-sm"
                >
                  Save Template
                </button>
              </form>
            </div>

            {/* List templates */}
            <div className="lg:col-span-2 rounded-3xl p-5 border border-bone bg-white space-y-4 shadow-sm">
              <h3 className="text-xs font-bold text-steel uppercase tracking-widest">Question Template Pools</h3>

              <div className="space-y-3.5 max-h-[500px] overflow-y-auto pr-2">
                {questionTemplates.map((t) => (
                  <div key={t._id} className="p-4 rounded-2xl border border-bone bg-surface-3 flex justify-between items-start gap-4">
                    <div className="space-y-1.5 text-xs font-semibold">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-lg bg-cobalt-light text-cobalt text-[11px] font-bold uppercase tracking-wider border border-cobalt-pale">{t.role}</span>
                        <span className="px-2 py-0.5 rounded-lg bg-white text-steel text-[11px] font-bold uppercase tracking-wider border border-bone">{t.type} • {t.difficulty}</span>
                      </div>
                      <p className="text-navy leading-relaxed italic">&ldquo;{t.text}&rdquo;</p>
                      {t.expectedTopics?.length > 0 && (
                        <p className="text-steel text-[11px]">Expected Topics: {t.expectedTopics.join(', ')}</p>
                      )}
                    </div>
                    <button
                      onClick={() => handleDeleteTemplate(t._id)}
                      disabled={actionLoading}
                      className="p-1 text-steel hover:text-error transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                {questionTemplates.length === 0 && (
                  <p className="text-xs text-steel italic font-semibold">No custom question templates configured.</p>
                )}
              </div>
            </div>

          </div>
        )}

        {/* Tab 6: Payments Log */}
        {activeTab === 'payments' && (
          <div className="rounded-3xl p-5 border border-bone bg-white space-y-4 shadow-sm text-left">
            <h3 className="text-xs font-bold text-steel uppercase tracking-widest flex items-center gap-1.5">
              <CreditCard className="h-4 w-4 text-cobalt" />
              SaaS Billing Transaction Logs
            </h3>
            <div className="overflow-x-auto w-full">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-bone text-steel font-bold uppercase tracking-widest">
                    <th className="pb-3">Candidate</th>
                    <th className="pb-3">Credits</th>
                    <th className="pb-3">Order ID</th>
                    <th className="pb-3">Payment ID</th>
                    <th className="pb-3">Amount</th>
                    <th className="pb-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-3 font-semibold">
                  {payments.map(p => (
                    <tr key={p._id} className="hover:bg-surface-3/50 transition-colors">
                      <td className="py-3 text-navy">
                        {p.userId?.name || 'Unknown'} <span className="text-[11px] text-steel block font-normal pt-0.5">{p.userId?.email}</span>
                      </td>
                      <td className="py-3 capitalize text-steel">{p.credits ?? 'Prior purchase'}</td>
                      <td className="py-3 font-mono text-[11px] text-steel">{p.razorpayOrderId}</td>
                      <td className="py-3 font-mono text-[11px] text-steel">{p.razorpayPaymentId || 'N/A'}</td>
                      <td className="py-3 text-navy">{p.planType === 'demo' && 'Test · '}₹{p.amount}</td>
                      <td className="py-3 text-right">
                        <span className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold uppercase ${
                          p.status === 'success'
                            ? 'bg-success-light text-success border border-success-pale'
                            : 'bg-error-light text-error border border-error-pale'
                        }`}>
                          {p.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {payments.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-3 text-xs text-steel italic text-center font-semibold">No payment transactions recorded.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 7: Logs Split Panel */}
        {activeTab === 'logs' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-left">

            {/* Interview Logs */}
            <div className="rounded-3xl p-5 border border-bone bg-white space-y-4 shadow-sm">
              <h3 className="text-xs font-bold text-steel uppercase tracking-widest flex items-center gap-1">
                <Play className="h-4 w-4 text-cobalt" /> Candidate Sessions Logs
              </h3>

              <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
                {interviewLogs.map(log => (
                  <div key={log._id} className="p-3 rounded-2xl border border-bone bg-surface-3 text-xs flex justify-between items-center gap-4 font-semibold">
                    <div>
                      <p className="text-navy">{log.userId?.name || 'Unknown'}</p>
                      <p className="text-[11px] text-steel">{log.role} ({log.type}) • {log.difficulty}</p>
                    </div>
                    <div className="text-right">
                      <span className="px-2 py-0.5 rounded bg-success-light text-success border border-success-pale text-[11px] font-bold uppercase">{log.status}</span>
                      <p className="text-[11px] text-steel pt-1 font-bold">{new Date(log.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* System Logs */}
            <div className="rounded-3xl p-5 border border-bone bg-white space-y-4 shadow-sm">
              <h3 className="text-xs font-bold text-steel uppercase tracking-widest flex items-center gap-1">
                <Database className="h-4 w-4 text-success" /> Live System Logs
              </h3>

              <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2 font-mono text-[12px] font-semibold">
                {systemLogs.map((sysLog, i) => (
                  <div
                    key={i}
                    className={`p-3 rounded-2xl border bg-surface-3 leading-relaxed space-y-1 ${
                      sysLog.level === 'error'
                        ? 'border-error-pale text-error'
                        : sysLog.level === 'warn'
                          ? 'border-warning-pale text-warning'
                          : 'border-bone text-navy-80'
                    }`}
                  >
                    <div className="flex justify-between items-center text-[11px] font-bold uppercase">
                      <span>[{sysLog.level}]</span>
                      <span className="text-steel">{new Date(sysLog.timestamp || sysLog.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="text-[12px] font-bold">{sysLog.message}</p>
                    {sysLog.meta && Object.keys(sysLog.meta).length > 0 && (
                      <pre className="text-[11px] text-steel bg-white p-1.5 rounded-lg border border-bone overflow-x-auto">{JSON.stringify(sysLog.meta)}</pre>
                    )}
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

        {/* Tab 8: Feedback List */}
        {activeTab === 'feedback' && (
          <div className="rounded-3xl p-5 border border-bone bg-white space-y-4 shadow-sm text-left">
            <h3 className="text-xs font-bold text-steel uppercase tracking-widest flex items-center gap-1.5">
              <MessageSquare className="h-5 w-5 text-cobalt" />
              Candidate Reviews & Feedback
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {feedbacks.map(f => (
                <div key={f._id} className="p-4 rounded-2xl border border-bone bg-surface-3 space-y-3 text-xs font-semibold">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-navy">{f.userId?.name || 'Anonymous'}</p>
                      <p className="text-[11px] text-steel">{f.userId?.email || 'N/A'}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded-lg bg-cobalt-light text-cobalt font-bold uppercase text-[11px] border border-cobalt-pale">
                      {f.category}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    {[...Array(5)].map((_, i) => (
                      <span key={i} className={`text-sm ${i < f.rating ? 'text-warning' : 'text-bone-dark'}`}>★</span>
                    ))}
                  </div>

                  <p className="text-navy-60 italic leading-relaxed">
                    &ldquo;{f.comments}&rdquo;
                  </p>
                </div>
              ))}
              {feedbacks.length === 0 && (
                <p className="text-xs text-steel italic font-semibold">No student feedback submitted yet.</p>
              )}
            </div>
          </div>
        )}

        {/* Tab 9: Feature Flags */}
        {activeTab === 'flags' && (
          <div className="rounded-3xl p-5 border border-bone bg-white space-y-4 shadow-sm text-left">
            <div className="space-y-1">
              <h3 className="text-xs font-bold text-steel uppercase tracking-widest">System Feature Flags</h3>
              <p className="text-xs text-steel font-medium leading-relaxed">Dynamically toggle access parameters without modifying deployment variables.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">

              {[
                { key: 'enableAIInterviews', title: 'Enable Generative AI Interviews', desc: 'Toggle automated question production workflows.' },
                { key: 'enablePublicRegistration', title: 'Enable Public Registration', desc: 'Toggles student sign-ups to platform.' },
                { key: 'enablePremiumPlans', title: 'Enable demo checkout', desc: 'Allow one test top-up of 5 credits per account.' },
                { key: 'enableMaintenanceMode', title: 'Maintenance Mode', desc: 'Bypasses mock interview arena with notice message.' },
              ].map((flag) => (
                <div key={flag.key} className="p-4 rounded-2xl border border-bone bg-surface-3 flex justify-between items-center">
                  <div className="space-y-0.5 text-xs font-semibold text-left">
                    <p className="text-navy">{flag.title}</p>
                    <p className="text-[11px] text-steel">{flag.desc}</p>
                  </div>
                  <button
                    onClick={() => handleToggleFlag(flag.key, featureFlags[flag.key])}
                    className="p-1 hover:text-cobalt transition-colors cursor-pointer"
                  >
                    {featureFlags[flag.key] ? (
                      <ToggleRight className="h-8 w-8 text-success" />
                    ) : (
                      <ToggleLeft className="h-8 w-8 text-steel-light" />
                    )}
                  </button>
                </div>
              ))}

            </div>
          </div>
        )}

      </main>

      <Footer />
    </div>
  );
}
