import React, { useState, useEffect } from 'react';
import { 
  Link, 
  QrCode, 
  Plus, 
  Search, 
  Share2, 
  Trash2, 
  Copy, 
  Check, 
  CheckCircle,
  CheckCircle2,
  ExternalLink, 
  Calendar, 
  ShieldAlert, 
  Sparkles, 
  Clock, 
  ArrowRight, 
  Lock, 
  Mail, 
  User, 
  TrendingUp, 
  BarChart2, 
  Download,
  AlertTriangle,
  History,
  MousePointerClick
} from 'lucide-react';
import { Sidebar } from './components/Sidebar.js';
import { StatsCard } from './components/StatsCard.js';
import { Charts } from './components/Charts.js';
import { BulkUpload } from './components/BulkUpload.js';
import { UrlItem, AnalyticsRecord } from './types.js';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [user, setUser] = useState<{ id: string; name: string; email: string } | null>(null);
  const [token, setToken] = useState<string | null>(null);

  // Auth form states
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSuccessMsg, setAuthSuccessMsg] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Link manager states
  const [urls, setUrls] = useState<UrlItem[]>([]);
  const [urlsLoading, setUrlsLoading] = useState(false);
  const [originalUrl, setOriginalUrl] = useState('');
  const [customAlias, setCustomAlias] = useState('');
  const [expiryDays, setExpiryDays] = useState('never');
  const [createdUrl, setCreatedUrl] = useState<UrlItem | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [linkFilter, setLinkFilter] = useState<'all' | 'active' | 'expired'>('all');

  // Interactive copy triggers
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  // Analytics states
  const [analyticsUrlId, setAnalyticsUrlId] = useState<string | null>(null);
  const [analyticsData, setAnalyticsData] = useState<any>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  // Settings mock states
  const [settingsStatus, setSettingsStatus] = useState('');

  const API_BASE = window.location.origin;

  // 1. Initialize user from LocalStorage
  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');

    if (storedToken && storedUser) {
      setToken(storedToken);
      setUser(JSON.parse(storedUser));
    }
    // Fetch URLs initially
    fetchUrls(storedToken || null);
  }, []);

  // Fetch all URLs for the session
  const fetchUrls = async (authToken: string | null) => {
    setUrlsLoading(true);
    try {
      let queryUrl = `${API_BASE}/api/url/all`;
      // If guest has local created ids, pass them
      if (!authToken) {
        const guestIds = localStorage.getItem('guest_url_ids') || '';
        if (guestIds) {
          queryUrl += `?ids=${guestIds}`;
        } else {
          setUrls([]);
          setUrlsLoading(false);
          return;
        }
      }

      const response = await fetch(queryUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { 'Authorization': `Bearer ${authToken}` } : {})
        }
      });

      if (response.ok) {
        const list = await response.json();
        setUrls(list);
      }
    } catch (e) {
      console.error('Failed to load links:', e);
    } finally {
      setUrlsLoading(false);
    }
  };

  // Auth Actions
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);

    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword })
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Login failed');
      }

      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);

      // Clear fields
      setLoginEmail('');
      setLoginPassword('');
      setAuthSuccessMsg('Logged in successfully!');
      
      // Auto transition to dashboard & fetch user links
      setTimeout(() => {
        setAuthSuccessMsg('');
        setActiveTab('dashboard');
        fetchUrls(data.token);
      }, 1000);

    } catch (err: any) {
      setAuthError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);

    try {
      const res = await fetch(`${API_BASE}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: signupName, email: signupEmail, password: signupPassword })
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Registration failed');
      }

      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);

      // Clear fields
      setSignupName('');
      setSignupEmail('');
      setSignupPassword('');
      setAuthSuccessMsg('Account registered successfully!');

      setTimeout(() => {
        setAuthSuccessMsg('');
        setActiveTab('dashboard');
        fetchUrls(data.token);
      }, 1000);

    } catch (err: any) {
      setAuthError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
    setUrls([]);
    setActiveTab('dashboard');
  };

  // URL Actions
  const handleCreateUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!originalUrl) return;
    setAuthError('');
    setCreatedUrl(null);

    try {
      const res = await fetch(`${API_BASE}/api/url/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ originalUrl, customAlias, expiryDays })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to shorten Link');
      }

      setCreatedUrl(data);
      setOriginalUrl('');
      setCustomAlias('');
      setExpiryDays('never');

      // Append to lists
      setUrls(prev => [data, ...prev]);

      // If guest store id locally to preserve lists matching IP
      if (!token) {
        const guestIds = localStorage.getItem('guest_url_ids') || '';
        const updated = guestIds ? `${guestIds},${data.id}` : data.id;
        localStorage.setItem('guest_url_ids', updated);
      }

    } catch (err: any) {
      setAuthError(err.message);
    }
  };

  const handleDeleteUrl = async (id: string) => {
    try {
      const res = await fetch(`${API_BASE}/api/url/${id}`, {
        method: 'DELETE',
        headers: {
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        }
      });

      if (res.ok) {
        setUrls(prev => prev.filter(u => u.id !== id));
        if (analyticsUrlId === id) {
          setAnalyticsUrlId(null);
          setAnalyticsData(null);
        }
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to delete short URL');
      }
    } catch (e) {
      console.error('Delete error:', e);
    }
  };

  // Click Trigger Simulation for Testing
  const simulateClick = (shortCode: string) => {
    window.open(`${API_BASE}/${shortCode}`, '_blank');
    // Refresh lists details shortly after focus release
    setTimeout(() => {
      fetchUrls(token);
      if (analyticsUrlId) {
        loadAnalytics(analyticsUrlId);
      }
    }, 2000);
  };

  // Load and Compile analytics charts for a single shortened link
  const loadAnalytics = async (urlId: string) => {
    setAnalyticsLoading(true);
    setAnalyticsUrlId(urlId);
    try {
      const response = await fetch(`${API_BASE}/api/analytics/${urlId}`, {
        headers: {
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        }
      });
      if (response.ok) {
        const payload = await response.json();
        setAnalyticsData(payload);
        setActiveTab('analytics'); // auto focus analytics tab
      } else {
        const data = await response.json();
        setAuthError(data.error || 'Could not fetch analytics.');
      }
    } catch (e) {
      console.error('Analytics load error:', e);
    } finally {
      setAnalyticsLoading(false);
    }
  };

  // Render copy success checkmark
  const handleCopyCode = (linkStr: string, elementId: string) => {
    navigator.clipboard.writeText(linkStr);
    setCopiedId(elementId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleCopyClipboardAction = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedUrl(text);
    setTimeout(() => setCopiedUrl(null), 1500);
  };

  // Handle URL creation lists updates from bulk parsed inputs
  const handleBulkUrlsCreated = (newUrls: UrlItem[]) => {
    setUrls(prev => [...newUrls, ...prev]);
    if (!token) {
      // Append anonymous lists
      const guestIds = localStorage.getItem('guest_url_ids') || '';
      const newIds = newUrls.map(u => u.id).join(',');
      const updated = guestIds ? `${guestIds},${newIds}` : newIds;
      localStorage.setItem('guest_url_ids', updated);
    }
  };

  // Analytics Overview calculation for logged in dashboard
  const overallLinksCount = urls.length;
  const overallClicksCount = urls.reduce((sum, u) => sum + u.clickCount, 0);
  
  const currentActiveLinks = urls.filter(u => {
    if (!u.expiryDate) return true;
    return new Date(u.expiryDate) >= new Date();
  }).length;

  const currentExpiredLinks = overallLinksCount - currentActiveLinks;

  // Filter urls based on search strings
  const filteredUrls = urls.filter(link => {
    const textMatch = link.originalUrl.toLowerCase().includes(searchQuery.toLowerCase()) || 
                      link.shortCode.toLowerCase().includes(searchQuery.toLowerCase()) || 
                      (link.customAlias && link.customAlias.toLowerCase().includes(searchQuery.toLowerCase()));
    
    if (!textMatch) return false;

    if (linkFilter === 'active') {
      return !link.expiryDate || new Date(link.expiryDate) >= new Date();
    }
    if (linkFilter === 'expired') {
      return link.expiryDate && new Date(link.expiryDate) < new Date();
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row font-sans" id="applet-viewport">
      {/* 1. Left Nav Drawers/Sidebars */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        user={user} 
        onLogout={handleLogout} 
        isOpen={sidebarOpen}
        setIsOpen={setSidebarOpen}
      />

      {/* 2. Primary Page workspace Area */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto max-w-7xl mx-auto w-full transition-all duration-200" id="main-layer-workspace">
        
        {/* Banner Alert if they are guest shortened */}
        {!user && (
          <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-4 mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="bg-amber-500 text-white p-2 rounded-xl shrink-0 mt-0.5">
                <ShieldAlert className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-800">Viewing Temporary Session Workspace</h4>
                <p className="text-xs text-slate-500 mt-1">Shortened links are stored temporarily. Create an account to monitor advanced device metrics, countries graphs and persist URLs permanently.</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <button 
                onClick={() => setActiveTab('login')} 
                className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold px-4 py-2 rounded-xl transition duration-150"
              >
                Log In
              </button>
              <button 
                onClick={() => setActiveTab('signup')} 
                className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2 rounded-xl transition duration-150"
              >
                Claim Free Account
              </button>
            </div>
          </div>
        )}

        {/* Global Error Banner */}
        {authError && (
          <div className="bg-rose-50 border border-rose-100 text-rose-700 p-4 rounded-2xl text-xs mb-6 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-500 shrink-0" />
              <span>{authError}</span>
            </div>
            <button className="text-rose-500 font-bold hover:underline" onClick={() => setAuthError('')}>Dismiss</button>
          </div>
        )}

        {/* Top Header section */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
              SmartLink Dashboard <Sparkles className="w-5.5 h-5.5 text-blue-500 animate-pulse" />
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">Accelerate, share and track shortened URLs with high-precision metrics telemetry.</p>
          </div>
          <button 
            onClick={() => setActiveTab('create')}
            className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs px-5 py-3 rounded-2xl shadow-lg shadow-blue-500/10 hover:shadow-blue-500/20 active:scale-95 transition-all duration-150"
          >
            <Plus className="w-4 h-4" /> Create New Link
          </button>
        </div>

        {/* Dynamic Route/Tab rendering switcher */}
        
        {/* TAB 1: DASHBOARD OVERVIEW */}
        {activeTab === 'dashboard' && (
          <div className="space-y-8" id="view-dashboard">
            {/* Display StatsCards */}
            <StatsCard 
              totalLinks={overallLinksCount} 
              totalClicks={overallClicksCount} 
              activeLinks={currentActiveLinks} 
              expiredLinks={currentExpiredLinks} 
            />

            {/* Quick click instructions */}
            <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-50 pb-5 mb-5">
                <div>
                  <h3 className="font-bold text-slate-800 text-lg">Your Shortened Links</h3>
                  <p className="text-xs text-slate-400 mt-1">Manage and audit shortened URLs and launch custom redirection tests</p>
                </div>

                {/* Filters Row */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input 
                      type="text" 
                      placeholder="Search URLs or shortcode..." 
                      className="bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs focus:ring-1 focus:ring-blue-100 focus:border-blue-500 outline-none w-full sm:w-56"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>

                  <div className="flex border border-slate-100 rounded-xl p-1 bg-slate-50 self-start">
                    {(['all', 'active', 'expired'] as const).map(f => (
                      <button
                        key={f}
                        onClick={() => setLinkFilter(f)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all duration-150 ${
                          linkFilter === f ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Link List View */}
              {urlsLoading ? (
                <div className="py-20 text-center text-slate-400 flex flex-col items-center justify-center">
                  <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mb-4" />
                  <p className="text-xs">Fetching active shortened references from database...</p>
                </div>
              ) : filteredUrls.length === 0 ? (
                <div className="py-16 text-center text-slate-400 bg-slate-50/40 rounded-xl border border-dashed border-slate-200">
                  <AlertTriangle className="w-8 h-8 text-slate-300 mx-auto mb-3" />
                  <p className="text-sm font-semibold text-slate-600">No shortened URLs match this filter</p>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">Create a redirection link using the builder button above or clear search filters to view listings.</p>
                  <button 
                    onClick={() => { setSearchQuery(''); setLinkFilter('all'); setActiveTab('create'); }}
                    className="mt-4 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs px-4 py-2 rounded-xl transition duration-150 shadow-2xs"
                  >
                    Build First Link
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5" id="urls-list-grid">
                  {filteredUrls.map((link) => {
                    const shortLinkAddress = `${API_BASE}/${link.shortCode}`;
                    const isExpired = link.expiryDate && new Date(link.expiryDate) < new Date();
                    
                    return (
                      <div 
                        key={link.id} 
                        className={`bg-white border p-5 rounded-2xl transition-all duration-200 hover:shadow-md flex flex-col justify-between ${
                          isExpired ? 'border-red-100 bg-red-50/10' : 'border-slate-100 hover:border-slate-200'
                        }`}
                      >
                        {/* Title Row */}
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-mono block">
                              ID: {link.shortCode}
                            </span>
                            {isExpired ? (
                              <span className="text-[10px] font-bold bg-rose-50 text-rose-600 px-2 py-1 rounded-sm border border-rose-100 uppercase tracking-wider flex items-center gap-1">
                                <Clock className="w-3 h-3" /> Expired
                              </span>
                            ) : link.expiryDate ? (
                              <span className="text-[10px] font-bold bg-amber-50 text-amber-700 px-2 py-1 rounded-sm border border-amber-100 uppercase tracking-wider flex items-center gap-1">
                                <Calendar className="w-3 h-3" /> Expires Soon
                              </span>
                            ) : (
                              <span className="text-[10px] font-bold bg-emerald-50 text-emerald-600 px-2 py-1 rounded-sm border border-emerald-100 uppercase tracking-wider">
                                Permanent
                              </span>
                            )}
                          </div>

                          <h4 className="font-bold text-slate-800 text-sm truncate max-w-full" title={link.originalUrl}>
                            {link.originalUrl}
                          </h4>

                          {/* Short link box */}
                          <div className="bg-slate-50 border border-slate-100 p-2.5 rounded-xl flex items-center justify-between gap-2 mt-3.5">
                            <span className="text-xs text-blue-600 font-mono font-bold truncate select-all">
                              {shortLinkAddress}
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                onClick={() => handleCopyCode(shortLinkAddress, link.id)}
                                className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-white rounded-lg transition-colors border border-transparent hover:border-slate-100 shadow-2xs"
                                title="Copy shortened Link"
                              >
                                {copiedId === link.id ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                              </button>
                              <button
                                onClick={() => simulateClick(link.shortCode)}
                                className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-white rounded-lg transition-colors border border-transparent hover:border-slate-100 shadow-2xs"
                                title="Test Redirect routing"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* QR Code and Actions section */}
                        <div className="border-t border-slate-50 mt-5 pt-4 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            {link.qrCode && (
                              <div className="relative group">
                                <img 
                                  src={link.qrCode} 
                                  alt="QR Code" 
                                  className="w-10 h-10 border border-slate-100 rounded-lg bg-white p-0.5 object-contain hover:scale-110 transition duration-150 cursor-pointer" 
                                />
                                {/* Quick QR Download */}
                                <a 
                                  href={link.qrCode} 
                                  download={`QR_${link.shortCode}.png`}
                                  className="absolute inset-0 bg-black/40 text-white rounded-lg opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity duration-100"
                                >
                                  <Download className="w-3.5 h-3.5 text-white" />
                                </a>
                              </div>
                            )}

                            <div>
                              <span className="text-[10px] text-slate-400 font-light block">Analytics Clicks</span>
                              <span className="text-xs font-bold text-slate-800 font-mono flex items-center gap-1 mt-0.5">
                                <MousePointerClick className="w-3 h-3 text-blue-500" /> {link.clickCount} clicks
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => loadAnalytics(link.id)}
                              className="bg-blue-50 hover:bg-blue-100 text-blue-600 font-semibold text-xs px-3 py-2 rounded-xl transition duration-150 flex items-center gap-1 cursor-pointer"
                            >
                              <BarChart2 className="w-3.5 h-3.5" /> Stats
                            </button>
                            <button
                              onClick={() => handleDeleteUrl(link.id)}
                              className="text-rose-400 hover:text-rose-600 hover:bg-rose-50 p-2 rounded-xl transition duration-150"
                              title="Delete Link"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: CREATE SHORT LINK BUILDER */}
        {activeTab === 'create' && (
          <div className="max-w-2xl mx-auto" id="view-create">
            <div className="bg-white border border-slate-100 rounded-2xl p-6 sm:p-8 shadow-sm">
              <div className="mb-6">
                <h3 className="font-bold text-slate-900 text-xl">Create a Short Link</h3>
                <p className="text-xs text-slate-500 mt-1">Shorten links into custom aliases and configure automated expiration limits.</p>
              </div>

              <form onSubmit={handleCreateUrl} className="space-y-5" id="form-create-link">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Original Target URL*</label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. google.com or https://myportfolio.example.com/gallery" 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs focus:ring-2 focus:ring-blue-100 focus:border-blue-500 outline-none transition duration-150"
                    value={originalUrl}
                    onChange={(e) => setOriginalUrl(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Custom Alias (Optional)</label>
                    <input 
                      type="text" 
                      placeholder="e.g. black-friday-deal" 
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs focus:ring-2 focus:ring-blue-100 focus:border-blue-500 outline-none transition duration-150 font-mono"
                      value={customAlias}
                      onChange={(e) => setCustomAlias(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Link Expiry Period</label>
                    <select
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs focus:ring-2 focus:ring-blue-100 focus:border-blue-500 outline-none transition duration-150"
                      value={expiryDays}
                      onChange={(e) => setExpiryDays(e.target.value)}
                    >
                      <option value="never">Never (Persistent Link)</option>
                      <option value="1">Expires in 1 Day</option>
                      <option value="7">Expires in 7 Days</option>
                      <option value="30">Expires in 30 Days</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs py-3.5 rounded-xl shadow-lg shadow-blue-500/15 hover:shadow-blue-500/25 transition duration-150"
                >
                  Create Short Link
                </button>
              </form>

              {/* Created feedback block */}
              {createdUrl && (
                <div className="mt-8 bg-slate-900 text-white rounded-2xl p-6 border border-slate-800" id="creation-receipt">
                  <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase mb-4">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    <span>Shortened Link Generated successfully</span>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <span className="text-[10px] text-slate-500 font-mono uppercase block">Shortened Link</span>
                      <div className="flex items-center justify-between gap-3 bg-slate-950/40 p-3 rounded-xl border border-slate-800 mt-1">
                        <span className="text-xs font-semibold text-blue-400 font-mono select-all">
                          {`${API_BASE}/${createdUrl.shortCode}`}
                        </span>
                        <button
                          onClick={() => handleCopyClipboardAction(`${API_BASE}/${createdUrl.shortCode}`)}
                          className="bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-slate-300 px-3 py-1.5 rounded-lg transition"
                        >
                          {copiedUrl === `${API_BASE}/${createdUrl.shortCode}` ? 'Copied!' : 'Copy'}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 border-t border-slate-800 pt-4">
                      <div>
                        <span className="text-[10px] text-slate-500 font-mono">Original Link</span>
                        <p className="text-xs font-medium text-slate-300 truncate mt-1">{createdUrl.originalUrl}</p>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 font-mono">Expiry Metric</span>
                        <p className="text-xs font-medium text-slate-300 mt-1">
                          {createdUrl.expiryDate ? new Date(createdUrl.expiryDate).toLocaleDateString() : 'Never'}
                        </p>
                      </div>
                    </div>

                    {/* QR Code display */}
                    {createdUrl.qrCode && (
                      <div className="border-t border-slate-800 pt-4 flex flex-col sm:flex-row items-center gap-4">
                        <img 
                          src={createdUrl.qrCode} 
                          alt="QR Code" 
                          referrerPolicy="no-referrer"
                          className="w-24 h-24 rounded-xl bg-white p-1" 
                        />
                        <div className="text-center sm:text-left">
                          <p className="text-xs font-bold text-white">QR Code Generated</p>
                          <p className="text-[10px] text-slate-500 mt-1">Automatically download or print this code. Excellent for physical flyers, catalogs or business presentation sheets.</p>
                          <a 
                            href={createdUrl.qrCode} 
                            download={`QR_${createdUrl.shortCode}.png`}
                            className="inline-flex items-center gap-1 bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 px-3.5 py-1.5 rounded-lg mt-3 transition"
                          >
                            <Download className="w-3.5 h-3.5" /> Download QR Base PNG
                          </a>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: BULK UPLOAD PORTAL */}
        {activeTab === 'bulk' && (
          <div id="view-bulk">
            <BulkUpload 
              token={token} 
              onUrlsCreated={handleBulkUrlsCreated} 
              apiBase={API_BASE} 
            />
          </div>
        )}

        {/* TAB 4: GEOLOCATION & DEVICE ANALYTICS BOARD */}
        {activeTab === 'analytics' && (
          <div className="space-y-6" id="view-analytics">
            {/* Pick active link selector */}
            <div className="bg-white border border-slate-100 p-5 rounded-2xl shadow-sm">
              <h3 className="font-bold text-slate-800 text-sm mb-3">Load Link Report</h3>
              <div className="flex flex-col sm:flex-row gap-3.5">
                <select
                  className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs w-full max-w-md focus:ring-1 focus:ring-blue-100 focus:border-blue-500 outline-none"
                  value={analyticsUrlId || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val) loadAnalytics(val);
                  }}
                >
                  <option value="" disabled>--- Select a link to load metrics ---</option>
                  {urls.map(u => (
                    <option key={u.id} value={u.id}>
                      [{u.shortCode}] {u.originalUrl.substring(0, 45)}... ({u.clickCount} clicks)
                    </option>
                  ))}
                </select>

                <button
                  onClick={() => analyticsUrlId && loadAnalytics(analyticsUrlId)}
                  disabled={!analyticsUrlId || analyticsLoading}
                  className="bg-slate-800 hover:bg-slate-900 disabled:bg-slate-300 font-semibold text-xs px-5 py-3 rounded-xl text-white transition duration-150 inline-flex items-center gap-1 cursor-pointer"
                >
                  {analyticsLoading ? 'Compiling telemetry...' : 'Refresh Metrics'}
                </button>
              </div>
            </div>

            {/* Display compiled telemetry charts */}
            {analyticsLoading ? (
              <div className="bg-white rounded-2xl border border-slate-100 p-20 text-center text-slate-400">
                <div className="inline-block w-8 h-8 border-3 border-emerald-500 border-t-white rounded-full animate-spin mb-4" />
                <p className="text-xs">Aggregating IP geolocation logs and web client useragent streams...</p>
              </div>
            ) : analyticsData ? (
              <div className="space-y-6">
                <div className="bg-slate-900 text-white p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="truncate">
                    <span className="text-[10px] text-blue-400 uppercase tracking-wide font-mono">Telemetry Active Link</span>
                    <h4 className="text-sm font-bold text-white truncate mt-1" title={analyticsData.url.originalUrl}>
                      {analyticsData.url.originalUrl}
                    </h4>
                    <p className="text-xs font-mono text-slate-400 mt-1">
                      Short Link: <span className="text-blue-300 font-semibold">{API_BASE}/{analyticsData.url.shortCode}</span>
                    </p>
                  </div>
                  <div className="bg-slate-800 border border-slate-700 rounded-xl p-3 text-center sm:min-w-36">
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Total Clicks</span>
                    <span className="text-2xl font-bold text-white font-mono">{analyticsData.totalClicks}</span>
                  </div>
                </div>

                <Charts 
                  timeline={analyticsData.analytics.timeline} 
                  browsers={analyticsData.analytics.browsers} 
                  devices={analyticsData.analytics.devices} 
                  countries={analyticsData.analytics.countries} 
                  cities={analyticsData.analytics.cities} 
                />

                {/* Raw metrics logs list */}
                <div className="bg-white border border-slate-100 p-6 rounded-2xl shadow-sm">
                  <h3 className="font-semibold text-slate-850 text-base mb-1">Click Logs Feed</h3>
                  <p className="text-xs text-slate-500 mb-4">Latest click events streaming into the database</p>

                  <div className="overflow-x-auto rounded-xl border border-slate-100 bg-slate-50/20">
                    {analyticsData.analytics.raw.length === 0 ? (
                      <div className="p-8 text-center text-xs text-slate-400">No raw logs available for this item</div>
                    ) : (
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-50 font-bold text-slate-500 text-[10px] uppercase border-b border-slate-100">
                            <th className="px-4 py-3">Timestamp</th>
                            <th className="px-4 py-3">IP Address</th>
                            <th className="px-4 py-3">Device / Client</th>
                            <th className="px-4 py-3 text-right">Location</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {analyticsData.analytics.raw.map((log: any) => (
                            <tr key={log.id} className="hover:bg-slate-50">
                              <td className="px-4 py-3 text-slate-500 font-mono">
                                {new Date(log.visitedAt).toLocaleString()}
                              </td>
                              <td className="px-4 py-3 text-slate-800 font-mono font-medium">
                                {log.ipAddress}
                              </td>
                              <td className="px-4 py-3 text-slate-600">
                                <span className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded font-semibold text-[10px] mr-1.5 capitalize">
                                  {log.device}
                                </span>
                                <span>{log.browser}</span>
                              </td>
                              <td className="px-4 py-3 text-slate-800 text-right font-medium">
                                {log.city}, {log.country}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white border rounded-2xl border-slate-100 p-16 text-center text-slate-400">
                <BarChart2 className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                <p className="text-sm font-semibold text-slate-600">Select an Active Link to View Telemetry Report</p>
                <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">Analytics are captured in real-time on redirection, mapping browser versions and estimated geographies instantly.</p>
              </div>
            )}
          </div>
        )}

        {/* TAB 5: ACCOUNT SETTINGS */}
        {activeTab === 'settings' && (
          <div className="max-w-xl mx-auto" id="view-settings">
            <div className="bg-white border border-slate-100 rounded-2xl p-6 sm:p-8 shadow-sm">
              <div className="mb-6">
                <h3 className="font-bold text-slate-900 text-xl">Account Settings</h3>
                <p className="text-xs text-slate-500 mt-1">Configure security levels, credentials and audit workspace metadata.</p>
              </div>

              {settingsStatus && (
                <div className="mb-4 bg-emerald-50 border border-emerald-100 text-emerald-800 p-3.5 rounded-xl text-xs">
                  {settingsStatus}
                </div>
              )}

              {user ? (
                <div className="space-y-6">
                  <div className="bg-slate-50 p-4.5 border border-slate-100 rounded-xl space-y-3">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-400">Account ID</span>
                      <span className="font-mono text-slate-700 font-bold">{user.id}</span>
                    </div>
                    <div className="flex justify-between text-xs border-t border-slate-100 pt-3">
                      <span className="text-slate-400">Authorized Name</span>
                      <span className="text-slate-700 font-semibold">{user.name}</span>
                    </div>
                    <div className="flex justify-between text-xs border-t border-slate-100 pt-3">
                      <span className="text-slate-400">Active Email</span>
                      <span className="text-slate-700 font-semibold">{user.email}</span>
                    </div>
                    <div className="flex justify-between text-xs border-t border-slate-100 pt-3">
                      <span className="text-slate-400">Database Engine</span>
                      <span className="text-blue-600 font-semibold">MongoDB / Local Persistent File DB</span>
                    </div>
                  </div>

                  <div className="space-y-4 pt-4 border-t border-slate-100">
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide">Developer API Sandbox</h4>
                    <p className="text-[11px] text-slate-500">Integrate shortening capabilities directly to your automation workflows using pre-configured endpoint patterns.</p>
                    <div className="bg-slate-900 text-slate-300 p-3 rounded-xl font-mono text-[10px] space-y-1">
                      <span className="text-emerald-400"># Shorten Link API</span>
                      <p className="text-slate-200">curl -X POST {API_BASE}/api/url/create \</p>
                      <p className="text-slate-250">  -H "Content-Type: application/json" \</p>
                      {token && <p className="text-slate-300 truncate">  -H "Authorization: Bearer {token.substring(0, 15)}..." \</p>}
                      <p className="text-slate-400">  -d '{"{"}"originalUrl": "https://google.com"{"}"}'</p>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setSettingsStatus('API key revoked successfully.');
                      setTimeout(() => setSettingsStatus(''), 2000);
                    }}
                    className="w-full bg-slate-800 hover:bg-slate-900 text-white font-semibold text-xs py-3 rounded-xl transition duration-150 mt-4"
                  >
                    Regenerate API Tokens
                  </button>
                </div>
              ) : (
                <div className="text-center py-8 text-slate-400">
                  <AlertTriangle className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-slate-600">Authentication Required</p>
                  <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">Log in to view metadata reports, change parameters and configure integration API tokens.</p>
                  <button 
                    onClick={() => setActiveTab('login')}
                    className="mt-4 bg-blue-600 text-white font-semibold text-xs px-4 py-2 rounded-xl"
                  >
                    Log In Now
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: LOGIN SCREEN */}
        {activeTab === 'login' && (
          <div className="max-w-md mx-auto" id="view-login">
            <div className="bg-white border border-slate-100 rounded-2xl p-6 sm:p-8 shadow-sm">
              <div className="mb-6 text-center">
                <h3 className="font-bold text-slate-900 text-xl">Sign In</h3>
                <p className="text-xs text-slate-500 mt-1">Gain instant access to persistent analytics and custom routing triggers.</p>
              </div>

              {authSuccessMsg && (
                <div className="mb-4 bg-emerald-50 border border-emerald-100 text-emerald-800 p-3.5 rounded-xl text-xs">
                  {authSuccessMsg}
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-4" id="form-login">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Email address</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input 
                      type="email" 
                      required
                      placeholder="e.g. user@gmail.com" 
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-xs focus:ring-1 focus:ring-blue-150 outline-none"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input 
                      type="password" 
                      required
                      placeholder="••••••••" 
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-xs focus:ring-1 focus:ring-blue-150 outline-none"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-bold text-xs py-3 rounded-xl shadow-md transition duration-150 mt-2"
                >
                  {authLoading ? 'Signing in...' : 'Sign In'}
                </button>
              </form>

              <div className="mt-6 border-t border-slate-100 pt-5 text-center text-xs text-slate-500">
                <span>New to SmartLink? </span>
                <button onClick={() => setActiveTab('signup')} className="text-blue-600 hover:underline font-bold">Create an account</button>
              </div>
            </div>
          </div>
        )}

        {/* TAB: SIGNUP SCREEN */}
        {activeTab === 'signup' && (
          <div className="max-w-md mx-auto" id="view-signup">
            <div className="bg-white border border-slate-100 rounded-2xl p-6 sm:p-8 shadow-sm">
              <div className="mb-6 text-center">
                <h3 className="font-bold text-slate-900 text-xl">Create Free Account</h3>
                <p className="text-xs text-slate-500 mt-1">Unlock live world-map geolocation logs, QR codes and infinite links.</p>
              </div>

              {authSuccessMsg && (
                <div className="mb-4 bg-emerald-50 border border-emerald-100 text-emerald-800 p-3.5 rounded-xl text-xs">
                  {authSuccessMsg}
                </div>
              )}

              <form onSubmit={handleSignup} className="space-y-4" id="form-signup">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Full Name</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input 
                      type="text" 
                      required
                      placeholder="e.g. Navaneesh" 
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-xs focus:ring-1 focus:ring-blue-150 outline-none"
                      value={signupName}
                      onChange={(e) => setSignupName(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Email address</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input 
                      type="email" 
                      required
                      placeholder="e.g. nav@gmail.com" 
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-xs focus:ring-1 focus:ring-blue-150 outline-none"
                      value={signupEmail}
                      onChange={(e) => setSignupEmail(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input 
                      type="password" 
                      required
                      placeholder="Create secure password" 
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-xs focus:ring-1 focus:ring-blue-150 outline-none"
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-bold text-xs py-3 rounded-xl shadow-md transition duration-150 mt-2"
                >
                  {authLoading ? 'Creating Account...' : 'Get Started'}
                </button>
              </form>

              <div className="mt-6 border-t border-slate-100 pt-5 text-center text-xs text-slate-500">
                <span>Already have an account? </span>
                <button onClick={() => setActiveTab('login')} className="text-blue-600 hover:underline font-bold">Sign In</button>
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
