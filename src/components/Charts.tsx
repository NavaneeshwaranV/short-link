import React, { useState } from 'react';
import { Monitor, Smartphone, Tablet, Globe, Check, Award, Compass } from 'lucide-react';

interface ChartDataPoint {
  name: string;
  value: number;
}

interface TimelinePoint {
  date: string;
  clicks: number;
}

interface ChartsProps {
  timeline: TimelinePoint[];
  browsers: ChartDataPoint[];
  devices: ChartDataPoint[];
  countries: ChartDataPoint[];
  cities: ChartDataPoint[];
}

export function Charts({ timeline, browsers, devices, countries, cities }: ChartsProps) {
  const [hoveredPoint, setHoveredPoint] = useState<TimelinePoint | null>(null);

  // Calculate overall metrics
  const totalClicksTimeline = timeline.reduce((sum, item) => sum + item.clicks, 0);

  // 1. Timeline Calculations for SVG Area Chart
  const maxClicks = Math.max(...timeline.map(t => t.clicks), 5);
  const chartHeight = 220;
  const chartWidth = 600;
  const paddingX = 40;
  const paddingY = 30;

  // Generate SVG path coordinates
  let svgPoints = '';
  let svgAreaPoints = '';
  
  if (timeline.length > 1) {
    const stepX = (chartWidth - paddingX * 2) / (timeline.length - 1);
    const scaleY = (chartHeight - paddingY * 2) / maxClicks;

    const coordinates = timeline.map((pt, i) => {
      const x = paddingX + i * stepX;
      const y = chartHeight - paddingY - (pt.clicks * scaleY);
      return { x, y, pt };
    });

    svgPoints = coordinates.map(c => `${c.x},${c.y}`).join(' ');
    svgAreaPoints = `${paddingX},${chartHeight - paddingY} ` + 
                    svgPoints + 
                    ` ${chartWidth - paddingX},${chartHeight - paddingY}`;
  }

  // Ring Chart Calculations (Donut Chart)
  const totalDeviceClicks = devices.reduce((sum, item) => sum + item.value, 0);
  let accumulatedAngle = 0;
  const radius = 50;
  const strokeWidth = 14;
  const circumference = 2 * Math.PI * radius;

  const deviceColorMap: Record<string, string> = {
    'Desktop': '#3b82f6', // blue-500
    'Mobile': '#10b981', // emerald-500
    'Tablet': '#f59e0b', // amber-500
    'Other': '#64748b'   // slate-500
  };

  const browserColorMap: Record<string, string> = {
    'Chrome': '#ea4335',
    'Firefox': '#ff9400',
    'Safari': '#00aec4',
    'Edge': '#0078d7',
    'Other': '#64748b'
  };

  const getPercentage = (val: number, total: number) => {
    if (!total) return 0;
    return Math.round((val / total) * 100);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" id="charts-container">
      {/* 1. Timeline Area Chart */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm" id="chart-timeline">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h3 className="font-semibold text-slate-800 text-base">Clicks Over Time</h3>
            <p className="text-xs text-slate-500">Timeline performance analytics of active redirection</p>
          </div>
          {hoveredPoint && (
            <div className="bg-slate-900 text-white text-xs px-2.5 py-1 rounded-md shadow-sm transition-all duration-150">
              <span className="font-mono">{hoveredPoint.date}</span>: <span className="font-bold">{hoveredPoint.clicks} clicks</span>
            </div>
          )}
        </div>

        <div className="relative w-full overflow-hidden" style={{ minHeight: `${chartHeight}px` }}>
          {timeline.length === 0 ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400">
              <span className="text-sm">No click events tracked yet</span>
              <span className="text-xs text-slate-400 mt-1">Visit your short link to populate this graph</span>
            </div>
          ) : timeline.length === 1 ? (
            <div className="h-[200px] flex flex-col justify-end items-center px-10 pb-4">
              <div 
                className="w-16 bg-blue-500 rounded-t-lg transition-all duration-300 relative group flex items-end justify-center"
                style={{ height: `${(timeline[0].clicks / maxClicks) * 150}px` }}
              >
                <span className="absolute -top-7 bg-slate-800 text-white font-mono text-xs px-2 py-0.5 rounded shadow-sm opacity-100">
                  {timeline[0].clicks} clicks
                </span>
              </div>
              <div className="border-t border-slate-200 w-full mt-2 pt-2 text-center text-xs text-slate-600 font-mono">
                {timeline[0].date}
              </div>
            </div>
          ) : (
            <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Grid Lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
                const y = paddingY + ratio * (chartHeight - paddingY * 2);
                const clickLabel = Math.round(maxClicks - ratio * maxClicks);
                return (
                  <g key={i} className="opacity-40">
                    <line 
                      x1={paddingX} 
                      y1={y} 
                      x2={chartWidth - paddingX} 
                      y2={y} 
                      stroke="#e2e8f0" 
                      strokeWidth="1" 
                      strokeDasharray="4,4"
                    />
                    <text x={paddingX - 10} y={y + 4} textAnchor="end" className="text-[10px] fill-slate-400 font-mono">
                      {clickLabel}
                    </text>
                  </g>
                );
              })}

              {/* Filled Area */}
              <polyline
                fill="url(#areaGradient)"
                points={svgAreaPoints}
              />

              {/* Outline Path */}
              <polyline
                fill="none"
                stroke="#3b82f6"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={svgPoints}
              />

              {/* Active Points */}
              {timeline.map((pt, i) => {
                const stepX = (chartWidth - paddingX * 2) / (timeline.length - 1);
                const scaleY = (chartHeight - paddingY * 2) / maxClicks;
                const xc = paddingX + i * stepX;
                const yc = chartHeight - paddingY - (pt.clicks * scaleY);

                return (
                  <circle
                    key={i}
                    cx={xc}
                    cy={yc}
                    r="4.5"
                    className="fill-white stroke-blue-500 stroke-2 hover:r-6 cursor-pointer transition-all duration-100"
                    onMouseEnter={() => setHoveredPoint(pt)}
                    onMouseLeave={() => setHoveredPoint(null)}
                  />
                );
              })}

              {/* X Axis Date labels */}
              {timeline.length > 0 && (
                <g className="opacity-80">
                  {/* First Date */}
                  <text x={paddingX} y={chartHeight - 10} textAnchor="start" className="text-[10px] fill-slate-500 font-mono">
                    {timeline[0].date}
                  </text>
                  {/* Middle Date if any */}
                  {timeline.length > 2 && (
                    <text x={chartWidth / 2} y={chartHeight - 10} textAnchor="middle" className="text-[10px] fill-slate-500 font-mono">
                      {timeline[Math.floor(timeline.length / 2)].date}
                    </text>
                  )}
                  {/* Last Date */}
                  <text x={chartWidth - paddingX} y={chartHeight - 10} textAnchor="end" className="text-[10px] fill-slate-500 font-mono">
                    {timeline[timeline.length - 1].date}
                  </text>
                </g>
              )}
            </svg>
          )}
        </div>
      </div>

      {/* 2. Device Distribution Ring Chart */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm" id="chart-devices">
        <h3 className="font-semibold text-slate-800 text-base mb-1">Device Performance</h3>
        <p className="text-xs text-slate-500 mb-4">Traffic classification by user hardware</p>

        {devices.length === 0 ? (
          <div className="h-[200px] flex flex-col items-center justify-center text-slate-400">
            <Smartphone className="w-8 h-8 mb-2 opacity-50" />
            <span className="text-xs">No hardware analytics logged yet</span>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row items-center justify-around gap-6 h-[200px]">
            {/* SVG Ring Donut */}
            <div className="relative w-36 h-36">
              <svg viewBox="0 0 120 120" className="w-full h-full transform -rotate-90">
                <circle cx="60" cy="60" r={radius} fill="transparent" stroke="#f1f5f9" strokeWidth={strokeWidth} />
                {devices.map((dev, i) => {
                  const pct = dev.value / totalDeviceClicks;
                  const strokeLength = pct * circumference;
                  const strokeOffset = circumference - strokeLength + accumulatedAngle;
                  accumulatedAngle -= strokeLength;

                  const color = deviceColorMap[dev.name] || '#94a3b8';

                  return (
                    <circle
                      key={i}
                      cx="60"
                      cy="60"
                      r={radius}
                      fill="transparent"
                      stroke={color}
                      strokeWidth={strokeWidth}
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeOffset}
                      strokeLinecap="round"
                    />
                  );
                })}
              </svg>
              {/* Inner Label */}
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xs text-slate-400 font-medium">Total</span>
                <span className="text-xl font-bold font-mono text-slate-800">{totalDeviceClicks}</span>
              </div>
            </div>

            {/* Legend Breakdown */}
            <div className="flex-1 space-y-2.5 max-w-xs w-full">
              {devices.map((dev, i) => {
                const color = deviceColorMap[dev.name] || '#94a3b8';
                const pct = getPercentage(dev.value, totalDeviceClicks);
                return (
                  <div key={i} className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 transition-colors duration-150">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: color }} />
                      <span className="text-xs font-semibold text-slate-700">{dev.name}</span>
                    </div>
                    <div className="text-right flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-slate-800">{dev.value}</span>
                      <span className="text-[10px] font-mono text-slate-400">({pct}%)</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 3. Browser Distribution Horizontal Progress Bars */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm" id="chart-browsers">
        <h3 className="font-semibold text-slate-800 text-base mb-1">Browsers Used</h3>
        <p className="text-xs text-slate-500 mb-4">Traffic mapped across leading browser clients</p>

        {browsers.length === 0 ? (
          <div className="h-[220px] flex flex-col items-center justify-center text-slate-400">
            <Compass className="w-8 h-8 mb-2 opacity-50" />
            <span className="text-xs">No web client metrics recorded</span>
          </div>
        ) : (
          <div className="space-y-4 max-h-[240px] overflow-y-auto pr-1">
            {browsers.map((browser, i) => {
              const totalBrowserClicks = browsers.reduce((sum, b) => sum + b.value, 0);
              const pct = getPercentage(browser.value, totalBrowserClicks);
              const color = browserColorMap[browser.name] || '#64748b';

              return (
                <div key={i} className="group">
                  <div className="flex justify-between items-center text-xs mb-1">
                    <span className="font-medium text-slate-700">{browser.name}</span>
                    <div className="font-mono text-slate-600 flex items-center gap-1.5">
                      <span className="font-bold text-slate-800">{browser.value} Clicks</span>
                      <span className="text-[10px] text-slate-400">({pct}%)</span>
                    </div>
                  </div>
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                    <div 
                      className="h-full rounded-full transition-all duration-500" 
                      style={{ 
                        width: `${pct}%`,
                        backgroundColor: color
                      }} 
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. Countries and Cities Analytics List */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm" id="chart-geography">
        <h3 className="font-semibold text-slate-800 text-base mb-1">Regions & Demographics</h3>
        <p className="text-xs text-slate-500 mb-4">Estimated request locations by geographic indicators</p>

        {countries.length === 0 ? (
          <div className="h-[220px] flex flex-col items-center justify-center text-slate-400">
            <Globe className="w-8 h-8 mb-2 opacity-50" />
            <span className="text-xs">No location telemetry compiled yet</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[240px] overflow-y-auto pr-1">
            {/* Countries Panel */}
            <div className="border border-slate-100 p-4 rounded-xl bg-slate-50/50">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2.5 flex items-center gap-1">
                <Globe className="w-3.5 h-3.5" /> Countries
              </h4>
              <div className="space-y-2">
                {countries.slice(0, 5).map((country, i) => {
                  const maxVal = Math.max(...countries.map(c => c.value));
                  const pct = maxVal ? (country.value / maxVal) * 100 : 0;
                  return (
                    <div key={i} className="text-xs">
                      <div className="flex justify-between font-medium text-slate-700 mb-0.5">
                        <span>{country.name}</span>
                        <span className="font-mono text-slate-800">{country.value}</span>
                      </div>
                      <div className="w-full bg-slate-200/50 h-1 rounded-full">
                        <div className="bg-blue-600 h-1 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Cities Panel */}
            <div className="border border-slate-100 p-4 rounded-xl bg-slate-50/50">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2.5 flex items-center gap-1">
                <Award className="w-3.5 h-3.5" /> Top Cities
              </h4>
              <div className="space-y-2">
                {cities.slice(0, 5).map((city, i) => {
                  const maxVal = Math.max(...cities.map(c => c.value));
                  const pct = maxVal ? (city.value / maxVal) * 100 : 0;
                  return (
                    <div key={i} className="text-xs">
                      <div className="flex justify-between font-medium text-slate-700 mb-0.5">
                        <span className="truncate max-w-[120px]">{city.name}</span>
                        <span className="font-mono text-slate-800">{city.value}</span>
                      </div>
                      <div className="w-full bg-slate-200/50 h-1 rounded-full">
                        <div className="bg-emerald-600 h-1 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
