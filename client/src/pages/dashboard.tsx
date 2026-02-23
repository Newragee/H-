import { useState } from "react";
import { useMetrics } from "@/hooks/use-metrics";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Activity, Heart, Scale } from "lucide-react";
import { format, parseISO } from "date-fns";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from "recharts";
import { motion, AnimatePresence } from "framer-motion";

export function Dashboard() {
  const { metrics, isLoading, addMetric, isAdding } = useMetrics();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [metricType, setMetricType] = useState<"blood_pressure" | "pulse" | "weight">("pulse");
  const [metricValue, setMetricValue] = useState("");
  const [metricValue2, setMetricValue2] = useState(""); // For diastolic

  // Process data for charts
  const pulseData = metrics
    .filter(m => m.metricType === "pulse")
    .map(m => ({ date: format(parseISO(m.timestamp!), "MMM d"), value: (m.valueJson as any).bpm }))
    .reverse();

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    let valueJson = {};
    if (metricType === "pulse") valueJson = { bpm: Number(metricValue) };
    if (metricType === "weight") valueJson = { weight: Number(metricValue) };
    if (metricType === "blood_pressure") valueJson = { systolic: Number(metricValue), diastolic: Number(metricValue2) };

    await addMetric({ metricType, valueJson });
    setIsModalOpen(false);
    setMetricValue("");
    setMetricValue2("");
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl md:text-4xl text-foreground">Health Overview</h1>
          <p className="text-muted-foreground mt-1">Track your vitals and stay on top of your health.</p>
        </div>
        <Button onClick={() => setIsModalOpen(true)} className="gap-2">
          <Plus className="w-5 h-5" />
          Add Metric
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <MetricCard 
          title="Heart Rate" 
          value={pulseData.length ? `${pulseData[pulseData.length-1].value} bpm` : "--"} 
          icon={Heart} 
          color="bg-rose-500/10 text-rose-500" 
        />
        <MetricCard 
          title="Blood Pressure" 
          value={
            metrics.filter(m => m.metricType === "blood_pressure").length 
            ? `${(metrics.filter(m => m.metricType === "blood_pressure").pop()?.valueJson as any).systolic}/${(metrics.filter(m => m.metricType === "blood_pressure").pop()?.valueJson as any).diastolic}`
            : "--"
          } 
          icon={Activity} 
          color="bg-primary/10 text-primary" 
        />
        <MetricCard 
          title="Weight" 
          value={
            metrics.filter(m => m.metricType === "weight").length 
            ? `${(metrics.filter(m => m.metricType === "weight").pop()?.valueJson as any).weight} kg`
            : "--"
          } 
          icon={Scale} 
          color="bg-accent/10 text-accent" 
        />
      </div>

      {/* Main Chart */}
      <div className="bg-card p-6 rounded-3xl border border-border/50 shadow-lg shadow-black/5">
        <h3 className="font-display text-xl font-semibold mb-6">Heart Rate Trend</h3>
        <div className="h-72 w-full">
          {pulseData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={pulseData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorPulse" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: "hsl(var(--muted-foreground))"}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 12, fill: "hsl(var(--muted-foreground))"}} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)' }}
                  itemStyle={{ color: 'hsl(var(--foreground))', fontWeight: 600 }}
                />
                <Area type="monotone" dataKey="value" stroke="hsl(var(--primary))" strokeWidth={3} fillOpacity={1} fill="url(#colorPulse)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground">
              <Activity className="w-12 h-12 mb-3 opacity-20" />
              <p>No pulse data available yet.</p>
            </div>
          )}
        </div>
      </div>

      {/* Add Metric Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 bg-background/80 backdrop-blur-sm"
              onClick={() => setIsModalOpen(false)}
            />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="relative w-full max-w-md bg-card rounded-3xl shadow-2xl border border-border/50 p-6 overflow-hidden"
            >
              <h2 className="font-display text-2xl font-bold mb-6">Log New Metric</h2>
              <form onSubmit={handleAdd} className="space-y-5">
                <div>
                  <label className="block text-sm font-medium mb-2">Metric Type</label>
                  <div className="flex gap-2">
                    {(["pulse", "blood_pressure", "weight"] as const).map(type => (
                      <button
                        key={type} type="button"
                        onClick={() => setMetricType(type)}
                        className={`flex-1 py-2 text-xs font-medium rounded-xl border-2 transition-all ${metricType === type ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:border-primary/30'}`}
                      >
                        {type.replace("_", " ").toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>

                {metricType === "blood_pressure" ? (
                  <div className="flex gap-4">
                    <div className="flex-1">
                      <label className="block text-sm font-medium mb-1.5 ml-1">Systolic (mmHg)</label>
                      <Input type="number" required value={metricValue} onChange={e => setMetricValue(e.target.value)} />
                    </div>
                    <div className="flex-1">
                      <label className="block text-sm font-medium mb-1.5 ml-1">Diastolic (mmHg)</label>
                      <Input type="number" required value={metricValue2} onChange={e => setMetricValue2(e.target.value)} />
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-sm font-medium mb-1.5 ml-1">
                      {metricType === "pulse" ? "Heart Rate (BPM)" : "Weight (kg)"}
                    </label>
                    <Input type="number" required value={metricValue} onChange={e => setMetricValue(e.target.value)} />
                  </div>
                )}

                <div className="flex gap-3 pt-4">
                  <Button type="button" variant="ghost" className="flex-1" onClick={() => setIsModalOpen(false)}>Cancel</Button>
                  <Button type="submit" className="flex-1" isLoading={isAdding}>Save</Button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MetricCard({ title, value, icon: Icon, color }: any) {
  return (
    <div className="bg-card p-6 rounded-3xl border border-border/50 shadow-lg shadow-black/5 flex items-start gap-4 hover:-translate-y-1 transition-transform duration-300">
      <div className={`p-4 rounded-2xl ${color}`}>
        <Icon className="w-6 h-6" />
      </div>
      <div>
        <p className="text-muted-foreground text-sm font-medium">{title}</p>
        <p className="font-display text-3xl font-bold text-foreground mt-1">{value}</p>
      </div>
    </div>
  );
}
