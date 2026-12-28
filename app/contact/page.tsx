"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mail, CheckCircle, RefreshCw, Send } from "lucide-react";

const ENQUIRY_PURPOSES = [
  "Advertising / Collaborations",
  "Corrections / Complaints",
  "Work at Three Points London",
  "Other / General",
] as const;

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    purpose: "",
    message: "",
    website: "", // honeypot
  });

  const [status, setStatus] = useState<
    "idle" | "submitting" | "success" | "validation-error" | "error"
  >("idle");
  const [errorMessage, setErrorMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === "submitting") return;

    const name = formData.name.trim();
    const email = formData.email.trim();
    const purpose = formData.purpose.trim();
    const message = formData.message.trim();

    if (!name || !email || !purpose || !message) {
      setStatus("validation-error");
      setErrorMessage("All fields are required.");
      return;
    }

    setStatus("submitting");
    setErrorMessage("");

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          purpose,
          message,
          website: formData.website,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        error?: string;
      };

      if (!res.ok || !data.success) {
        setStatus(res.status === 400 ? "validation-error" : "error");
        setErrorMessage(
          data.error || "Unable to send your message right now. Please try again."
        );
        return;
      }

      // Clear form ONLY after confirmed delivery
      setFormData({
        name: "",
        email: "",
        purpose: "",
        message: "",
        website: "",
      });
      setStatus("success");
    } catch {
      setStatus("error");
      setErrorMessage("Network error while sending your message. Please try again.");
    }
  };

  return (
    <div className="max-w-[920px] mx-auto px-4 sm:px-6 md:px-8 py-8 sm:py-12">
      {/* Header */}
      <div className="pb-6 border-b border-hairline mb-8">
        <div className="flex items-center gap-3 mb-4">
          <Link href="/" title="Three Points London - Return to Home" className="cursor-pointer">
            <img
              src="/logo.png"
              alt="Three Points London"
              className="h-7 sm:h-8 w-auto object-contain cursor-pointer"
            />
          </Link>
        </div>
        <h1 className="font-display font-black text-3xl sm:text-4xl text-navy uppercase mb-3 tracking-tight">
          Contact Three Points London
        </h1>
        <p className="text-sm sm:text-base text-[#444] font-body max-w-2xl leading-relaxed">
          Tell us what you have in mind and our founder Vayam Lahoti will come back to you. All fields are required.
        </p>
      </div>

      {/* Contact Box */}
      <div className="bg-white border border-hairline rounded-xl p-6 sm:p-8 max-w-2xl">
        <div className="mb-6 flex items-center gap-2">
          <Mail className="w-4 h-4 text-navy" />
          <h2 className="font-headline font-bold text-base sm:text-lg text-navy">
            Send a Message
          </h2>
        </div>

        {status === "success" ? (
          <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-5 sm:p-6 space-y-4">
            <div className="flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <p className="text-sm text-emerald-950 font-medium leading-relaxed">
                Thank you for contacting Three Points London. Your message has been sent successfully.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStatus("idle")}
              className="inline-flex items-center gap-1.5 px-4 py-2 border border-emerald-300 hover:bg-emerald-100 text-emerald-900 text-xs font-bold rounded-md transition-colors cursor-pointer"
            >
              Send Another Message
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5 text-xs sm:text-sm" noValidate>
            {(status === "validation-error" || status === "error") && (
              <div
                role="alert"
                className="p-3.5 bg-red-50 border border-red-200 rounded-md text-red-800 text-xs sm:text-sm font-medium"
              >
                {errorMessage}
              </div>
            )}

            {/* Honeypot anti-spam field */}
            <div className="hidden" aria-hidden="true">
              <label htmlFor="contact-website">Website</label>
              <input
                id="contact-website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={formData.website}
                onChange={(e) => setFormData({ ...formData, website: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="contact-name" className="block text-navy font-bold text-xs mb-1.5">
                  Name <span className="text-ember">*</span>
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  maxLength={120}
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-surface border border-hairline px-3.5 py-2.5 rounded-md text-xs sm:text-sm font-normal text-ink focus:outline-none focus:border-navy transition-colors"
                  placeholder="Your full name"
                />
              </div>

              <div>
                <label htmlFor="contact-email" className="block text-navy font-bold text-xs mb-1.5">
                  Email Address <span className="text-ember">*</span>
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  maxLength={254}
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full bg-surface border border-hairline px-3.5 py-2.5 rounded-md text-xs sm:text-sm font-normal text-ink focus:outline-none focus:border-navy transition-colors"
                  placeholder="you@example.com"
                />
              </div>
            </div>

            <div>
              <label htmlFor="contact-purpose" className="block text-navy font-bold text-xs mb-1.5">
                Purpose of Enquiry <span className="text-ember">*</span>
              </label>
              <select
                id="contact-purpose"
                required
                value={formData.purpose}
                onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                className="w-full bg-surface border border-hairline px-3.5 py-2.5 rounded-md text-xs sm:text-sm font-normal text-ink focus:outline-none focus:border-navy transition-colors"
              >
                <option value="">Select purpose of enquiry...</option>
                {ENQUIRY_PURPOSES.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="contact-message" className="block text-navy font-bold text-xs mb-1.5">
                Message <span className="text-ember">*</span>
              </label>
              <textarea
                id="contact-message"
                rows={5}
                required
                maxLength={5000}
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                className="w-full bg-surface border border-hairline px-3.5 py-2.5 rounded-md text-xs sm:text-sm font-normal text-ink focus:outline-none focus:border-navy transition-colors"
                placeholder="Write your message here..."
              ></textarea>
            </div>

            <button
              type="submit"
              disabled={status === "submitting"}
              className="inline-flex items-center justify-center gap-2 bg-[#1D2B45] hover:bg-indigo text-white font-display font-bold uppercase tracking-wider px-6 py-3 rounded-md text-xs transition-colors cursor-pointer disabled:opacity-60"
            >
              {status === "submitting" ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>SENDING...</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>SEND MESSAGE</span>
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
