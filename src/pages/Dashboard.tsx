import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../stores/useAppStore';
import { FileText, Users, Settings as SettingsIcon, LayoutDashboard, TrendingUp, Clock, CheckCircle2, Plus } from 'lucide-react';
import { formatCurrency } from '../utils/helpers';
import { format, subDays, isAfter } from 'date-fns';

export default function Dashboard() {
  const { documents, clients } = useAppStore();
  const navigate = useNavigate();

  const totalInvoiced = documents
    .filter(d => d.type === 'invoice')
    .reduce((sum, d) => sum + d.grandTotal, 0);

  const totalPaid = documents
    .filter(d => d.type === 'invoice' && d.status === 'paid')
    .reduce((sum, d) => sum + d.grandTotal, 0);

  const pendingAmount = totalInvoiced - totalPaid;

  const recentDocs = [...documents]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);

  const stats = [
    { label: 'Total Invoiced', value: formatCurrency(totalInvoiced), icon: TrendingUp, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Total Paid', value: formatCurrency(totalPaid), icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: 'Pending Payment', value: formatCurrency(pendingAmount), icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
    { label: 'Total Clients', value: clients.length, icon: Users, color: 'text-indigo-600', bg: 'bg-indigo-50' },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-500">Welcome back! Here's what's happening with your business.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className={`p-2 rounded-lg ${stat.bg}`}>
                <stat.icon className={`w-6 h-6 ${stat.color}`} />
              </div>
            </div>
            <div className="text-2xl font-bold text-slate-900">{stat.value}</div>
            <div className="text-sm text-slate-500">{stat.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-bold text-slate-900">Recent Documents</h3>
            <button 
              onClick={() => navigate('/documents')}
              className="text-sm text-indigo-600 font-medium hover:text-indigo-700"
            >
              View All
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {recentDocs.map((doc) => (
              <div key={doc.id} className="px-6 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                <div className="flex items-center gap-4">
                  <div className={`p-2 rounded-lg ${doc.type === 'invoice' ? 'bg-blue-50 text-blue-600' : 'bg-purple-50 text-purple-600'}`}>
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-medium text-slate-900">{doc.number}</div>
                    <div className="text-xs text-slate-500 uppercase">{doc.type}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-slate-900">{formatCurrency(doc.grandTotal)}</div>
                  <div className="text-xs text-slate-500">{format(new Date(doc.date), 'dd MMM yyyy')}</div>
                </div>
              </div>
            ))}
            {recentDocs.length === 0 && (
              <div className="px-6 py-12 text-center text-slate-400 text-sm">
                No documents created yet.
              </div>
            )}
          </div>
        </div>

        <div className="bg-indigo-600 rounded-2xl p-8 text-white relative overflow-hidden shadow-xl shadow-indigo-200">
          <div className="relative z-10 space-y-6">
            <h3 className="text-2xl font-bold">Ready to grow?</h3>
            <p className="text-indigo-100 max-w-xs">
              Create professional invoices and quotations in seconds. All your data is stored securely in your browser.
            </p>
            <div className="flex gap-3">
              <button 
                onClick={() => navigate('/document/new?type=invoice')}
                className="px-6 py-2 bg-white text-indigo-600 font-bold rounded-xl hover:bg-indigo-50 transition-colors flex items-center"
              >
                <Plus className="w-4 h-4 mr-2" />
                New Invoice
              </button>
              <button 
                onClick={() => navigate('/document/new?type=quotation')}
                className="px-6 py-2 bg-indigo-500 text-white font-bold rounded-xl hover:bg-indigo-400 transition-colors"
              >
                New Quotation
              </button>
            </div>
          </div>
          <div className="absolute top-0 right-0 -translate-y-1/4 translate-x-1/4 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 right-0 translate-y-1/4 translate-x-1/4 w-48 h-48 bg-indigo-400/20 rounded-full blur-2xl"></div>
        </div>
      </div>
    </div>
  );
}
