'use client';

import React from 'react';
import { LayoutDashboard, Wrench, ClipboardList, CalendarCheck, Package, LogOut, Building2, ShoppingCart, ShieldCheck, FileText, HardHat, Search, BarChart3, Settings, Activity, Sparkles, CircleHelp, ListChecks, Target, GitBranch, Droplets, Lock, UserCheck, ExternalLink } from 'lucide-react';
import { useAuth } from './AuthContext';
import { getSuiteLinks, SUITE_STORE_URL, type SuiteProductKey } from '@/lib/suite-links';

type Page = 'dashboard' | 'assets' | 'criticality' | 'root-cause-analysis' | 'work-orders' | 'pm-schedule' | 'procedures' | 'inventory' | 'vendors' | 'purchase-orders' | 'compliance' | 'documents' | 'safety' | 'inspections' | 'reports' | 'admin' | 'testing' | 'oil-analysis' | 'advisor' | 'help';

interface Props { active: Page; onNavigate: (p: Page) => void; mobileOpen?: boolean; onToggleMobile?: () => void; }

const suiteIcons: Record<SuiteProductKey, React.ReactNode> = {
  ehs: <HardHat className="w-5 h-5" />,
  loto: <Lock className="w-5 h-5" />,
  contractor: <UserCheck className="w-5 h-5" />,
};

export default function Sidebar({ active, onNavigate, mobileOpen, onToggleMobile }: Props) {
  const { user, logout } = useAuth();
  const suite = getSuiteLinks();

  const items: { id: Page; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
    { id: 'assets', label: 'Assets', icon: <Wrench className="w-5 h-5" /> },
    { id: 'criticality', label: 'Criticality', icon: <Target className="w-5 h-5" /> },
    { id: 'root-cause-analysis', label: 'Root Cause Analysis', icon: <GitBranch className="w-5 h-5" /> },
    { id: 'work-orders', label: 'Work Orders', icon: <ClipboardList className="w-5 h-5" /> },
    { id: 'pm-schedule', label: 'PM Schedule', icon: <CalendarCheck className="w-5 h-5" /> },
    { id: 'procedures', label: 'Procedures', icon: <ListChecks className="w-5 h-5" /> },
    { id: 'inventory', label: 'Inventory', icon: <Package className="w-5 h-5" /> },
    { id: 'vendors', label: 'Vendors', icon: <Building2 className="w-5 h-5" /> },
    { id: 'purchase-orders', label: 'Purchase Orders', icon: <ShoppingCart className="w-5 h-5" /> },
    { id: 'compliance', label: 'Compliance', icon: <ShieldCheck className="w-5 h-5" /> },
    { id: 'documents', label: 'Documents', icon: <FileText className="w-5 h-5" /> },
    { id: 'safety', label: 'Safety', icon: <HardHat className="w-5 h-5" /> },
    { id: 'inspections', label: 'Inspections', icon: <Search className="w-5 h-5" /> },
    { id: 'testing', label: 'Testing', icon: <Activity className="w-5 h-5" /> },
    { id: 'oil-analysis', label: 'Oil Analysis', icon: <Droplets className="w-5 h-5" /> },
    { id: 'reports', label: 'Reports', icon: <BarChart3 className="w-5 h-5" /> },
    { id: 'advisor', label: 'AI Advisor', icon: <Sparkles className="w-5 h-5" /> },
    { id: 'help', label: 'Help', icon: <CircleHelp className="w-5 h-5" /> },
    { id: 'admin', label: 'Admin', icon: <Settings className="w-5 h-5" /> },
  ];

  const nav = (
    <div className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col h-full">
      <div className="p-6 border-b border-slate-800 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-white flex items-center gap-2"><Wrench className="w-5 h-5 text-blue-400" /> OpsCMMSPro</h1>
          <p className="text-xs text-slate-500 mt-1">{user?.displayName} ({user?.role})</p>
        </div>
        {onToggleMobile && (
          <button onClick={onToggleMobile} className="lg:hidden text-slate-400 hover:text-white"><Wrench className="w-5 h-5" /></button>
        )}
      </div>
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {items.map(item => (
          <button key={item.id} onClick={() => { onNavigate(item.id); onToggleMobile?.(); }}
            className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${active === item.id ? 'bg-blue-600/20 text-blue-400 border border-blue-500/20' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'}`}>
            {item.icon} {item.label}
          </button>
        ))}

        <div className="pt-3">
          <p className="px-4 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">Suite</p>
          {suite.map(product =>
            product.status === 'active' ? (
              <a key={product.key} href={product.url} target="_blank" rel="noopener noreferrer"
                title={product.master ? `${product.description} Master platform — drives the suite.` : product.description}
                className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 transition-colors">
                {suiteIcons[product.key]} {product.name}
                <ExternalLink className="w-3.5 h-3.5 ml-auto opacity-50" />
              </a>
            ) : (
              <a key={product.key} href={SUITE_STORE_URL} target="_blank" rel="noopener noreferrer"
                title={`${product.description} Not licensed yet — learn more.${product.master ? ' Master platform — drives the suite.' : ''}`}
                className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:text-slate-400 hover:bg-slate-800/40 transition-colors">
                {suiteIcons[product.key]} {product.name}
                <span className="ml-auto rounded-full border border-slate-700 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-slate-500">Get</span>
              </a>
            ),
          )}
        </div>
      </nav>
      <div className="p-4 border-t border-slate-800">
        <button onClick={logout} className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-400 hover:text-red-400 hover:bg-slate-800/50 rounded-lg transition-colors">
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop always visible */}
      <div className="hidden lg:block h-full">{nav}</div>
      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40">
          <div className="fixed inset-0 bg-black/60" onClick={onToggleMobile} />
          <div className="relative h-full">{nav}</div>
        </div>
      )}
    </>
  );
}
