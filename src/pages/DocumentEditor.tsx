import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useAppStore } from '../stores/useAppStore';
import { Document, LineItem, DocumentType, Client } from '../types';
import { Plus, Trash2, Save, Download, ArrowLeft, UserPlus } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { format, parseISO } from 'date-fns';
import { calculateGST, formatCurrency } from '../utils/helpers';
import toast from 'react-hot-toast';
import { generatePdf } from '../utils/generatePdf';

export default function DocumentEditor() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { 
    documents, 
    clients, 
    settings, 
    addDocument, 
    updateDocument, 
    getNextDocumentNumber 
  } = useAppStore();

  const isNew = id === 'new';
  const docType = (searchParams.get('type') as DocumentType) || 'invoice';

  const [doc, setDoc] = useState<Document>(() => {
    if (!isNew) {
      const existing = documents.find(d => d.id === id);
      if (existing) return existing;
    }

    return {
      id: uuidv4(),
      type: docType,
      number: getNextDocumentNumber(docType),
      clientId: '',
      date: format(new Date(), 'yyyy-MM-dd'),
      dueDate: docType === 'invoice' ? format(new Date(Date.now() + 15 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd') : undefined,
      items: [{ id: uuidv4(), description: '', quantity: 1, rate: 0, amount: 0 }],
      subtotal: 0,
      taxRate: settings.defaultTaxRate,
      taxType: settings.defaultTaxType,
      totalTax: 0,
      grandTotal: 0,
      amountPaid: 0,
      status: docType === 'invoice' ? 'draft' : undefined,
      notes: '',
      terms: '',
    };
  });

  // Recalculate totals whenever items or tax settings change
  useEffect(() => {
    const subtotal = doc.items.reduce((sum, item) => sum + item.amount, 0);
    const { cgst, sgst, igst, totalTax } = calculateGST(subtotal, doc.taxRate, doc.taxType);
    const grandTotal = subtotal + totalTax;

    setDoc(prev => ({
      ...prev,
      subtotal,
      cgstAmount: cgst,
      sgstAmount: sgst,
      igstAmount: igst,
      totalTax,
      grandTotal,
    }));
  }, [doc.items, doc.taxRate, doc.taxType]);

  const handleAddItem = () => {
    setDoc(prev => ({
      ...prev,
      items: [...prev.items, { id: uuidv4(), description: '', quantity: 1, rate: 0, amount: 0 }]
    }));
  };

  const handleRemoveItem = (itemId: string) => {
    if (doc.items.length === 1) return;
    setDoc(prev => ({
      ...prev,
      items: prev.items.filter(item => item.id !== itemId)
    }));
  };

  const handleItemChange = (itemId: string, field: keyof LineItem, value: any) => {
    setDoc(prev => ({
      ...prev,
      items: prev.items.map(item => {
        if (item.id === itemId) {
          const updatedItem = { ...item, [field]: value };
          if (field === 'quantity' || field === 'rate') {
            updatedItem.amount = updatedItem.quantity * updatedItem.rate;
          }
          return updatedItem;
        }
        return item;
      })
    }));
  };

  const handleSave = () => {
    if (!doc.clientId) {
      toast.error('Please select a client');
      return;
    }
    if (doc.items.some(item => !item.description)) {
      toast.error('Please fill in all item descriptions');
      return;
    }

    if (isNew) {
      addDocument(doc);
      toast.success(`${doc.type} created successfully`);
    } else {
      updateDocument(doc);
      toast.success(`${doc.type} updated successfully`);
    }
    navigate('/documents');
  };

  const handleDownload = async () => {
    await generatePdf('pdf-content', `${doc.type}-${doc.number}`);
    toast.success('PDF generated successfully');
  };

  const selectedClient = clients.find(c => c.id === doc.clientId);

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-20">
      <div className="flex items-center justify-between">
        <button onClick={() => navigate('/documents')} className="flex items-center text-slate-500 hover:text-slate-900 transition-colors">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Documents
        </button>
        <div className="flex gap-3">
          <button onClick={handleDownload} className="inline-flex items-center px-4 py-2 border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors">
            <Download className="w-4 h-4 mr-2" />
            Download PDF
          </button>
          <button onClick={handleSave} className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors">
            <Save className="w-4 h-4 mr-2" />
            Save {doc.type}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {/* Main Editor Card */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 space-y-8">
            <div className="flex justify-between items-start">
              <div className="space-y-4 w-full max-w-xs">
                <label className="block text-sm font-medium text-slate-700">Select Client *</label>
                <select
                  value={doc.clientId}
                  onChange={(e) => setDoc({ ...doc, clientId: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                >
                  <option value="">Choose a client...</option>
                  {clients.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                {selectedClient && (
                  <div className="text-sm text-slate-500 space-y-1">
                    <p>{selectedClient.address}</p>
                    <p>{selectedClient.email}</p>
                    <p>GSTIN: {selectedClient.gstin || 'N/A'}</p>
                  </div>
                )}
                {!selectedClient && (
                  <button onClick={() => navigate('/clients')} className="text-sm text-indigo-600 hover:text-indigo-700 flex items-center">
                    <UserPlus className="w-4 h-4 mr-1" />
                    Add new client
                  </button>
                )}
              </div>
              <div className="text-right space-y-2">
                <h2 className="text-3xl font-bold text-slate-900 uppercase">{doc.type}</h2>
                <p className="text-slate-500 font-mono">#{doc.number}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Date</label>
                <input
                  type="date"
                  value={doc.date}
                  onChange={(e) => setDoc({ ...doc, date: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              {doc.type === 'invoice' && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Due Date</label>
                  <input
                    type="date"
                    value={doc.dueDate}
                    onChange={(e) => setDoc({ ...doc, dueDate: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
              )}
            </div>

            {/* Items Table */}
            <div className="space-y-4">
              <div className="grid grid-cols-12 gap-4 text-sm font-semibold text-slate-600 px-2">
                <div className="col-span-6">Description</div>
                <div className="col-span-2">Qty</div>
                <div className="col-span-2">Rate</div>
                <div className="col-span-2 text-right">Amount</div>
              </div>
              <div className="space-y-3">
                {doc.items.map((item) => (
                  <div key={item.id} className="grid grid-cols-12 gap-4 items-start group">
                    <div className="col-span-6 space-y-2">
                      <textarea
                        value={item.description}
                        onChange={(e) => handleItemChange(item.id, 'description', e.target.value)}
                        placeholder="Item description..."
                        rows={1}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
                      />
                      <input
                        type="text"
                        value={item.hsnSac || ''}
                        onChange={(e) => handleItemChange(item.id, 'hsnSac', e.target.value)}
                        placeholder="HSN/SAC"
                        className="w-full px-3 py-1 text-xs border border-slate-100 rounded focus:ring-1 focus:ring-indigo-500 outline-none"
                      />
                    </div>
                    <div className="col-span-2">
                      <input
                        type="number"
                        value={item.quantity}
                        onChange={(e) => handleItemChange(item.id, 'quantity', Number(e.target.value))}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                      />
                    </div>
                    <div className="col-span-2">
                      <input
                        type="number"
                        value={item.rate}
                        onChange={(e) => handleItemChange(item.id, 'rate', Number(e.target.value))}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                      />
                    </div>
                    <div className="col-span-2 flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-slate-900">{formatCurrency(item.amount)}</span>
                      <button
                        onClick={() => handleRemoveItem(item.id)}
                        className="p-1.5 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <button
                onClick={handleAddItem}
                className="flex items-center text-sm font-medium text-indigo-600 hover:text-indigo-700 transition-colors"
              >
                <Plus className="w-4 h-4 mr-1" />
                Add Item
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-8 border-t border-slate-100">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Notes</label>
                  <textarea
                    value={doc.notes}
                    onChange={(e) => setDoc({ ...doc, notes: e.target.value })}
                    rows={3}
                    className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Terms & Conditions</label>
                  <textarea
                    value={doc.terms}
                    onChange={(e) => setDoc({ ...doc, terms: e.target.value })}
                    rows={3}
                    className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
                  />
                </div>
              </div>
              <div className="bg-slate-50 rounded-xl p-6 space-y-3">
                <div className="flex justify-between text-sm text-slate-600">
                  <span>Subtotal</span>
                  <span>{formatCurrency(doc.subtotal)}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <select
                    value={doc.taxType}
                    onChange={(e) => setDoc({ ...doc, taxType: e.target.value as any })}
                    className="text-xs bg-transparent border-none focus:ring-0 p-0 text-slate-500"
                  >
                    <option value="CGST_SGST">CGST & SGST</option>
                    <option value="IGST">IGST</option>
                  </select>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      value={doc.taxRate}
                      onChange={(e) => setDoc({ ...doc, taxRate: Number(e.target.value) })}
                      className="w-12 text-right text-sm bg-transparent border-none focus:ring-0 p-0 font-medium"
                    />
                    <span className="text-sm text-slate-600">%</span>
                  </div>
                </div>
                {doc.taxType === 'CGST_SGST' ? (
                  <>
                    <div className="flex justify-between text-sm text-slate-600">
                      <span>CGST ({doc.taxRate / 2}%)</span>
                      <span>{formatCurrency(doc.cgstAmount || 0)}</span>
                    </div>
                    <div className="flex justify-between text-sm text-slate-600">
                      <span>SGST ({doc.taxRate / 2}%)</span>
                      <span>{formatCurrency(doc.sgstAmount || 0)}</span>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-between text-sm text-slate-600">
                    <span>IGST ({doc.taxRate}%)</span>
                    <span>{formatCurrency(doc.igstAmount || 0)}</span>
                  </div>
                )}
                <div className="pt-3 border-t border-slate-200 flex justify-between items-center">
                  <span className="text-lg font-bold text-slate-900">Total</span>
                  <span className="text-2xl font-bold text-indigo-600">{formatCurrency(doc.grandTotal)}</span>
                </div>
                {doc.type === 'invoice' && (
                  <div className="pt-3 space-y-2">
                    <div className="flex justify-between items-center">
                      <label className="text-sm text-slate-600">Amount Paid</label>
                      <input
                        type="number"
                        value={doc.amountPaid}
                        onChange={(e) => setDoc({ ...doc, amountPaid: Number(e.target.value) })}
                        className="w-24 text-right text-sm font-medium border border-slate-200 rounded px-2 py-1"
                      />
                    </div>
                    <div className="flex justify-between text-sm font-semibold text-slate-900">
                      <span>Balance Due</span>
                      <span>{formatCurrency(doc.grandTotal - doc.amountPaid)}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar Controls */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
            <h3 className="font-semibold text-slate-900">Document Status</h3>
            {doc.type === 'invoice' ? (
              <select
                value={doc.status}
                onChange={(e) => setDoc({ ...doc, status: e.target.value as any })}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
              >
                <option value="draft">Draft</option>
                <option value="sent">Sent</option>
                <option value="pending">Pending</option>
                <option value="paid">Paid</option>
                <option value="partial">Partial</option>
              </select>
            ) : (
              <p className="text-sm text-slate-500 italic">Quotations don't have payment status.</p>
            )}
          </div>

          <div className="bg-indigo-50 rounded-2xl p-6 border border-indigo-100">
            <h3 className="font-semibold text-indigo-900 mb-2">Pro Tip</h3>
            <p className="text-sm text-indigo-700 leading-relaxed">
              Make sure your business settings are up to date before generating the PDF. You can change them in the Settings tab.
            </p>
          </div>
        </div>
      </div>

      {/* Hidden PDF Content for Generation */}
      <div className="fixed -left-[9999px] top-0 pointer-events-none">
        <div id="pdf-content" className="p-12 bg-white w-[210mm] min-h-[297mm] text-slate-900 font-sans">
          <div className="flex justify-between items-start mb-12">
            <div className="flex gap-6 items-center">
              {settings.logoUrl && <img src={settings.logoUrl} alt="Logo" className="w-24 h-24 object-contain" />}
              <div className="space-y-1">
                <h1 className="text-2xl font-bold">{settings.businessName}</h1>
                <p className="text-sm whitespace-pre-line">{settings.address}</p>
                <p className="text-sm">GSTIN: {settings.gstin}</p>
              </div>
            </div>
            <div className="text-right">
              <h2 className="text-4xl font-black text-slate-200 uppercase mb-2">{doc.type}</h2>
              <p className="font-mono text-lg font-bold">#{doc.number}</p>
              <p className="text-sm text-slate-500">Date: {format(parseISO(doc.date), 'dd MMM yyyy')}</p>
              {doc.dueDate && <p className="text-sm text-slate-500">Due Date: {format(parseISO(doc.dueDate), 'dd MMM yyyy')}</p>}
            </div>
          </div>

          <div className="mb-12">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Bill To</h3>
            <div className="space-y-1">
              <p className="text-lg font-bold">{selectedClient?.name}</p>
              <p className="text-sm whitespace-pre-line">{selectedClient?.address}</p>
              <p className="text-sm">GSTIN: {selectedClient?.gstin || 'N/A'}</p>
              <p className="text-sm">Phone: {selectedClient?.phone}</p>
            </div>
          </div>

          <table className="w-full mb-12">
            <thead>
              <tr className="border-y-2 border-slate-900">
                <th className="py-3 text-left text-sm font-bold uppercase">Description</th>
                <th className="py-3 text-center text-sm font-bold uppercase">HSN/SAC</th>
                <th className="py-3 text-center text-sm font-bold uppercase">Qty</th>
                <th className="py-3 text-right text-sm font-bold uppercase">Rate</th>
                <th className="py-3 text-right text-sm font-bold uppercase">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {doc.items.map((item) => (
                <tr key={item.id}>
                  <td className="py-4 text-sm">{item.description}</td>
                  <td className="py-4 text-center text-sm">{item.hsnSac || '-'}</td>
                  <td className="py-4 text-center text-sm">{item.quantity}</td>
                  <td className="py-4 text-right text-sm">{formatCurrency(item.rate)}</td>
                  <td className="py-4 text-right text-sm font-medium">{formatCurrency(item.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex justify-end mb-12">
            <div className="w-full max-w-xs space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Subtotal</span>
                <span>{formatCurrency(doc.subtotal)}</span>
              </div>
              {doc.taxType === 'CGST_SGST' ? (
                <>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">CGST ({doc.taxRate / 2}%)</span>
                    <span>{formatCurrency(doc.cgstAmount || 0)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">SGST ({doc.taxRate / 2}%)</span>
                    <span>{formatCurrency(doc.sgstAmount || 0)}</span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">IGST ({doc.taxRate}%)</span>
                  <span>{formatCurrency(doc.igstAmount || 0)}</span>
                </div>
              )}
              <div className="flex justify-between items-center pt-4 border-t-2 border-slate-900">
                <span className="text-lg font-bold">Grand Total</span>
                <span className="text-xl font-bold">{formatCurrency(doc.grandTotal)}</span>
              </div>
              {doc.type === 'invoice' && (
                <>
                  <div className="flex justify-between text-sm pt-2">
                    <span className="text-slate-500">Amount Paid</span>
                    <span>{formatCurrency(doc.amountPaid)}</span>
                  </div>
                  <div className="flex justify-between text-sm font-bold">
                    <span>Balance Due</span>
                    <span>{formatCurrency(doc.grandTotal - doc.amountPaid)}</span>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-12 pt-12 border-t border-slate-100">
            <div className="space-y-4">
              {doc.notes && (
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">Notes</h4>
                  <p className="text-sm">{doc.notes}</p>
                </div>
              )}
              {doc.terms && (
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">Terms & Conditions</h4>
                  <p className="text-sm">{doc.terms}</p>
                </div>
              )}
            </div>
            <div className="space-y-4">
              {settings.bankDetails && (
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">Bank Details</h4>
                  <p className="text-sm whitespace-pre-line">{settings.bankDetails}</p>
                </div>
              )}
            </div>
          </div>

          <div className="mt-20 text-center text-xs text-slate-400 border-t border-slate-50 pt-8">
            <p>This is a computer generated document. No signature is required.</p>
            <p className="mt-1">Thank you for your business!</p>
          </div>
        </div>
      </div>
    </div>
  );
}
