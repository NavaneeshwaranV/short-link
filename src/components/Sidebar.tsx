import React from 'react';
import { 
  FolderGit2, 
  BarChart3, 
  PlusSquare, 
  FileSpreadsheet, 
  Settings, 
  LogOut, 
  UserPlus, 
  LogIn, 
  Layers,
  Menu,
  X
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  user: { name: string; email: string } | null;
  onLogout: () => void;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

export function Sidebar({ activeTab, setActiveTab, user, onLogout, isOpen, setIsOpen }: SidebarProps) {
  const menuItems = [
    { id: 'dashboard', name: 'Dashboard', icon: <Layers className="w-4 h-4" /> },
    { id: 'create', name: 'Create Short Link', icon: <PlusSquare className="w-4 h-4" /> },
    { id: 'bulk', name: 'Bulk Upload', icon: <FileSpreadsheet className="w-4 h-4" /> },
    { id: 'analytics', name: 'Analytics Board', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'settings', name: 'Account Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  const handleNavClick = (tabId: string) => {
    setActiveTab(tabId);
    setIsOpen(false); // Close on mobile navigation selection
  };

  return (
    <>
      {/* Mobile Toggle Bar */}
      <div className="lg:hidden bg-slate-900 border-b border-slate-800 text-white p-4 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <div className="bg-blue-600 p-1.5 rounded-lg text-white">
            <FolderGit2 className="w-5 h-5" />
          </div>
          <span className="font-bold text-base tracking-tight text-white hover:text-blue-400 cursor-pointer">SmartLink</span>
        </div>
        <button 
          onClick={() => setIsOpen(!isOpen)}
          className="p-1 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg outline-none"
        >
          {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Sidebar Overlay for Mobile */}
      {isOpen && (
        <div 
          className="lg:hidden fixed inset-0 bg-slate-950/40 backdrop-blur-xs z-40" 
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar Drawer container */}
      <aside 
        className={`w-64 bg-slate-900 border-r border-slate-800 text-slate-300 flex flex-col justify-between fixed lg:sticky top-0 h-screen z-50 transition-transform duration-200 lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          {/* Header */}
          <div className="p-6 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="bg-blue-600 p-2 rounded-xl text-white shadow-md shadow-blue-500/20">
                <FolderGit2 className="w-5 h-5" />
              </div>
              <div>
                <span className="font-extrabold text-lg tracking-tight text-white">SmartLink</span>
                <span className="text-[10px] text-blue-400 font-mono block tracking-wider uppercase font-bold mt-0.5">HACKATHON BUILD</span>
              </div>
            </div>
            <button className="lg:hidden text-slate-500" onClick={() => setIsOpen(false)}>
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1.5">
            <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider px-3.5 mb-2">MAIN SYSTEM</span>
            {menuItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  id={`nav-item-${item.id}`}
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium transition-all duration-150 text-left ${
                    active 
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-500/10' 
                      : 'hover:bg-slate-800 hover:text-white text-slate-400'
                  }`}
                >
                  <div className={active ? 'text-white' : 'text-slate-500'}>
                    {item.icon}
                  </div>
                  <span>{item.name}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* User Account Tray / Login shortcuts */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/20">
          {user ? (
            <div className="space-y-3">
              <div className="flex items-center gap-3 px-2">
                <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center font-bold text-sm border border-blue-500/20 shrink-0">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="truncate flex-1">
                  <p className="text-xs font-semibold text-white truncate">{user.name}</p>
                  <p className="text-[10px] text-slate-500 truncate mt-0.5">{user.email}</p>
                </div>
              </div>
              <button
                onClick={onLogout}
                id="btn-logout-sidebar"
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 transition duration-150 text-left cursor-pointer"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>Sign Out Active Session</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <button
                onClick={() => handleNavClick('login')}
                className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-medium bg-slate-800 hover:bg-slate-700 text-white transition duration-150"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Account Login</span>
              </button>
              <button
                onClick={() => handleNavClick('signup')}
                className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white transition duration-150"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Create Free Account</span>
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
