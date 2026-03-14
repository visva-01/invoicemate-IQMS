import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, NavLink, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { 
  LayoutDashboard, 
  Users, 
  FileText, 
  Settings as SettingsIcon,
  Menu,
  X,
  Zap
} from 'lucide-react';
import { useState } from 'react';
import { cn } from './utils/helpers';
import { useAppStore } from './stores/useAppStore';
import { v4 as uuidv4 } from 'uuid';

// Pages
import Dashboard from './pages/Dashboard';
import Clients from './pages/Clients';
import Documents from './pages/Documents';
import DocumentEditor from './pages/DocumentEditor';
import Settings from './pages/Settings';

function Sidebar() {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Documents', path: '/documents', icon: FileText },
    { name: 'Clients', path: '/clients', icon: Users },
    { name: 'Settings', path: '/settings', icon: SettingsIcon },
  ];

  return (
    <>
      {/* Mobile Toggle */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-white rounded-lg shadow-md border border-slate-200"
      >
        {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
      </button>

      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 transition-transform lg:translate-x-0",
        isOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="h-full flex flex-col p-6">
          <div className="flex items-center gap-3 mb-10 px-2">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-200">
              <Zap className="w-6 h-6 text-white fill-current" />
            </div>
            <span className="text-xl font-black text-slate-900 tracking-tight">IQMS</span>
          </div>

          <nav className="flex-grow space-y-1">
            {navItems.map((item) => (
              <NavLink
                key={item.name}
                to={item.path}
                onClick={() => setIsOpen(false)}
                className={({ isActive }) => cn(
                  "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all",
                  isActive 
                    ? "bg-indigo-50 text-indigo-600" 
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                )}
              >
                <item.icon className="w-5 h-5" />
                {item.name}
              </NavLink>
            ))}
          </nav>

          <div className="mt-auto p-4 bg-slate-50 rounded-2xl border border-slate-100">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Status</p>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
              <span className="text-sm font-medium text-slate-600">Local Storage Active</span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}

export default function App() {
  const { clients, documents, addClient, addDocument } = useAppStore();

  // Add sample data on first load
  useEffect(() => {
    if (clients.length === 0 && documents.length === 0) {
      const sampleClientId = uuidv4();
      addClient({
        id: sampleClientId,
        name: 'Acme Corp',
        email: 'billing@acme.com',
        phone: '+91 98765 43210',
        gstin: '36ABCDE1234F1Z5',
        address: '123 Business Park, Hitech City, Hyderabad, Telangana 500081'
      });

      addDocument({
        id: uuidv4(),
        type: 'quotation',
        number: 'QUO-2026-001',
        clientId: sampleClientId,
        date: new Date().toISOString().split('T')[0],
        items: [
          { id: uuidv4(), description: 'Web Development Services', quantity: 1, rate: 45000, amount: 45000 },
          { id: uuidv4(), description: 'Cloud Hosting (Annual)', quantity: 1, rate: 12000, amount: 12000 }
        ],
        subtotal: 57000,
        taxRate: 18,
        taxType: 'CGST_SGST',
        cgstAmount: 5130,
        sgstAmount: 5130,
        totalTax: 10260,
        grandTotal: 67260,
        amountPaid: 0,
        notes: 'Thank you for considering our services.',
        terms: 'Valid for 30 days.'
      });
    }
  }, []);

  return (
    <Router>
      <div className="min-h-screen bg-slate-50 flex">
        <Sidebar />
        <main className="flex-grow lg:ml-64 p-4 lg:p-8">
          <div className="max-w-7xl mx-auto">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/documents" element={<Documents />} />
              <Route path="/document/:id" element={<DocumentEditor />} />
              <Route path="/clients" element={<Clients />} />
              <Route path="/settings" element={<Settings />} />
            </Routes>
          </div>
        </main>
        <Toaster position="bottom-right" />
      </div>
    </Router>
  );
}
