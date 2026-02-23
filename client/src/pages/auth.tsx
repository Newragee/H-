import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { HeartPulse, Activity } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export function AuthPage() {
  const { login, register, isLoggingIn, isRegistering } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [error, setError] = useState("");
  
  const [formData, setFormData] = useState({
    username: "",
    password: "",
    displayName: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    
    try {
      if (isLogin) {
        await login({ username: formData.username, password: formData.password });
      } else {
        await register(formData);
      }
    } catch (err: any) {
      setError(err.message || "An error occurred");
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-background">
      {/* Visual Side */}
      <div className="hidden md:flex flex-1 relative bg-gradient-to-br from-primary/10 via-background to-accent/10 overflow-hidden items-center justify-center">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=1920&q=80')] bg-cover bg-center opacity-5 mix-blend-overlay"></div>
        {/* Decorative elements */}
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-primary/20 rounded-full blur-3xl"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent/20 rounded-full blur-3xl"></div>
        
        <div className="relative z-10 max-w-md text-center p-8 glass rounded-3xl m-8">
          <div className="w-20 h-20 bg-primary rounded-2xl mx-auto flex items-center justify-center mb-8 shadow-xl shadow-primary/20 rotate-3">
            <HeartPulse className="w-10 h-10 text-white -rotate-3" />
          </div>
          <h1 className="font-display text-4xl font-bold text-foreground mb-4">Your Health, Synced.</h1>
          <p className="text-lg text-muted-foreground">
            Track vitals, connect with your family, and get personalized AI insights in one secure platform.
          </p>
        </div>
      </div>

      {/* Form Side */}
      <div className="flex-1 flex items-center justify-center p-6 md:p-12">
        <div className="w-full max-w-md">
          <div className="md:hidden flex items-center gap-3 text-primary justify-center mb-10">
            <HeartPulse className="w-8 h-8" />
            <span className="font-display font-bold text-2xl">HealthSync</span>
          </div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-card p-8 rounded-3xl shadow-xl shadow-black/5 border border-border/50"
          >
            <h2 className="font-display text-3xl font-bold mb-2">
              {isLogin ? "Welcome back" : "Create account"}
            </h2>
            <p className="text-muted-foreground mb-8">
              {isLogin ? "Enter your details to access your dashboard." : "Start tracking your health journey today."}
            </p>

            {error && (
              <div className="mb-6 p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <AnimatePresence mode="popLayout">
                {!isLogin && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                  >
                    <label className="block text-sm font-medium mb-1.5 ml-1">Full Name</label>
                    <Input 
                      placeholder="Jane Doe" 
                      value={formData.displayName}
                      onChange={(e) => setFormData({...formData, displayName: e.target.value})}
                      required={!isLogin}
                    />
                  </motion.div>
                )}
              </AnimatePresence>

              <div>
                <label className="block text-sm font-medium mb-1.5 ml-1">Username</label>
                <Input 
                  placeholder="username" 
                  value={formData.username}
                  onChange={(e) => setFormData({...formData, username: e.target.value})}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5 ml-1">Password</label>
                <Input 
                  type="password" 
                  placeholder="••••••••" 
                  value={formData.password}
                  onChange={(e) => setFormData({...formData, password: e.target.value})}
                  required
                />
              </div>

              <div className="pt-4">
                <Button 
                  type="submit" 
                  className="w-full" 
                  isLoading={isLoggingIn || isRegistering}
                >
                  {isLogin ? "Sign In" : "Create Account"}
                </Button>
              </div>
            </form>

            <div className="mt-8 text-center">
              <button 
                type="button"
                onClick={() => { setIsLogin(!isLogin); setError(""); }}
                className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
              >
                {isLogin ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
