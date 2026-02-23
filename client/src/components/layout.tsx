import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Activity, MessageSquare, Users, LogOut, HeartPulse } from "lucide-react";
import { motion } from "framer-motion";

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { user, logout } = useAuth();

  if (!user) return <>{children}</>;

  const navItems = [
    { href: "/", icon: Activity, label: "Dashboard" },
    { href: "/chat", icon: MessageSquare, label: "AI Assistant" },
    { href: "/family", icon: Users, label: "Family" },
  ];

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar */}
      <motion.aside 
        initial={{ x: -20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="w-64 bg-card border-r border-border/50 flex flex-col shadow-xl shadow-black/5 z-10 hidden md:flex"
      >
        <div className="p-6 flex items-center gap-3 text-primary">
          <HeartPulse className="w-8 h-8" />
          <span className="font-display font-bold text-xl tracking-tight">HealthSync</span>
        </div>

        <nav className="flex-1 px-4 space-y-2 mt-4">
          {navItems.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            return (
              <Link key={item.href} href={item.href} className="block">
                <div className={`
                  flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300
                  ${isActive 
                    ? "bg-primary/10 text-primary font-medium shadow-sm" 
                    : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"}
                `}>
                  <item.icon className={`w-5 h-5 ${isActive ? "text-primary" : ""}`} />
                  {item.label}
                </div>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-border/50">
          <div className="flex items-center gap-3 px-4 py-3 mb-2">
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold">
              {user.displayName?.[0] || user.username[0].toUpperCase()}
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-sm font-medium truncate">{user.displayName || user.username}</p>
              <p className="text-xs text-muted-foreground capitalize">{user.role}</p>
            </div>
          </div>
          <button 
            onClick={() => logout()}
            className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-destructive hover:bg-destructive/10 rounded-xl transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className="flex-1 relative overflow-y-auto bg-background/50">
        {/* Mobile Header */}
        <div className="md:hidden flex items-center justify-between p-4 bg-card border-b border-border/50 sticky top-0 z-20">
          <div className="flex items-center gap-2 text-primary">
            <HeartPulse className="w-6 h-6" />
            <span className="font-display font-bold text-lg">HealthSync</span>
          </div>
          <button onClick={() => logout()} className="text-muted-foreground">
            <LogOut className="w-5 h-5" />
          </button>
        </div>

        {/* Mobile Nav Bar (Bottom) */}
        <div className="md:hidden fixed bottom-0 left-0 right-0 bg-card border-t border-border/50 flex justify-around p-3 z-20 pb-safe">
          {navItems.map((item) => {
            const isActive = location === item.href;
            return (
              <Link key={item.href} href={item.href} className="block">
                <div className={`flex flex-col items-center gap-1 p-2 rounded-lg ${isActive ? "text-primary" : "text-muted-foreground"}`}>
                  <item.icon className="w-6 h-6" />
                  <span className="text-[10px] font-medium">{item.label}</span>
                </div>
              </Link>
            );
          })}
        </div>

        <div className="p-4 md:p-8 pb-24 md:pb-8 max-w-6xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
