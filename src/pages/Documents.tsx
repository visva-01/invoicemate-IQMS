import React, { useState } from 'react';
import { useAppStore } from '../stores/useAppStore';
import { Document, DocumentType } from '../types';
import { Plus, Search, FileText, Download, Trash2, Edit2, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import { format, isBefore, parseISO } from 'date-fns';
import { formatCurrency } from '../utils/helpers';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { generatePdf } from '../utils/generatePdf';

export default function Documents() {
  const { documents, deleteDocument, clients } = useAppStore();
  const [activeTab, setActiveTab] = useState<DocumentType>('invoice');
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  const filteredDocs = documents
    .filter(d => d.type === activeTab)
    .filter(d => {
      const client = clients.find(c => c.id === d.clientId);
      return (
        d.number.toLowerCase().includes(search.toLowerCase()) ||
        client?.name.toLowerCase().includes(search.toLowerCase())
      );
    })
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const getStatusBadge = (doc: Document) => {
    if (doc.type === 'quotation') return null;

    const isOverdue = doc.dueDate && isBefore(parseISO(doc.dueDate), new Date()) && doc.status !== 'paid';
    const status = isOverdue ? 'overdue' : doc.status;

    const styles = {
      draft: 'bg-slate-100 text-slate-600',
      sent: 'bg-blue-100 text-blue-600',
      pending: 'bg-amber-100 text-amber-600',
      paid: 'bg-emerald-100 text-emerald-600',
      overdue: 'bg-red-100 text-red-600',
      partial: 'bg-indigo-100 text-indigo-600',
    };

    const icons = {
      draft: <Clock className="w-3 h-3 mr-1" />,
      sent: <FileText className="w-3 h-3 mr-1" />,
      pending: <Clock className="w-3 h-3 mr-1" />,
      paid: <CheckCircle2 className="w-3 h-3 mr-1" />,
      overdue: <AlertCircle className="w-3 h-3 mr-1" />,
      partial: <Clock className="w-3 h-3 mr-1" />,
    };

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${styles[status as keyof typeof styles]}`}>
        {icons[status as keyof typeof icons]}
        {status}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-slate-900">Documents</h1>
        <div className="flex gap-2">
          <button
            onClick={() => navigate('/document/new?type=quotation')}
            className="inline-flex items-center px-4 py-2 border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Quotation
          </button>
          <button
            onClick={() => navigate('/document/new?type=invoice')}
            className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Invoice
          </button>
        </div>
      </div>

      <div className="flex border-b border-slate-200">
        <button
          onClick={() => setActiveTab('invoice')}
          className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'invoice' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Invoices
        </button>
        <button
          onClick={() => setActiveTab('quotation')}
          className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'quotation' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Quotations
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
        <input
          type="text"
          placeholder={`Search ${activeTab}s...`}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
        />
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 text-sm font-semibold text-slate-600">Number</th>
                <th className="px-6 py-4 text-sm font-semibold text-slate-600">Client</th>
                <th className="px-6 py-4 text-sm font-semibold text-slate-600">Date</th>
                <th className="px-6 py-4 text-sm font-semibold text-slate-600">Total</th>
                <th className="px-6 py-4 text-sm font-semibold text-slate-600">Status</th>
                <th className="px-6 py-4 text-sm font-semibold text-slate-600 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredDocs.map((doc) => {
                const client = clients.find(c => c.id === doc.clientId);
                return (
                  <tr key={doc.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 font-medium text-slate-900">{doc.number}</td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-slate-900">{client?.name || 'Unknown Client'}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-slate-900">{format(parseISO(doc.date), 'dd MMM yyyy')}</div>
                      {doc.dueDate && (
                        <div className="text-xs text-slate-500">Due: {format(parseISO(doc.dueDate), 'dd MMM yyyy')}</div>
                      )}
                    </td>
                    <td className="px-6 py-4 font-medium text-slate-900">
                      {formatCurrency(doc.grandTotal)}
                    </td>
                    <td className="px-6 py-4">
                      {getStatusBadge(doc)}
                    </td>
                    <td className="px-6 py-4 text-right space-x-1">
                      <button
                        onClick={() => navigate(`/document/${doc.id}`)}
                        className="p-2 text-slate-400 hover:text-indigo-600 transition-colors"
                        title="Edit"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm('Are you sure you want to delete this document?')) {
                            deleteDocument(doc.id);
                            toast.success('Document deleted');
                          }
                        }}
                        className="p-2 text-slate-400 hover:text-red-600 transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filteredDocs.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                    No {activeTab}s found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
