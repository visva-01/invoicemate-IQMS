import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { BusinessSettings, Client, Document, DocumentType } from '../types';
import { format } from 'date-fns';

interface AppState {
  settings: BusinessSettings;
  clients: Client[];
  documents: Document[];
  
  // Actions
  updateSettings: (settings: BusinessSettings) => void;
  
  addClient: (client: Client) => void;
  updateClient: (client: Client) => void;
  deleteClient: (id: string) => void;
  
  addDocument: (doc: Document) => void;
  updateDocument: (doc: Document) => void;
  deleteDocument: (id: string) => void;
  
  getNextDocumentNumber: (type: DocumentType) => string;
}

const initialSettings: BusinessSettings = {
  businessName: 'My Awesome Business',
  gstin: '',
  address: '',
  phone: '',
  email: '',
  logoUrl: '',
  defaultTaxRate: 18,
  defaultTaxType: 'CGST_SGST',
};

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      settings: initialSettings,
      clients: [],
      documents: [],

      updateSettings: (settings) => set({ settings }),

      addClient: (client) => set((state) => ({ clients: [...state.clients, client] })),
      updateClient: (updatedClient) => set((state) => ({
        clients: state.clients.map((c) => (c.id === updatedClient.id ? updatedClient : c)),
      })),
      deleteClient: (id) => set((state) => ({
        clients: state.clients.filter((c) => c.id !== id),
      })),

      addDocument: (doc) => set((state) => ({ documents: [...state.documents, doc] })),
      updateDocument: (updatedDoc) => set((state) => ({
        documents: state.documents.map((d) => (d.id === updatedDoc.id ? updatedDoc : d)),
      })),
      deleteDocument: (id) => set((state) => ({
        documents: state.documents.filter((d) => d.id !== id),
      })),

      getNextDocumentNumber: (type) => {
        const year = new Date().getFullYear();
        const prefix = type === 'invoice' ? 'INV' : 'QUO';
        const typeDocs = get().documents.filter(
          (d) => d.type === type && d.date.startsWith(year.toString())
        );
        
        const lastNum = typeDocs.reduce((max, doc) => {
          const parts = doc.number.split('-');
          const num = parseInt(parts[parts.length - 1], 10);
          return num > max ? num : max;
        }, 0);

        return `${prefix}-${year}-${(lastNum + 1).toString().padStart(3, '0')}`;
      },
    }),
    {
      name: 'billflow-storage',
      storage: createJSONStorage(() => localStorage),
    }
  )
);
