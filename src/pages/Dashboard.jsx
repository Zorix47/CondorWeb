import React, { useEffect, useState, useMemo } from "react";
import { db } from "../firebase";
import { doc, collection, onSnapshot } from "firebase/firestore";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend as RechartsLegend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { 
  LuLayoutDashboard, 
  LuClipboardList, 
  LuCheckCircle, 
  LuXCircle, 
  LuCalendar, 
  LuChartBar, 
  LuPieChart 
} from "react-icons/lu";

// Shared colors for charts
const COLORS = ["#60a5fa", "#34d399", "#f87171"]; // Blue, Green, Red

// --- Reusable Widget Components ---

/**
 * A reusable container for all dashboard widgets
 */
const WidgetContainer = ({ children, className = "" }) => (
  <div 
    className={`bg-neutral-900/60 backdrop-blur-md border border-neutral-800 rounded-2xl p-6 shadow-xl ${className}`}
  >
    {children}
  </div>
);

/**
 * A reusable title component for widgets
 */
const WidgetTitle = ({ title, icon }) => (
  <div className="flex items-center gap-3 mb-6">
    {icon}
    <h2 className="text-xl font-semibold text-white">{title}</h2>
  </div>
);

/**
 * A reusable KPI card
 */
const KPIWidget = ({ title, value, icon, color, description }) => (
  <WidgetContainer className="transition-all duration-300 hover:bg-neutral-800/80 hover:-translate-y-1">
    <div className="flex justify-between items-start mb-2">
      <span className="text-sm font-medium text-neutral-400">{title}</span>
      {icon}
    </div>
    <p className={`text-4xl font-bold ${color}`}>{value.toLocaleString()}</p>
    {description && <p className="text-xs text-neutral-500 mt-1">{description}</p>}
  </WidgetContainer>
);

// --- Styled Chart Components ---

/**
 * A styled Tooltip for dark mode
 */
const StyledTooltip = (props) => {
  if (props.active && props.payload && props.payload.length) {
    return (
      <div className="bg-neutral-900 border border-neutral-700 rounded-lg p-3 shadow-lg">
        <p className="text-sm font-semibold text-white mb-1">{props.label}</p>
        {props.payload.map((entry, index) => (
          <p key={`item-${index}`} style={{ color: entry.color }} className="text-xs">
            {`${entry.name}: ${entry.value.toLocaleString()}`}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

/**
 * A styled Legend for dark mode
 */
const StyledLegend = (props) => {
  const { payload } = props;
  return (
    <div className="flex justify-center gap-4 mt-4">
      {payload.map((entry, index) => (
        <div key={`legend-${index}`} className="flex items-center gap-1.5">
          <div style={{ width: 10, height: 10, backgroundColor: entry.color, borderRadius: '50%' }} />
          <span className="text-xs text-neutral-300">{entry.value}</span>
        </div>
      ))}
    </div>
  );
};


// --- Main Dashboard Component ---

function Dashboard() {
  const [articlePlans, setArticlePlans] = useState([]);
  const [realizations, setRealizations] = useState([]);
  const [qualityAnalytics, setQualityAnalytics] = useState({});
  const [totals, setTotals] = useState({ planned: 0, realized: 0, rejected: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0]);

  // --- Data Fetching Hooks (Unchanged) ---
  useEffect(() => {
    setLoading(true);
    const plansRef = doc(db, "ProductionPlans", selectedDate);
    const unsubscribePlans = onSnapshot(plansRef, (plansSnap) => {
      if (!plansSnap.exists()) {
        setError("⚠️ No production plans found for this date.");
        setArticlePlans([]);
        setLoading(false);
        return;
      }
      setArticlePlans(plansSnap.data().articlePlans || []);
      setError(null);
      setLoading(false);
    });
    return () => unsubscribePlans();
  }, [selectedDate]);

  useEffect(() => {
    const realizationsRef = collection(db, "DailyRealizations");
    const unsubscribeRealizations = onSnapshot(realizationsRef, (snapshot) => {
      setRealizations(snapshot.docs);
    });
    return () => unsubscribeRealizations();
  }, []);

  useEffect(() => {
    const analyticsRef = doc(db, "DailyQualityAnalytics", selectedDate);
    const unsubscribeAnalytics = onSnapshot(analyticsRef, (snap) => {
      if (snap.exists()) {
        setQualityAnalytics(snap.data().articleTotals || {});
      } else {
        setQualityAnalytics({});
      }
    });
    return () => unsubscribeAnalytics();
  }, [selectedDate]);

  // --- Data Processing (Unchanged) ---
  const mergedData = useMemo(() => {
    let totalPlanned = 0;
    let totalRealized = 0;
    let totalRejected = 0;

    const data = articlePlans.map((plan) => {
      const docId = `${plan.articleCode}_${selectedDate}`;
      const realizationDoc = realizations.find((d) => d.id === docId);
      const qualityDoc = qualityAnalytics[plan.articleCode] || {};

      const realized = realizationDoc?.data()?.totalRealizedQuantity || 0;
      const rejected = qualityDoc.rejected || 0;

      totalPlanned += plan.plannedQuantity || 0;
      totalRealized += realized;
      totalRejected += rejected;

      return {
        articleName: plan.articleName,
        planned: plan.plannedQuantity || 0,
        realized,
        rejected,
      };
    });

    setTotals({ planned: totalPlanned, realized: totalRealized, rejected: totalRejected });
    return data;
  }, [articlePlans, realizations, qualityAnalytics, selectedDate]);

  const donutData = [
    { name: "Planned", value: totals.planned },
    { name: "Realized", value: totals.realized },
    { name: "Rejected", value: totals.rejected },
  ];

  // --- New Derived State for Center Label ---
  const realizationPercent = useMemo(() => {
    if (totals.planned === 0) return 0;
    return (totals.realized / totals.planned) * 100;
  }, [totals.planned, totals.realized]);


  // --- Loading and Error States ---
  if (loading) return (
    <div className="flex items-center justify-center min-h-screen bg-neutral-950 text-cyan-400 text-xl font-semibold">
      <svg className="animate-spin -ml-1 mr-3 h-6 w-6 text-cyan-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
      </svg>
      Loading Production Data...
    </div>
  );
  
  if (error && mergedData.length === 0) return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-neutral-950 text-red-500 text-xl p-8">
      <h1 className="text-2xl font-bold mb-4">Production Dashboard</h1>
       <div className="relative mb-6">
        <LuCalendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="bg-neutral-800 border border-neutral-700 text-gray-200 rounded-lg py-2 pl-10 pr-4 focus:outline-none focus:ring-2 focus:ring-cyan-500"
        />
      </div>
      <p className="text-xl font-medium">{error}</p>
      <p className="text-neutral-500 text-sm mt-2">Please select another date.</p>
    </div>
  );

  // --- Render JSX ---
  return (
    <div className="min-h-screen bg-neutral-950 text-gray-200 p-6 lg:p-10">
      
      {/* --- Header --- */}
      <header className="flex flex-col sm:flex-row justify-between items-center mb-8">
        <div className="flex items-center gap-3 mb-4 sm:mb-0">
          <LuLayoutDashboard className="text-cyan-400" size={32} />
          <h1 className="text-3xl font-bold text-white">
            Production Dashboard
          </h1>
        </div>
        <div className="relative">
          <LuCalendar className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="bg-neutral-800 border border-neutral-700 text-gray-200 rounded-lg py-2.5 pl-10 pr-4 focus:outline-none focus:ring-2 focus:ring-cyan-500"
          />
        </div>
      </header>

      {/* --- KPI Grid --- */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <KPIWidget
          title="Total Planned"
          value={totals.planned}
          icon={<LuClipboardList className="text-blue-400" size={28} />}
          color="text-blue-400"
          description="Total units scheduled"
        />
        <KPIWidget
          title="Total Realized"
          value={totals.realized}
          icon={<LuCheckCircle className="text-green-400" size={28} />}
          color="text-green-400"
          description="Total units successfully produced"
        />
        <KPIWidget
          title="Total Rejected"
          value={totals.rejected}
          icon={<LuXCircle className="text-red-400" size={28} />}
          color="text-red-400"
          description="Total units failing quality control"
        />
      </div>

      {/* --- Main Chart Area --- */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* --- Bar Chart (Main) --- */}
        <WidgetContainer className="lg:col-span-2">
          <WidgetTitle 
  title="Articles Performance" 
  icon={<LuChartBar size={24} className="text-neutral-400" />} 
/>
          {mergedData.length === 0 ? (
            <div className="flex items-center justify-center h-full min-h-[400px]">
              <p className="text-neutral-500">No article data for this date.</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={400}>
              <BarChart data={mergedData} margin={{ top: 5, right: 10, left: -20, bottom: 50 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#404040" />
                <XAxis 
                  dataKey="articleName" 
                  angle={-30} 
                  textAnchor="end" 
                  height={70} 
                  tick={{ fill: '#a3a3a3', fontSize: 12 }} 
                  stroke="#525252"
                />
                <YAxis 
                  tick={{ fill: '#a3a3a3', fontSize: 12 }} 
                  stroke="#525252"
                />
                <RechartsTooltip content={<StyledTooltip />} cursor={{ fill: '#525252', fillOpacity: 0.3 }} />
                <RechartsLegend content={<StyledLegend />} />
                <Bar dataKey="planned" fill="#60a5fa" name="Planned" radius={[4, 4, 0, 0]} />
                <Bar dataKey="realized" fill="#34d399" name="Realized" radius={[4, 4, 0, 0]} />
                <Bar dataKey="rejected" fill="#f87171" name="Rejected" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </WidgetContainer>

        {/* --- Donut Chart (Side) --- */}
        <WidgetContainer className="lg:col-span-1">
          <WidgetTitle 
            title="Production Summary" 
            icon={<LuPieChart size={24} className="text-neutral-400" />} 
          />
          <ResponsiveContainer width="100%" height={400}>
            <PieChart>
              {/* This places the text in the center */}
              <text x="50%" y="45%" textAnchor="middle" dominantBaseline="middle" className="text-4xl font-bold fill-white">
                {realizationPercent.toFixed(1)}%
              </text>
              <text x="50%" y="55%" textAnchor="middle" dominantBaseline="middle" className="text-sm fill-gray-400">
                Realization Rate
              </text>
              
              <Pie
                data={donutData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={80}
                outerRadius={120}
                paddingAngle={3}
                labelLine={false}
                label={false} // We removed the outer labels for a cleaner look
              >
                {donutData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <RechartsTooltip content={<StyledTooltip />} />
              <RechartsLegend content={<StyledLegend />} verticalAlign="bottom" wrapperStyle={{paddingTop: '20px'}} />
            </PieChart>
          </ResponsiveContainer>
        </WidgetContainer>
      </div>
    </div>
  );
}

export default Dashboard;