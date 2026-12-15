
import { useState } from "react";
import { useLocation } from "wouter";
import {
  Building2,
  Lock,
  Mail,
  Eye,
  EyeOff,
  LogIn,
  ArrowLeft,
} from "lucide-react";

export default function HospitalLogin() {
  const [, setLocation] = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/hospital/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Invalid email or password");
      }

      setLocation("/hospital-dashboard");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to login"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen hero-bg flex items-center justify-center py-12 px-4">
      <div className="w-full max-w-md">

        {/* Header */}
        <div className="text-center mb-8 fade-in">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500 to-teal-400 flex items-center justify-center mx-auto mb-4 glow-cyan">
            <Building2 size={32} className="text-white" />
          </div>

          <h1 className="text-3xl font-bold mb-2">
            Hospital Portal
          </h1>

          <p className="text-muted-foreground">
            Manage your hospital with MediCare Plus
          </p>
        </div>

        {/* Login Card */}
        <div className="glass-card rounded-3xl p-8 fade-in">

          <form onSubmit={handleLogin} className="space-y-5">

            {/* Email */}
            <div>
              <label className="flex items-center gap-2 text-sm mb-2">
                <Mail size={14} />
                Hospital Email
              </label>

              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="hospital@medicare.com"
                  className="glass border border-white/10 focus:border-cyan-500/50 h-11 w-full rounded-md px-4 outline-none"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="flex items-center gap-2 text-sm mb-2">
                <Lock size={14} />
                Password
              </label>

              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="glass border border-white/10 focus:border-cyan-500/50 h-11 w-full rounded-md px-4 pr-12 outline-none"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-muted-foreground hover:text-cyan-400"
                >
                  {showPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            {/* Login Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 bg-gradient-to-r from-cyan-500 to-teal-500 text-white rounded-lg btn-glow font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading ? (
                "Signing in..."
              ) : (
                <>
                  <LogIn size={18} />
                  Sign In to Hospital Portal
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-white/10 text-center">
            <button
              type="button"
              onClick={() => setLocation("/")}
              className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-cyan-400 transition-colors"
            >
              <ArrowLeft size={15} />
              Back to Home
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-4 p-4 rounded-xl glass text-sm text-muted-foreground text-center">
          <span className="text-cyan-400 font-medium">
            Secure Access
          </span>
          <p className="mt-1">
            Authorized hospital administrators only.
          </p>
        </div>
      </div>
    </div>
  );
}
