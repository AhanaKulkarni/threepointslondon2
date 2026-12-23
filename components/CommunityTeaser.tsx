"use client";

import React, { useState } from "react";
import Link from "next/link";
import { MessageSquare, Lock, X, ShieldCheck, CheckCircle2 } from "lucide-react";

export default function CommunityTeaser({ posts }: { posts?: any }) {
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const [demoLoggedIn, setDemoLoggedIn] = useState(false);
  const [targetRoomName, setTargetRoomName] = useState("");

  const rooms = [
    {
      club: "arsenal",
      name: "ARSENAL",
      color: "bg-[#E8192C]",
      online: 312,
      tag: "Ar",
      tagBg: "bg-[#CE3426]",
      threads: [
        {
          id: "ar-1",
          cat: "REST-DEFENCE",
          hot: true,
          title: "Is the rest-defence actually a problem, or just variance?",
          replies: 214,
          time: "last reply 2m ago",
        },
        {
          id: "ar-2",
          cat: "TEAM NEWS",
          hot: false,
          title: "Saliba fit for Hull — does the back line change shape?",
          replies: 86,
          time: "last reply 18m ago",
        },
        {
          id: "ar-3",
          cat: "ACADEMY",
          hot: false,
          title: "Hale End: who earns real minutes before January?",
          replies: 51,
          time: "last reply 1h ago",
        },
        {
          id: "ar-4",
          cat: "MATCHDAY",
          hot: false,
          title: "Rate the Villa Park performance, honestly",
          replies: 33,
          time: "last reply 2h ago",
        },
      ],
    },
    {
      club: "chelsea",
      name: "CHELSEA",
      color: "bg-[#1C6BB0]",
      online: 248,
      tag: "Ch",
      tagBg: "bg-[#1C6BB0]",
      threads: [
        {
          id: "ch-1",
          cat: "TRANSFERS",
          hot: true,
          title: "The wage structure: who is actually blocking January?",
          replies: 173,
          time: "last reply 5m ago",
        },
        {
          id: "ch-2",
          cat: "TACTICS",
          hot: false,
          title: "Alonso's third build-up pattern — better or worse?",
          replies: 92,
          time: "last reply 24m ago",
        },
        {
          id: "ch-3",
          cat: "ACADEMY",
          hot: false,
          title: "Cobham's class of 2026: which two make it?",
          replies: 44,
          time: "last reply 2h ago",
        },
        {
          id: "ch-4",
          cat: "MATCHDAY",
          hot: false,
          title: "Sunderland away: what does a good result look like?",
          replies: 28,
          time: "last reply 3h ago",
        },
      ],
    },
    {
      club: "tottenham",
      name: "TOTTENHAM",
      color: "bg-[#24376B]",
      online: 196,
      tag: "To",
      tagBg: "bg-[#24376B]",
      threads: [
        {
          id: "to-1",
          cat: "TRANSFERS",
          hot: true,
          title: "Three signings from a title race — which three?",
          replies: 198,
          time: "last reply 1m ago",
        },
        {
          id: "to-2",
          cat: "TACTICS",
          hot: false,
          title: "De Zerbi's full-backs: brave, or reckless?",
          replies: 77,
          time: "last reply 31m ago",
        },
        {
          id: "to-3",
          cat: "MATCHDAY",
          hot: false,
          title: "Carabao quarter-final: rotate, or go strong?",
          replies: 39,
          time: "last reply 1h ago",
        },
        {
          id: "to-4",
          cat: "DATA",
          hot: false,
          title: "Progression is up. Is control actually down?",
          replies: 25,
          time: "last reply 4h ago",
        },
      ],
    },
  ];

  const handleOpenLogin = (roomName: string) => {
    setTargetRoomName(roomName);
    setLoginModalOpen(true);
  };

  const handleDemoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setDemoLoggedIn(true);
    setTimeout(() => {
      setLoginModalOpen(false);
    }, 1500);
  };

  return (
    <section className="w-full">
      {/* Header: Clean line without 'All rooms' per instruction */}
      <div className="flex items-center gap-4 mb-4 sm:mb-6">
        <h2 className="font-display font-black text-base sm:text-lg lg:text-xl uppercase tracking-wider text-navy shrink-0">
          COMMUNITY
        </h2>
        <div className="h-[1px] bg-hairline flex-1"></div>
      </div>

      {/* Responsive Grid: Horizontal swipeable on mobile, 3-col on desktop */}
      <div className="flex overflow-x-auto snap-x snap-mandatory scrollbar-none md:grid md:grid-cols-3 gap-4 sm:gap-6 pb-2 md:pb-0">
        {rooms.map((room) => (
          <div
            key={room.club}
            className="min-w-[260px] xs:min-w-[280px] sm:min-w-0 snap-start flex-1 border border-hairline rounded-xl p-5 sm:p-6 lg:p-7 bg-white flex flex-col justify-between shadow-[0_1px_4px_rgba(15,23,42,0.06)] hover:shadow-[0_2px_8px_rgba(15,23,42,0.08)] transition-shadow"
          >
            <div>
              {/* Room Header with Club Name and Online Count */}
              <div className="pb-3 border-b border-hairline mb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`w-3.5 h-[3px] ${room.color}`}></span>
                    <span className="font-display font-black text-sm uppercase tracking-wider text-navy">
                      {room.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-500">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>
                    <span>{room.online} online</span>
                  </div>
                </div>
              </div>

              {/* Individual Clickable Discussion Cards */}
              <div className="divide-y divide-hairline">
                {room.threads.map((t) => (
                  <Link
                    key={t.id}
                    href={`/community?club=${room.club}&thread=${t.id}`}
                    className="block py-3.5 px-2 -mx-2 rounded-lg hover:bg-slate-50/90 transition-colors group/thread cursor-pointer"
                    title={`Open conversation: ${t.title}`}
                  >
                    <div className="flex items-center gap-2 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-muted">
                      <span>{t.cat}</span>
                      {t.hot && (
                        <span className="bg-[#FFEAE8] text-[#CE3426] px-1.5 py-0.5 rounded-md font-black text-[8.5px]">
                          HOT
                        </span>
                      )}
                    </div>
                    <span className="font-headline font-bold text-sm sm:text-[14px] lg:text-[14.5px] text-ink group-hover/thread:text-indigo transition-colors leading-snug block mb-1.5">
                      {t.title}
                    </span>
                    <div className="flex items-center gap-2 text-[10px] text-muted font-medium">
                      <span className="flex items-center gap-1">
                        <MessageSquare className="w-2.5 h-2.5 opacity-60" />
                        {t.replies}
                      </span>
                      <span>·</span>
                      <span className="group-hover/thread:text-indigo transition-colors">{t.time}</span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            {/* Bottom Area: Say something input + Main Club Room Button at VERY BOTTOM */}
            <div className="pt-3 border-t border-hairline mt-4 space-y-3">
              <div
                onClick={() => handleOpenLogin(room.name)}
                className="flex items-center gap-2.5 px-3.5 py-2 bg-slate-50 hover:bg-slate-100 border border-hairline rounded-full cursor-pointer transition-colors"
                title={`Post in ${room.name} room`}
              >
                <span className={`w-5 h-5 rounded-full ${room.tagBg} text-white text-[9px] font-bold flex items-center justify-center shrink-0`}>
                  {room.tag}
                </span>
                <span className="text-xs text-gray-400 font-normal">Say something...</span>
              </div>

              <Link
                href={`/community/${room.club}`}
                className="w-full py-2.5 px-3.5 rounded-lg border border-hairline bg-surface hover:bg-navy hover:text-white hover:border-navy text-xs sm:text-[13px] font-bold text-navy flex items-center justify-between group/btn transition-colors"
                title={`Open the ${room.name.charAt(0) + room.name.slice(1).toLowerCase()} Room`}
              >
                <span>Open the {room.name.charAt(0) + room.name.slice(1).toLowerCase()} Room</span>
                <span className="text-sm sm:text-base group-hover/btn:translate-x-1 transition-transform font-bold">→</span>
              </Link>
            </div>
          </div>
        ))}
      </div>

      {/* ========================================================
          SUBSCRIBER LOGIN FORM DEMO MODAL
          Per requirement: "We need login forms for when or if a person wants to comment something.
          To comment, they have to log in. Add that demo to the community section."
         ======================================================== */}
      {loginModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-hairline overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="bg-[#1D2B45] text-white p-5 flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="bg-[#CE3426] text-white text-[9px] font-black uppercase px-2 py-0.5 rounded-2xs tracking-wider">
                    SUBSCRIBER ONLY
                  </span>
                  <span className="text-xs text-gray-300 font-mono">
                    {targetRoomName ? `${targetRoomName} DEBATE ROOM` : "COMMUNITY DEBATE"}
                  </span>
                </div>
                <h3 className="font-display font-black text-xl text-white">
                  Log in to join the discussion
                </h3>
                <p className="text-xs text-gray-300 mt-0.5 font-normal">
                  To comment, reply to analysis, or vote in polls, log in to your account.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLoginModalOpen(false)}
                className="text-gray-300 hover:text-white p-1 cursor-pointer"
                aria-label="Close login modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            {demoLoggedIn ? (
              <div className="p-6 text-center space-y-3">
                <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto" />
                <h4 className="font-display font-black text-lg text-navy">
                  Successfully Authenticated!
                </h4>
                <p className="text-xs text-gray-600">
                  You are signed in as a verified subscriber. Redirecting to your discussion...
                </p>
              </div>
            ) : (
              <form onSubmit={handleDemoSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-[11px] font-mono font-bold uppercase text-navy mb-1">
                    Email or Subscriber Username
                  </label>
                  <input
                    type="text"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="e.g. subscriber@threepointslondon.com"
                    className="w-full text-xs bg-surface border border-hairline rounded px-3 py-2 text-ink focus:outline-navy"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono font-bold uppercase text-navy mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    value={loginPass}
                    onChange={(e) => setLoginPass(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full text-xs bg-surface border border-hairline rounded px-3 py-2 text-ink focus:outline-navy"
                  />
                </div>

                <div className="p-2.5 bg-blue-50 border border-blue-200 rounded text-[11px] text-[#1C6BB0] font-medium flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 shrink-0 text-[#1C6BB0]" />
                  <div>
                    <span>Subscriber Demo: Username </span>
                    <strong className="text-navy">threepointslondon</strong>
                    <span> · Password </span>
                    <strong className="text-navy">vayam@2002</strong>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-[#1D2B45] hover:bg-indigo text-white font-display font-extrabold text-xs uppercase tracking-wider py-2.5 rounded transition-colors shadow-xs cursor-pointer"
                >
                  Log In & Start Commenting
                </button>

                <div className="text-center pt-2">
                  <span className="text-[11px] text-muted">
                    Don't have a subscriber pass?{" "}
                    <Link
                      href="/contact#subscribe"
                      className="font-bold text-navy hover:underline"
                    >
                      Subscribe from £4/mo
                    </Link>
                  </span>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
