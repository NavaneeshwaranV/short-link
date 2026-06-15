import React from 'react';
import { Link, MousePointerClick, CheckCircle, AlertOctagon } from 'lucide-react';

interface StatsCardProps {
  totalLinks: number;
  totalClicks: number;
  activeLinks: number;
  expiredLinks: number;
}

export function StatsCard({ totalLinks, totalClicks, activeLinks, expiredLinks }: StatsCardProps) {
  const cards = [
    {
      id: 'stat-total-links',
      title: 'Total Links Created',
      value: totalLinks,
      subtitle: 'Managed across session',
      icon: <Link className="w-5 h-5 text-indigo-600" />,
      bgColor: 'bg-indigo-50/70',
      borderColor: 'border-indigo-100',
    },
    {
      id: 'stat-total-clicks',
      title: 'Overall Clicks Registered',
      value: totalClicks,
      subtitle: 'Redirect triggers executed',
      icon: <MousePointerClick className="w-5 h-5 text-blue-600" />,
      bgColor: 'bg-blue-50/70',
      borderColor: 'border-blue-100',
    },
    {
      id: 'stat-active-links',
      title: 'Currently Active Links',
      value: activeLinks,
      subtitle: 'Available for routing',
      icon: <CheckCircle className="w-5 h-5 text-emerald-600" />,
      bgColor: 'bg-emerald-50/70',
      borderColor: 'border-emerald-100',
    },
    {
      id: 'stat-expired-links',
      title: 'Expired Redirections',
      value: expiredLinks,
      subtitle: 'Terminated due to time limits',
      icon: <AlertOctagon className="w-5 h-5 text-rose-600" />,
      bgColor: 'bg-rose-50/70',
      borderColor: 'border-rose-100',
    }
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5" id="stats-summary-grid">
      {cards.map((card) => (
        <div 
          key={card.id} 
          id={card.id}
          className={`bg-white p-5 rounded-2xl border ${card.borderColor} shadow-sm flex items-start gap-4 transition-all duration-200 hover:-translate-y-1 hover:shadow-md`}
        >
          <div className={`${card.bgColor} p-3 rounded-xl flex items-center justify-center shrink-0`}>
            {card.icon}
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-400 block mb-0.5 uppercase tracking-wide">{card.title}</span>
            <span className="text-2xl font-bold font-mono text-slate-800 block line-clamp-1">{card.value}</span>
            <span className="text-[11px] text-slate-500 font-light block mt-1">{card.subtitle}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
