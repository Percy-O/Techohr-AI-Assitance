import React, { useState } from "react";
import { motion } from "motion/react";
import { User, Mail, HelpCircle, MessageSquare, ArrowRight } from "lucide-react";
import { CustomerInfo } from "../types";

interface OnboardingProps {
  onSubmit: (info: CustomerInfo) => void;
  isLoading: boolean;
}

export default function CustomerOnboarding({ onSubmit, isLoading }: OnboardingProps) {
  const [formData, setFormData] = useState<CustomerInfo>({
    name: "",
    email: "",
    inquiryType: "general",
    additionalNotes: ""
  });
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!formData.name.trim()) {
      setError("Please key in your name to start.");
      return;
    }
    if (!formData.email.trim() || !/\S+@\S+\.\S+/.test(formData.email)) {
      setError("Please provide a valid email address.");
      return;
    }

    onSubmit(formData);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      className="w-full max-w-[340px] mx-auto"
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden text-slate-900 flex flex-col">
        {/* Banner/Header */}
        <div className="bg-indigo-600 px-6 py-5 text-white relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(255,255,255,0.15),transparent)] pointer-events-none" />
          <div className="relative z-10">
            <h3 className="font-bold text-lg leading-tight">TechHub Support</h3>
            <p className="text-indigo-100 text-[11px] opacity-90 mt-0.5">Average response time: &lt; 1 min</p>
          </div>
        </div>

        {/* Onboarding Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 bg-white">
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-slate-700">Identify Yourself</h4>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Please enter your details to begin the chat session with our AI specialists.
            </p>
          </div>

          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              className="p-2.5 bg-rose-50 text-rose-600 rounded-lg text-[11px] font-semibold border border-rose-100"
            >
              {error}
            </motion.div>
          )}

          <div className="space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block">
                Full Name *
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 flex items-center pointer-events-none text-slate-400">
                  <User className="h-3.5 w-3.5" />
                </div>
                <input
                  type="text"
                  placeholder="John Doe"
                  disabled={isLoading}
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full border-b border-slate-200 pl-6 py-1.5 text-sm bg-transparent focus:outline-none focus:border-indigo-600 transition-colors"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block">
                Business Email *
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 flex items-center pointer-events-none text-slate-400">
                  <Mail className="h-3.5 w-3.5" />
                </div>
                <input
                  type="email"
                  placeholder="john@company.com"
                  disabled={isLoading}
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full border-b border-slate-200 pl-6 py-1.5 text-sm bg-transparent focus:outline-none focus:border-indigo-600 transition-colors"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block">
                Service Category *
              </label>
              <select
                disabled={isLoading}
                value={formData.inquiryType}
                onChange={(e) => setFormData({ ...formData, inquiryType: e.target.value as any })}
                className="w-full border-b border-slate-200 py-2 text-sm bg-white focus:outline-none focus:border-indigo-600 transition-colors cursor-pointer"
              >
                <option value="general">Technical Inquiry</option>
                <option value="complaint">Billing Complaint</option>
                <option value="service">Partnership Request</option>
                <option value="info">General Info Request</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block">
                Brief Context / Notes (Optional)
              </label>
              <textarea
                rows={1}
                disabled={isLoading}
                placeholder="Briefly state help needed..."
                value={formData.additionalNotes}
                onChange={(e) => setFormData({ ...formData, additionalNotes: e.target.value })}
                className="w-full border-b border-slate-200 py-1.5 text-sm bg-transparent focus:outline-none focus:border-indigo-600 transition-colors resize-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-indigo-600 text-white py-2.5 rounded-lg font-bold text-xs uppercase tracking-wider shadow-lg shadow-indigo-100 hover:bg-indigo-500 hover:shadow-indigo-200 transition-all cursor-pointer disabled:opacity-50 mt-2"
          >
            {isLoading ? "Setting up chat..." : "Start Chat Session"}
          </button>
        </form>

        {/* Card Footer logo */}
        <div className="p-3.5 bg-slate-50 border-t border-slate-100 flex justify-center">
          <div className="flex items-center gap-1.5 opacity-40">
            <HelpCircle className="w-3.5 h-3.5 text-slate-600" />
            <span className="text-[9px] font-bold uppercase tracking-wider text-slate-700">Powered by TechHub</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
