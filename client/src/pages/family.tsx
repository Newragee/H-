import { useState } from "react";
import { useFamily } from "@/hooks/use-family";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Users, UserPlus, Shield, User } from "lucide-react";
import { motion } from "framer-motion";

export function FamilyPage() {
  const { family, members, isLoading, createFamily, isCreating, addMember, isAdding } = useFamily();
  const { user } = useAuth();
  
  const [familyName, setFamilyName] = useState("");
  const [newMemberUsername, setNewMemberUsername] = useState("");
  const [error, setError] = useState("");

  if (isLoading) return <div className="animate-pulse flex space-x-4"><div className="h-10 bg-secondary rounded w-1/4"></div></div>;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createFamily(familyName);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await addMember(newMemberUsername);
      setNewMemberUsername("");
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (!family) {
    return (
      <div className="max-w-md mx-auto mt-12 text-center">
        <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6">
          <Users className="w-12 h-12 text-primary" />
        </div>
        <h1 className="font-display text-3xl font-bold mb-4">Create your Family Group</h1>
        <p className="text-muted-foreground mb-8">
          Link accounts with your loved ones to track health metrics together and receive collaborative insights.
        </p>
        
        <form onSubmit={handleCreate} className="bg-card p-6 rounded-3xl shadow-lg border border-border/50 text-left">
          <label className="block text-sm font-medium mb-2 ml-1">Family Name</label>
          <Input 
            value={familyName}
            onChange={e => setFamilyName(e.target.value)}
            placeholder="e.g. The Smiths"
            required
            className="mb-4"
          />
          {error && <p className="text-destructive text-sm font-medium mb-4">{error}</p>}
          <Button type="submit" className="w-full" isLoading={isCreating}>Create Family</Button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl md:text-4xl text-foreground flex items-center gap-3">
          <Users className="w-8 h-8 text-primary" />
          {family.name}
        </h1>
        <p className="text-muted-foreground mt-2">Manage your family members and view shared health stats.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Members List */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="font-display text-xl font-semibold">Members ({members.length})</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {members.map((member, i) => (
              <motion.div 
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
                key={member.id} 
                className="bg-card p-5 rounded-2xl border border-border/50 shadow-sm flex items-center gap-4"
              >
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-lg font-bold ${member.role === 'head' ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground'}`}>
                  {member.displayName?.[0] || member.username[0].toUpperCase()}
                </div>
                <div>
                  <p className="font-medium">{member.displayName || member.username}</p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                    {member.role === 'head' ? <Shield className="w-3 h-3" /> : <User className="w-3 h-3" />}
                    <span className="capitalize">{member.role}</span>
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Add Member (Only for Head) */}
        {user?.role === 'head' && (
          <div className="bg-card p-6 rounded-3xl border border-border/50 shadow-lg shadow-black/5 h-fit">
            <div className="w-12 h-12 bg-accent/10 text-accent rounded-2xl flex items-center justify-center mb-4">
              <UserPlus className="w-6 h-6" />
            </div>
            <h3 className="font-display text-xl font-semibold mb-2">Add Member</h3>
            <p className="text-sm text-muted-foreground mb-6">Enter the username of the person you want to invite to your family group.</p>
            
            <form onSubmit={handleAddMember} className="space-y-4">
              <Input 
                value={newMemberUsername}
                onChange={e => setNewMemberUsername(e.target.value)}
                placeholder="Username"
                required
              />
              {error && <p className="text-destructive text-sm font-medium">{error}</p>}
              <Button type="submit" variant="outline" className="w-full border-primary text-primary hover:bg-primary hover:text-primary-foreground" isLoading={isAdding}>
                Add to Family
              </Button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
