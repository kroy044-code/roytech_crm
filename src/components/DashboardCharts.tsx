import React, { useState } from 'react';
import { Award, TrendingUp, CheckCircle, PieChart, Users, DollarSign } from 'lucide-react';
import { Lead, LoanType } from '../types';

interface ChartProps {
  leads: Lead[];
}

export const DashboardCharts: React.FC<ChartProps> = ({ leads }) => {
  const [activeSegment, setActiveSegment] = useState<number | null>(null);
  const [hoveredBar, setHoveredBar] = useState<string | null>(null);

  // 1. Calculate Loan Type Distribution
  const loanTypeMap: Record<LoanType, { count: number; amount: number; color: string }> = {
    'Home Loan': { count: 0, amount: 0, color: 'bg-blue-500 text-blue-500 hover:bg-blue-600' },
    'Loan Against Property': { count: 0, amount: 0, color: 'bg-amber-500 text-amber-500 hover:bg-amber-600' },
    'Business Loan': { count: 0, amount: 0, color: 'bg-emerald-500 text-emerald-500 hover:bg-emerald-600' },
    'Personal Loan': { count: 0, amount: 0, color: 'bg-teal-500 text-teal-500 hover:bg-teal-600' },
    'Other': { count: 0, amount: 0, color: 'bg-slate-400 text-slate-400 hover:bg-slate-500' }
  };

  leads.forEach(lead => {
    if (loanTypeMap[lead.loanType]) {
      loanTypeMap[lead.loanType].count += 1;
      loanTypeMap[lead.loanType].amount += lead.amount;
    }
  });

  const totalAmount = Object.values(loanTypeMap).reduce((sum, item) => sum + item.amount, 0);
  const totalCount = leads.length || 1;

  // Pie chart segment values
  const pieSegments = Object.entries(loanTypeMap).map(([type, value], index) => {
    const percentage = value.count / totalCount;
    const amountPercent = totalAmount ? (value.amount / totalAmount) : 0;
    return {
      type: type as LoanType,
      count: value.count,
      amount: value.amount,
      percentage,
      amountPercent,
      color: value.color,
      index
    };
  }).filter(seg => seg.count > 0);

  // 2. Sourcing performance by active agent
  const agentPerformanceMap: Record<string, { name: string; sourced: number; disbursed: number; approved: number; rejected: number; commission: number }> = {};
  leads.forEach(lead => {
    const agent = lead.agentName;
    if (!agentPerformanceMap[agent]) {
      agentPerformanceMap[agent] = { name: agent, sourced: 0, disbursed: 0, approved: 0, rejected: 0, commission: 0 };
    }
    agentPerformanceMap[agent].sourced += 1;
    if (lead.status === 'Disbursed') {
      agentPerformanceMap[agent].disbursed += lead.amount;
      agentPerformanceMap[agent].commission += lead.commissionEarned || 0;
    }
    if (lead.status === 'Approved' || lead.status === 'Disbursed') {
       agentPerformanceMap[agent].approved += 1;
    } else if (lead.status === 'Rejected') {
       agentPerformanceMap[agent].rejected += 1;
    }
  });

  const agentDataArray = Object.values(agentPerformanceMap);
  const maxAgentDisbursed = Math.max(...agentDataArray.map(a => a.disbursed), 1000000);

  // 3. Status Workflow Distribution
  const statusCounts = {
    'New Lead': 0,
    'Contacted': 0,
    'Documents Pending': 0,
    'Under Verification': 0,
    'Approved': 0,
    'Rejected': 0,
    'Disbursed': 0,
  };

  leads.forEach(l => {
    if (statusCounts[l.status] !== undefined) {
      statusCounts[l.status]++;
    }
  });

  const statusColors: Record<string, string> = {
    'New Lead': '#3b82f6', // blue
    'Contacted': '#8b5cf6', // purple
    'Documents Pending': '#f59e0b', // amber
    'Under Verification': '#ec4899', // pink
    'Approved': '#10b981', // emerald
    'Rejected': '#ef4444', // red
    'Disbursed': '#06b6d4', // cyan
  };

  const maxStatusCount = Math.max(...Object.values(statusCounts), 1);

  // SVG Pie calculations
  let accumulatedAngle = 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* 1. Loan Distribution Donut Chart */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 md:p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-blue-500 animate-pulse"></div>
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 tracking-tight">Loan Type Share & Volume</h3>
          </div>
          <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500 flex items-center gap-1">
            <PieChart className="w-3.5 h-3.5" /> Total: {leads.length} Leads
          </span>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-6 py-2">
          {/* SVG Donut */}
          <div className="relative w-40 h-40 flex-shrink-0">
            {pieSegments.length === 0 ? (
              <div className="absolute inset-0 flex items-center justify-center text-xs text-slate-400">
                No active data
              </div>
            ) : (
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                {pieSegments.map((seg, i) => {
                  const percentageAngle = seg.percentage * 360;
                  const strokeDash = `${seg.percentage * 100} ${100 - seg.percentage * 100}`;
                  const strokeOffset = 100 - accumulatedAngle;
                  accumulatedAngle += seg.percentage * 100;

                  // Hex colors linked to tailwind palette
                  let fillHex = '#3b82f6'; // blue
                  if (seg.type === 'Loan Against Property') fillHex = '#f59e0b';
                  if (seg.type === 'Business Loan') fillHex = '#10b981';
                  if (seg.type === 'Personal Loan') fillHex = '#14b8a6';
                  if (seg.type === 'Other') fillHex = '#94a3b8';

                  const isSegmentActive = activeSegment === i;

                  return (
                    <circle
                      key={seg.type}
                      cx="50"
                      cy="50"
                      r="40"
                      fill="transparent"
                      stroke={fillHex}
                      strokeWidth={isSegmentActive ? "11" : "8"}
                      strokeDasharray={strokeDash}
                      strokeDashoffset={strokeOffset}
                      className="cursor-pointer transition-all duration-300 hover:opacity-90"
                      onClick={() => setActiveSegment(isSegmentActive ? null : i)}
                      onMouseEnter={() => setActiveSegment(i)}
                      onMouseLeave={() => setActiveSegment(null)}
                    />
                  );
                })}
                <circle cx="50" cy="50" r="30" className="fill-white dark:fill-slate-900" />
              </svg>
            )}

            {/* Inner text values */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-xl font-bold text-slate-800 dark:text-slate-100">
                {activeSegment !== null && pieSegments[activeSegment]
                  ? pieSegments[activeSegment].count
                  : leads.length}
              </span>
              <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-400 dark:text-slate-500">
                {activeSegment !== null && pieSegments[activeSegment]
                  ? pieSegments[activeSegment].type.split(' ')[0]
                  : 'Total Files'}
              </span>
            </div>
          </div>

          {/* Donut Legends */}
          <div className="flex-1 w-full space-y-2.5">
            {Object.keys(loanTypeMap).map((type) => {
              const item = loanTypeMap[type as LoanType];
              const pct = leads.length ? (item.count / leads.length) * 100 : 0;
              const activeIdx = pieSegments.findIndex(s => s.type === type);
              const isActive = activeSegment === activeIdx;

              return (
                <div 
                  key={type}
                  className={`flex items-center justify-between p-1.5 rounded-lg transition-colors cursor-pointer ${
                    isActive ? 'bg-slate-50 dark:bg-slate-800/50 scale-[1.01]' : 'hover:bg-slate-50/50 dark:hover:bg-slate-800/20'
                  }`}
                  onMouseEnter={() => activeIdx !== -1 && setActiveSegment(activeIdx)}
                  onMouseLeave={() => setActiveSegment(null)}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`h-3 w-3 rounded-xs flex-shrink-0 ${item.color.split(' ')[0]}`}></span>
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate">{type}</span>
                  </div>
                  <div className="flex items-center gap-3 text-right">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">{item.count}</span>
                    <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500 w-10">
                      {pct.toFixed(0)}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Data Snapshot */}
        {activeSegment !== null && pieSegments[activeSegment] && (
          <div className="mt-3 p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800 animate-fadeIn flex justify-between items-center">
            <div>
              <p className="text-[10px] uppercase font-semibold tracking-wider text-slate-400 dark:text-slate-500">Selected Segment</p>
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">{pieSegments[activeSegment].type}</h4>
            </div>
            <div className="text-right">
              <p className="text-[10px] uppercase font-semibold tracking-wider text-slate-400 dark:text-slate-500">Volume</p>
              <h4 className="text-xs font-bold font-mono text-emerald-600 dark:text-emerald-400">
                ₹{(pieSegments[activeSegment].amount / 100000).toFixed(1)} L
              </h4>
            </div>
          </div>
        )}
      </div>

      {/* 2. Employee Sourcing Volume Bar Chart */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 md:p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></div>
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 tracking-tight">Agent Sourcing & Commission Performance</h3>
          </div>
          <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" /> High Achievers
          </span>
        </div>

        <div className="space-y-4 py-1">
          {agentDataArray.length === 0 ? (
            <div className="text-center py-10 text-xs text-slate-400 dark:text-slate-500">No active agent disbursements tracked yet.</div>
          ) : (
            agentDataArray.map((agent) => {
              const percentage = (agent.disbursed / maxAgentDisbursed) * 100;
              const isHovered = hoveredBar === agent.name;

              return (
                <div 
                  key={agent.name} 
                  className="space-y-2"
                  onMouseEnter={() => setHoveredBar(agent.name)}
                  onMouseLeave={() => setHoveredBar(null)}
                >
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">{agent.name}</span>
                      <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-500 px-1.5 py-0.2 rounded-full">
                        {agent.sourced} leads
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-100 font-mono">
                        ₹{(agent.disbursed / 100000).toFixed(1)} Lakhs
                      </span>
                      <span className="text-[10px] font-mono text-amber-600 dark:text-amber-400 ml-2">
                        (₹{agent.commission.toLocaleString('en-IN')})
                      </span>
                    </div>
                  </div>

                  {/* Progress Line */}
                  <div className="h-2.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden relative">
                    <div 
                      className={`h-full bg-gradient-to-r from-emerald-500 to-teal-400 dark:from-emerald-600 dark:to-teal-500 rounded-full transition-all duration-700`}
                      style={{ width: `${Math.max(percentage, 3)}%` }}
                    />
                  </div>

                  {/* Micro breakdown indicators */}
                  {isHovered && (
                    <div className="flex items-center gap-4 text-[10px] text-slate-400 dark:text-slate-500 animate-slideUp font-mono">
                      <span className="flex items-center gap-1">
                        <CheckCircle className="w-3 h-3 text-emerald-500" /> Approved/Disbursed: {agent.approved}
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-red-400"></span> Rejected: {agent.rejected}
                      </span>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800 flex justify-between text-[11px] text-slate-400 dark:text-slate-500">
          <span>* Sourced leads and closing ratios.</span>
          <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">Commission amounts shown in gold</span>
        </div>
      </div>

      {/* 3. In-Depth Workflow Pipeline Funnel */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 md:p-6 shadow-xs lg:col-span-2">
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 tracking-tight mb-4 flex items-center gap-2">
          <Users className="w-4 h-4 text-blue-500" /> Active Lead status Pipeline Sourcing Workflow
        </h3>

        {/* Lead Pipeline Funnel Progress Lines */}
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
          {Object.entries(statusCounts).map(([status, count]) => {
            const pctHeight = (count / maxStatusCount) * 100;
            const statusColor = statusColors[status];

            return (
              <div 
                key={status} 
                className="bg-slate-50 dark:bg-slate-800/30 rounded-xl p-3 border border-slate-100/50 dark:border-slate-800/40 relative flex flex-col justify-between overflow-hidden"
              >
                {/* Visual bar backing */}
                <div 
                  className="absolute bottom-0 left-0 right-0 transition-all duration-500 opacity-10"
                  style={{ 
                    height: `${Math.max(pctHeight, 5)}%`, 
                    backgroundColor: statusColor 
                  }}
                />

                <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest leading-tight block truncate">
                  {status.replace('Documents ', 'Docs ')}
                </span>

                <div className="mt-4 flex items-baseline gap-1.5 relative z-10">
                  <span className="text-2xl font-black font-mono text-slate-800 dark:text-slate-100">
                    {count}
                  </span>
                  <span className="text-[10px] text-slate-400">files</span>
                </div>

                {/* Left side indicator accent */}
                <div 
                  className="absolute top-0 bottom-0 left-0 w-1" 
                  style={{ backgroundColor: statusColor }}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
