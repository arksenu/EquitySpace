'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { 
  Search, 
  Plus, 
  DollarSign, 
  Briefcase, 
  CheckCircle, 
  BarChart3,
  Loader2, // For loading spinner
  AlertTriangle // For error
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  PieChart, 
  Pie, 
  Cell 
} from 'recharts';

// --- Type Definitions ---
type Workspace = {
  id: string;
  name: string;
  title: string;
  description: string | null;
  industry: string | null;
  meta: any; 
  sourced_companies: any; 
  sourced_chat: any; 
  created_at: string;
  updated_at: string;
};

// Embellished type for our dashboard
type Deal = Workspace & {
  status: string;
  value: number;
};

// --- Mock Data & Helpers ---

// Mock statuses and values to embellish the data
const MOCK_STATUSES = ['Sourcing', 'In Progress', 'Due Diligence', 'Complete', 'On Hold'];
const MOCK_VALUES = [1000000, 5000000, 10000000, 25000000, 50000000, 75000000, 100000000];
const PIE_COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#6B7280'];

// Simple hash to create consistent mock data from deal IDs
const simpleHash = (str: string): number => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0; 
  }
  return Math.abs(hash);
};

// Mock Supabase/Router functionality for this demo
const router = {
  push: (path: string) => console.log(`Navigating to: ${path}`),
};

/**
 * MOCKED: Fetches workspace data.
 * In a real app, this would be your Supabase call.
 */
async function getWorkspaces(): Promise<{ data: Workspace[] | null; error: Error | null }> {
  // Simulate network delay
  await new Promise(res => setTimeout(res, 1000));

  // Create rich mock data
  const mockData: Workspace[] = [
    { id: '1a2b3c4d', name: 'Project Alpha', title: 'Acquisition of AlphaCorp', description: 'Strategic acquisition in the AI space.', industry: 'Technology', meta: {}, sourced_companies: {}, sourced_chat: {}, created_at: '2024-01-15T09:30:00Z', updated_at: '2024-10-01T14:00:00Z' },
    { id: '2b3c4d5e', name: 'Project Beta', title: 'Healthcare Logistics Investment', description: 'Series B funding for innovative logistics.', industry: 'Healthcare', meta: {}, sourced_companies: {}, sourced_chat: {}, created_at: '2024-03-22T11:00:00Z', updated_at: '2024-09-28T10:00:00Z' },
    { id: '3c4d5e6f', name: 'Project Gamma', title: 'Retail Chain Expansion', description: 'Expanding retail footprint in emerging markets.', industry: 'Retail', meta: {}, sourced_companies: {}, sourced_chat: {}, created_at: '2024-02-10T14:00:00Z', updated_at: '2024-10-05T11:00:00Z' },
    { id: '4d5e6f7a', name: 'Project Delta', title: 'Fintech Platform Seed Round', description: 'Seed investment in a new payment processor.', industry: 'Finance', meta: {}, sourced_companies: {}, sourced_chat: {}, created_at: '2024-05-01T08:00:00Z', updated_at: '2024-09-25T16:30:00Z' },
    { id: '5e6f7a8b', name: 'Project Epsilon', title: 'Renewable Energy Bond', description: 'Green bond for solar farm development.', industry: 'Energy', meta: {}, sourced_companies: {}, sourced_chat: {}, created_at: '2023-11-05T12:00:00Z', updated_at: '2024-08-30T09:00:00Z' },
    { id: '6f7a8b9c', name: 'Project Zeta', title: 'Real Estate Portfolio', description: 'Acquiring commercial real estate assets.', industry: 'Real Estate', meta: {}, sourced_companies: {}, sourced_chat: {}, created_at: '2024-04-18T17:00:00Z', updated_at: '2024-10-02T18:00:00Z' },
    { id: '7a8b9c0d', name: 'Project Eta', title: 'AI Drug Discovery Platform', description: 'Leading Series A for biotech startup.', industry: 'Healthcare', meta: {}, sourced_companies: {}, sourced_chat: {}, created_at: '2024-06-07T10:00:00Z', updated_at: '2024-10-04T15:00:00Z' },
    { id: '8b9c0d1e', name: 'Project Theta', title: 'E-commerce Marketplace Rollup', description: 'Consolidating smaller e-commerce brands.', industry: 'Retail', meta: {}, sourced_companies: {}, sourced_chat: {}, created_at: '2023-12-20T13:45:00Z', updated_at: '2024-09-15T12:00:00Z' },
    { id: '9c0d1e2f', name: 'Project Iota', title: 'Cybersecurity SaaS Provider', description: 'Growth equity for B2B SaaS company.', industry: 'Technology', meta: {}, sourced_companies: {}, sourced_chat: {}, created_at: '2024-07-11T11:20:00Z', updated_at: '2024-10-01T09:10:00Z' },
    { id: '0d1e2f3a', name: 'Project Kappa', title: 'Quantum Computing Research', description: 'Early-stage venture bet on quantum.', industry: 'Technology', meta: {}, sourced_companies: {}, sourced_chat: {}, created_at: '2024-08-15T16:00:00Z', updated_at: '2024-09-30T13:00:00Z' },
  ];

  // To simulate an error, uncomment the following line:
  // return { data: null, error: new Error('Simulated Supabase connection error.') };

  return { data: mockData, error: null };
}


// --- Inline Loading Component ---
const InlineLoading = () => (
  <div className="min-h-screen w-full bg-gray-50 flex items-center justify-center">
    <div className="flex flex-col items-center gap-4">
      <Loader2 className="h-12 w-12 text-blue-600 animate-spin" />
      <p className="text-lg font-medium text-gray-700">Loading Workspaces...</p>
    </div>
  </div>
);

// --- Helper Components ---

// Formats large numbers into compact currency (e.g., $10M)
const formatValue = (value: number) => 
  new Intl.NumberFormat('en-US', { 
    style: 'currency', 
    currency: 'USD', 
    notation: 'compact' 
  }).format(value);

// Formats date strings (e.g., Oct 1, 2024)
const formatDate = (dateString: string) => 
  new Date(dateString).toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'short', 
    day: 'numeric' 
  });

// Renders a colored status badge
const StatusBadge = ({ status }: { status: string }) => {
  const statusColorMap: { [key: string]: string } = {
    'Complete': 'bg-green-100 text-green-800 border-green-200',
    'In Progress': 'bg-blue-100 text-blue-800 border-blue-200',
    'Due Diligence': 'bg-yellow-100 text-yellow-800 border-yellow-200',
    'Sourcing': 'bg-purple-100 text-purple-800 border-purple-200',
    'On Hold': 'bg-gray-100 text-gray-800 border-gray-200',
  };

  return (
    <span className={`px-3 py-1 rounded-full text-xs font-medium border ${statusColorMap[status] || statusColorMap['On Hold']}`}>
      {status}
    </span>
  );
};

// --- Main Page Component ---

export default function DealWorkspacePage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [workspaces, setWorkspaces] = useState<Deal[]>([]); // Use embellished 'Deal' type
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // --- Data Fetching Effect ---
  useEffect(() => {
    async function fetchWorkspaces() {
      setIsLoading(true);
      const { data, error } = await getWorkspaces();
      
      if (error) {
        setError(error.message);
      } else if (data) {
        // Embellish the data with mock status and value
        const embellishedData = data.map(deal => {
          const hash = simpleHash(deal.id);
          const status = MOCK_STATUSES[hash % MOCK_STATUSES.length];
          const value = MOCK_VALUES[hash % MOCK_VALUES.length];
          
          return {
            ...deal,
            status,
            value,
          };
        });
        setWorkspaces(embellishedData);
      }
      setIsLoading(false);
    }
    fetchWorkspaces();
  }, []); // Empty dependency array means this runs once on mount

  // --- Filter Logic ---
  const filteredDeals = useMemo(() => {
    const lowerCaseSearch = searchTerm.toLowerCase().trim();
    if (!lowerCaseSearch) {
      return workspaces;
    }
    return workspaces.filter(
      (deal) =>
        (deal.title && deal.title.toLowerCase().includes(lowerCaseSearch)) ||
        (deal.industry && deal.industry.toLowerCase().includes(lowerCaseSearch)) ||
        (deal.status && deal.status.toLowerCase().includes(lowerCaseSearch))
    );
  }, [searchTerm, workspaces]);

  // --- Dashboard Data Calculation ---
  const dashboardStats = useMemo(() => {
    const totalDeals = filteredDeals.length;
    const totalValue = filteredDeals.reduce((acc, deal) => acc + deal.value, 0);
    const completedDeals = filteredDeals.filter(d => d.status === 'Complete').length;
    const avgValue = totalDeals > 0 ? totalValue / totalDeals : 0;

    // Data for Bar Chart
    const industryCounts = filteredDeals.reduce((acc, deal) => {
      const industry = deal.industry || 'Other';
      acc[industry] = (acc[industry] || 0) + 1;
      return acc;
    }, {} as { [key: string]: number });

    const industryData = Object.keys(industryCounts)
      .map(name => ({ name, count: industryCounts[name] }))
      .sort((a, b) => b.count - a.count); // Sort bars

    // Data for Pie Chart
    const statusCounts = filteredDeals.reduce((acc, deal) => {
      acc[deal.status] = (acc[deal.status] || 0) + 1;
      return acc;
    }, {} as { [key: string]: number });

    const statusData = Object.keys(statusCounts).map(name => ({
      name,
      value: statusCounts[name],
    }));

    return {
      totalDeals,
      totalValue,
      completedDeals,
      avgValue,
      industryData,
      statusData,
    };
  }, [filteredDeals]);


  // --- Render Loading State ---
  if (isLoading) {
    return <InlineLoading />;
  }

  // --- Render Error State ---
  if (error) {
    return (
      <div className="min-h-screen w-full bg-gray-50 p-4 sm:p-8 md:p-12 flex items-center justify-center">
        <div className="w-full max-w-md rounded-2xl bg-white text-gray-900 border border-gray-200 shadow-lg">
          <div className="p-6 flex items-center gap-4">
            <AlertTriangle className="h-8 w-8 text-red-500" />
            <h2 className="text-xl font-light text-red-600">Error</h2>
          </div>
          <div className="p-6 pt-0">
            <p className="text-gray-700">Failed to load workspaces:</p>
            <div className="mt-2 font-mono text-sm text-red-800 bg-red-100 p-3 rounded-lg">
              {error}
            </div>
            <p className="mt-4 text-gray-500 text-sm">
              Please check your console and ensure your data source is available.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // --- Render Main Page ---
  return (
    <div className="min-h-screen w-full bg-gray-50 text-gray-900 p-4 sm:p-8">
      <div className="max-w-7xl mx-auto">
        
        <header className="flex flex-col md:flex-row justify-between items-center mb-8 gap-6">
          <h1 className="text-3xl font-light tracking-tight text-gray-900">
            Deal Dashboard
          </h1>
          
          <div className="flex w-full md:w-auto items-center gap-4">
            {/* Search Bar */}
            <div className="relative w-full md:w-72">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search deals..."
                className="pl-10 h-10 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm ring-offset-white file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-gray-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            {/* Create Button */}
            <button
              className="inline-flex items-center justify-center rounded-lg text-sm font-medium ring-offset-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 bg-blue-600 text-white hover:bg-blue-700 h-10 px-4 py-2 flex-shrink-0 shadow-sm"
              onClick={() => router.push('/deal-workspaces/create')}
            >
              <Plus className="mr-2 h-4 w-4" />
              Create Workspace
            </button>
          </div>
        </header>

        {/* --- KPI Cards --- */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <KpiCard
            title="Total Value"
            value={formatValue(dashboardStats.totalValue)}
            icon={<DollarSign className="h-6 w-6 text-green-600" />}
            iconBg="bg-green-100"
          />
          <KpiCard
            title="Total Deals"
            value={dashboardStats.totalDeals.toString()}
            icon={<Briefcase className="h-6 w-6 text-blue-600" />}
            iconBg="bg-blue-100"
          />
          <KpiCard
            title="Completed Deals"
            value={dashboardStats.completedDeals.toString()}
            icon={<CheckCircle className="h-6 w-6 text-purple-600" />}
            iconBg="bg-purple-100"
          />
          <KpiCard
            title="Avg. Deal Value"
            value={formatValue(dashboardStats.avgValue)}
            icon={<BarChart3 className="h-6 w-6 text-yellow-600" />}
            iconBg="bg-yellow-100"
          />
        </section>

        {/* --- Charts --- */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
            <h3 className="text-lg font-light text-gray-900 mb-4">Deals by Industry</h3>
            <div style={{ width: '100%', height: 300 }}>
              <ResponsiveContainer>
                <BarChart data={dashboardStats.industryData} margin={{ top: 5, right: 0, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis fontSize={12} tickLine={false} axisLine={false} tickFormatter={(val) => `${val}`} />
                  <Tooltip
                    cursor={{ fill: 'rgba(243, 244, 246, 0.5)' }}
                    contentStyle={{ backgroundColor: 'white', borderRadius: '8px', borderColor: '#e5e7eb', padding: '8px 12px' }} 
                  />
                  <Bar dataKey="count" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="lg:col-span-1 bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
            <h3 className="text-lg font-light text-gray-900 mb-4">Deal Status</h3>
            <div style={{ width: '100%', height: 300 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={dashboardStats.statusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    fill="#8884d8"
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {dashboardStats.statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: 'white', borderRadius: '8px', borderColor: '#e5e7eb', padding: '8px 12px' }}
                  />
                  <Legend iconType="circle" iconSize={10} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        {/* --- Deals Table --- */}
        <main>
          <h2 className="text-xl font-light text-gray-900 mb-4">All Deals</h2>
          {filteredDeals.length > 0 ? (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Title</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Industry</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Value</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Last Updated</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredDeals.map((deal) => (
                    <tr 
                      key={deal.id} 
                      className="hover:bg-gray-50 transition-colors cursor-pointer"
                      onClick={() => router.push(`/deal-workspaces/${deal.id}`)}
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{deal.title}</div>
                        <div className="text-sm text-gray-500 truncate max-w-xs">{deal.description}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{deal.industry}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <StatusBadge status={deal.status} />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{formatValue(deal.value)}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatDate(deal.updated_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            // Empty state
            <div className="text-center py-20 bg-white rounded-2xl border border-gray-200 shadow-sm">
              <h3 className="text-lg font-medium text-gray-900">
                {workspaces.length === 0 ? "No Workspaces Found" : "No Deals Found"}
              </h3>
              <p className="text-gray-500 mt-2">
                {workspaces.length === 0
                  ? "There are no workspaces in your database."
                  : `Your search for "${searchTerm}" did not match any deals.`}
              </p>
            </div>
          )}
        </main>
        
      </div>
    </div>
  );
}

// --- KPI Card Component ---
const KpiCard = ({ title, value, icon, iconBg }: { title: string, value: string, icon: React.ReactNode, iconBg: string }) => (
  <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex items-center gap-5">
    <div className={`flex-shrink-0 p-4 rounded-full ${iconBg}`}>
      {icon}
    </div>
    <div>
      <p className="text-sm font-medium text-gray-500">{title}</p>
      <p className="text-3xl font-light text-gray-900">{value}</p>
    </div>
  </div>
);
