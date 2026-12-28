"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  MessageSquare,
  ThumbsUp,
  Share2,
  Lock,
  X,
  ShieldCheck,
  CheckCircle2,
  Send,
  UserCheck,
  ArrowLeft,
} from "lucide-react";

interface Reply {
  author: string;
  badge?: string;
  time: string;
  text: string;
  upvotes?: number;
}

interface Post {
  id: string;
  club: "arsenal" | "chelsea" | "tottenham" | "all";
  authorName: string;
  badge?: string;
  time: string;
  desk: string;
  title: string;
  content: string;
  upvotes: number;
  repliesCount: number;
  poll?: {
    total: number;
    options: { name: string; pct: number }[];
  };
  replies: Reply[];
}

export function CommunityContent({ initialClub }: { initialClub?: string }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const effectiveClub = (searchParams.get("club") || initialClub || "all").toLowerCase();
  const threadParam = searchParams.get("thread");
  const [activeClub, setActiveClub] = useState<string>(effectiveClub);
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(threadParam);
  const [newPostTitle, setNewPostTitle] = useState("");
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});

  // Shared Google Authentication State
  const [isSubscriber, setIsSubscriber] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [subscriberName, setSubscriberName] = useState("");
  const [oauthConfigured, setOauthConfigured] = useState(true);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [communityError, setCommunityError] = useState<string | null>(null);

  const initialPosts: Post[] = [
    {
      id: "ar-1",
      club: "arsenal",
      authorName: "danny_k",
      badge: "TOP CONTRIBUTOR",
      time: "2m ago",
      desk: "Rest-Defence",
      title: "Is the rest-defence actually a problem, or just variance?",
      content:
        "Read the xGA piece this morning and I buy most of it, but 0.47 of the jump comes from counters and we have played three of the four quickest sides in the league already. Genuine question for the people who track this properly — at what point does the sample stop being noise? #xGA #arteta #tactics",
      upvotes: 248,
      repliesCount: 214,
      replies: [
        {
          author: "Vayam Lahoti",
          badge: "EDITOR",
          time: "3 hours ago",
          text: "Fair challenge, and I said as much in the piece. Phase-level xGA stabilises around fifteen to eighteen games, so we are not there. What makes me think it is signal rather than noise is that the full-back height has moved too, and that is a choice rather than a sample.",
          upvotes: 96,
        },
        {
          author: "spursmatt",
          badge: "TOTTENHAM",
          time: "2 hours ago",
          text: "Same thing happened to us under Ange and it took a full season for anyone to call it. The full-back height is the tell every time.",
          upvotes: 41,
        },
      ],
    },
    {
      id: "ar-2",
      club: "arsenal",
      authorName: "northbank_oli",
      badge: "ARSENAL",
      time: "18m ago",
      desk: "Team News",
      title: "Saliba fit for Hull — does the back line change shape?",
      content:
        "With Saliba cleared for the weekend, do we revert to the standard Timber-Saliba-Gabriel-Calafiori four, or keep Lewis-Skelly inverted in midfield against a low block?",
      upvotes: 134,
      repliesCount: 86,
      replies: [
        {
          author: "Vayam Lahoti",
          badge: "EDITOR",
          time: "12m ago",
          text: "Training notes suggest Timber shifts back right and Calafiori holds left-back, giving Rice more freedom to step higher.",
          upvotes: 52,
        },
      ],
    },
    {
      id: "ar-3",
      club: "arsenal",
      authorName: "hale_end_watch",
      badge: "ARSENAL",
      time: "1h ago",
      desk: "Academy",
      title: "Hale End: who earns real minutes before January?",
      content:
        "Four U21s trained with the senior squad this week. With the Carabao and FA Cup schedule piling up, who actually gets a meaningful cameo before the window opens?",
      upvotes: 92,
      repliesCount: 51,
      replies: [],
    },
    {
      id: "ar-4",
      club: "arsenal",
      authorName: "highbury_data",
      badge: "ARSENAL",
      time: "2h ago",
      desk: "Matchday",
      title: "Rate the Villa Park performance, honestly",
      content:
        "Three points on the road is massive, yet the second-half territorial drop was noticeable. Where do you land between pragmatic game management and unnecessary risk?",
      upvotes: 78,
      repliesCount: 33,
      replies: [],
    },
    {
      id: "ch-1",
      club: "chelsea",
      authorName: "rhys_bridge",
      badge: "CHELSEA",
      time: "5m ago",
      desk: "Transfers",
      title: "The wage structure: who is actually blocking January?",
      content:
        "A breakdown of the squad cost ratio and why the January headroom is smaller than reported. Not ours and not a TPL take — but it is the clearest thing I have read on the squad cost ratio. #psr #january #offsite",
      upvotes: 176,
      repliesCount: 173,
      replies: [
        {
          author: "cobham_analytics",
          badge: "CHELSEA",
          time: "4m ago",
          text: "Incentive-heavy contracts keep the base down, but UEFA squad cost rules still count performance bonuses triggered last spring.",
          upvotes: 34,
        },
      ],
    },
    {
      id: "ch-2",
      club: "chelsea",
      authorName: "shedend_tactics",
      badge: "CHELSEA",
      time: "24m ago",
      desk: "Tactics",
      title: "Alonso's third build-up pattern — better or worse?",
      content:
        "Dropping the six between the centre-backs gave us cleaner progression against mid-blocks, though it left the half-spaces exposed on turnovers. Worth sticking with?",
      upvotes: 118,
      repliesCount: 92,
      replies: [],
    },
    {
      id: "ch-3",
      club: "chelsea",
      authorName: "cobham_tracker",
      badge: "CHELSEA",
      time: "2h ago",
      desk: "Academy",
      title: "Cobham's class of 2026: which two make it?",
      content:
        "Looking at the six U19s currently rotating into first-team sessions. Who has the physicality and tactical discipline to stick around past pre-season?",
      upvotes: 84,
      repliesCount: 44,
      replies: [],
    },
    {
      id: "ch-4",
      club: "chelsea",
      authorName: "sw6_matchday",
      badge: "CHELSEA",
      time: "3h ago",
      desk: "Matchday",
      title: "Sunderland away: what does a good result look like?",
      content:
        "Stadium of Light under the lights is never straightforward. Would you take a rotated XI and a draw, or go full strength for momentum?",
      upvotes: 61,
      repliesCount: 28,
      replies: [],
    },
    {
      id: "to-1",
      club: "tottenham",
      authorName: "spursmatt",
      badge: "TOTTENHAM",
      time: "1m ago",
      desk: "Transfers",
      title: "Three signings from a title race — which three?",
      content:
        "De Zerbi said we are three signings away. We clearly need a press-resistant pivot, another left-sided defender who can invert, and a reliable secondary goalscorer. Who fits those profiles in January without paying £80m premiums?",
      upvotes: 198,
      repliesCount: 198,
      replies: [
        {
          author: "lilywhite_press",
          badge: "TOTTENHAM",
          time: "Just now",
          text: "A true six who can receive on the half-turn under pressure changes everything for the full-backs.",
          upvotes: 49,
        },
      ],
    },
    {
      id: "to-2",
      club: "tottenham",
      authorName: "n17_notebook",
      badge: "TOTTENHAM",
      time: "31m ago",
      desk: "Tactics",
      title: "De Zerbi's full-backs: brave, or reckless?",
      content:
        "Progressive passes are up by 14 per 90 since the switch, but transitions down our flanks are conceding big chances. Where is the balance?",
      upvotes: 112,
      repliesCount: 77,
      replies: [],
    },
    {
      id: "to-3",
      club: "tottenham",
      authorName: "lane_faithful",
      badge: "TOTTENHAM",
      time: "1h ago",
      desk: "Matchday",
      title: "Carabao quarter-final: rotate, or go strong?",
      content:
        "With the semi-final within touching distance, there is no excuse to rest key starters in front of a home crowd.",
      upvotes: 95,
      repliesCount: 39,
      replies: [],
    },
    {
      id: "to-4",
      club: "tottenham",
      authorName: "xg_spurs",
      badge: "TOTTENHAM",
      time: "4h ago",
      desk: "Data",
      title: "Progression is up. Is control actually down?",
      content:
        "Our verticality metrics have spiked, yet final-third rest-possession has dipped by 6%. Let's look at the zone 14 numbers.",
      upvotes: 67,
      repliesCount: 25,
      replies: [],
    },
    {
      id: "c-4",
      club: "all",
      authorName: "Vyam Lahoti",
      badge: "WRITER",
      time: "Yesterday",
      desk: "Matchday",
      title: "Which London side finishes highest this season? (Poll)",
      content:
        "Vote below and explain why in the comments. Arsenal have the defensive baseline, Chelsea have the bench depth, Tottenham have the tactical dynamism.",
      upvotes: 412,
      repliesCount: 0,
      poll: {
        total: 2104,
        options: [
          { name: "Arsenal", pct: 54 },
          { name: "Chelsea", pct: 31 },
          { name: "Tottenham", pct: 15 },
        ],
      },
      replies: [],
    },
  ];

  const [posts, setPosts] = useState<Post[]>(initialPosts);

  // Automatically select the club and optional thread when ?club= or ?thread= or initialClub is present
  useEffect(() => {
    const club = (searchParams.get("club") || initialClub)?.toLowerCase();
    const thread = searchParams.get("thread");
    if (club && ["arsenal", "chelsea", "tottenham"].includes(club)) {
      setActiveClub(club);
    } else if (!club) {
      setActiveClub("all");
    }
    setSelectedThreadId(thread || null);
  }, [searchParams, initialClub]);

  // Hydrate Google session and persistent Community threads
  useEffect(() => {
    let active = true;
    fetch("/api/auth/session", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setOauthConfigured(data.oauthConfigured !== false);
        if (data.authenticated && data.user) {
          setIsSubscriber(true);
          setSubscriberName(data.user.name || data.user.email);
          setIsAdmin(data.user.role === "admin");
        }
      })
      .catch(() => {});

    fetch("/api/community/threads")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data?.success || !Array.isArray(data.threads) || data.threads.length === 0) return;
        const dbPosts: Post[] = data.threads.map((t: any) => ({
          id: t.id,
          club: t.club,
          authorName: t.authorName,
          badge: t.isAdmin ? "EDITOR" : "MEMBER",
          time: "Just now",
          desk: t.desk,
          title: t.title,
          content: t.content,
          upvotes: t.upvotes ?? 1,
          repliesCount: (t.replies || []).length,
          replies: (t.replies || []).map((r: any) => ({
            author: r.authorName,
            badge: r.isAdmin ? "EDITOR" : "MEMBER",
            time: "Just now",
            text: r.text,
          })),
        }));
        setPosts((prev) => {
          const seen = new Set(dbPosts.map((p) => p.id));
          return [...dbPosts, ...prev.filter((p) => !seen.has(p.id))];
        });
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const handlePostSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSubscriber) {
      setLoginModalOpen(true);
      return;
    }
    if (!newPostTitle.trim()) return;
    setCommunityError(null);

    try {
      const res = await fetch("/api/community/threads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          action: "create",
          club: activeClub === "all" ? "arsenal" : activeClub,
          desk: "Discussion",
          title: newPostTitle,
          content: newPostTitle,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setCommunityError(json.error || "Unable to create discussion.");
        return;
      }
      const newPost: Post = {
        id: json.thread.id,
        club: json.thread.club,
        authorName: json.thread.authorName,
        badge: json.thread.isAdmin ? "EDITOR" : "MEMBER",
        time: "Just now",
        desk: json.thread.desk,
        title: json.thread.title,
        content: json.thread.content,
        upvotes: json.thread.upvotes ?? 1,
        repliesCount: 0,
        replies: [],
      };
      setPosts([newPost, ...posts]);
      setNewPostTitle("");
    } catch {
      setCommunityError("Network error while creating discussion.");
    }
  };

  const handleAddReply = async (postId: string) => {
    if (!isSubscriber) {
      setLoginModalOpen(true);
      return;
    }
    const text = commentInputs[postId]?.trim();
    if (!text) return;
    setCommunityError(null);

    if (postId.startsWith("thr_")) {
      try {
        const res = await fetch("/api/community/threads", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ action: "reply", threadId: postId, text }),
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          setCommunityError(json.error || "Unable to post reply.");
          return;
        }
      } catch {
        setCommunityError("Network error while posting reply.");
        return;
      }
    }

    setPosts((prev) =>
      prev.map((p) => {
        if (p.id === postId) {
          return {
            ...p,
            repliesCount: p.repliesCount + 1,
            replies: [
              ...p.replies,
              {
                author: subscriberName,
                badge: isAdmin ? "EDITOR" : "MEMBER",
                time: "Just now",
                text,
              },
            ],
          };
        }
        return p;
      })
    );
    setCommentInputs((prev) => ({ ...prev, [postId]: "" }));
  };

  const handleGoogleCommunityLogin = () => {
    if (!oauthConfigured) {
      setCommunityError("Google sign-in via Supabase Auth is temporarily unavailable. Please try again shortly.");
      return;
    }
    window.location.href = `/api/auth/google?redirectTo=${encodeURIComponent(
      activeClub === "all" ? "/community" : `/community/${activeClub}`
    )}`;
  };

  const handleCommunityLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    } catch {
      // ignore
    }
    setIsSubscriber(false);
    setIsAdmin(false);
    setSubscriberName("");
  };

  const parseRelativeMinutes = (timeStr: string): number => {
    const t = timeStr.trim().toLowerCase();
    if (t === "just now") return 0;
    if (t === "yesterday") return 24 * 60;
    const mMatch = t.match(/^(\d+)\s*m\s+ago$/);
    if (mMatch) return Number(mMatch[1]);
    const hMatch = t.match(/^(\d+)\s*h\s+ago$/);
    if (hMatch) return Number(hMatch[1]) * 60;
    const dMatch = t.match(/^(\d+)\s*d\s+ago$/);
    if (dMatch) return Number(dMatch[1]) * 24 * 60;
    return Number.MAX_SAFE_INTEGER;
  };

  const filteredPosts = (
    selectedThreadId
      ? posts.filter((p) => p.id === selectedThreadId)
      : posts.filter((p) => {
          if (activeClub === "all") return true;
          return p.club === activeClub || p.club === "all";
        })
  )
    .slice()
    .sort((a, b) => parseRelativeMinutes(a.time) - parseRelativeMinutes(b.time));

  return (
    <div className="w-full max-w-[1720px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 py-8">
      {/* Header Bar (Subscriber Status & Counter Stats) */}
      <div className="pb-6 border-b border-hairline mb-8 flex flex-wrap items-center justify-end gap-3">
          {isSubscriber ? (
            <div className="bg-green-50 border border-green-200 px-3 py-2 rounded-xs flex items-center gap-2 text-xs font-bold text-green-700">
              <UserCheck className="w-4 h-4 text-green-600" />
              <span>Signed in as @{subscriberName}</span>
              <button
                onClick={handleCommunityLogout}
                className="text-[10px] text-gray-500 hover:text-navy underline ml-1 cursor-pointer"
              >
                Sign out
              </button>
            </div>
          ) : (
            <button
              onClick={() => setLoginModalOpen(true)}
              className="bg-navy hover:bg-indigo text-white px-3.5 py-2 rounded-xs text-xs font-bold transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5 text-ember" />
              <span>Subscriber Log In</span>
            </button>
          )}

          <div className="bg-surface border border-hairline px-3 py-1.5 text-center rounded-xs">
            <span className="block text-[9px] font-extrabold text-muted uppercase">MEMBERS</span>
            <span className="font-display font-black text-base text-navy">4,318</span>
          </div>
          <div className="bg-surface border border-hairline px-3 py-1.5 text-center rounded-xs">
            <span className="block text-[9px] font-extrabold text-muted uppercase">ACTIVE</span>
            <span className="font-display font-black text-base text-green-600">212</span>
          </div>
      </div>

      {/* Club Selector Tabs: Automatically highlights active club if clicked from nav dropdown */}
      <div className="overflow-x-auto scrollbar-none whitespace-nowrap flex items-center gap-2.5 pb-4 sm:pb-6 border-b border-hairline mb-6 sm:mb-8 text-sm font-bold">
        {[
          { key: "all", label: "All Rooms" },
          { key: "arsenal", label: "Arsenal Room", color: "text-[#E8192C]" },
          { key: "chelsea", label: "Chelsea Room", color: "text-[#1C6BB0]" },
          { key: "tottenham", label: "Tottenham Room", color: "text-[#24376B]" },
        ].map((c) => (
          <button
            key={c.key}
            onClick={() => {
              setSelectedThreadId(null);
              setActiveClub(c.key);
              router.push(c.key === "all" ? "/community" : `/community/${c.key}`);
            }}
            className={`shrink-0 px-4 sm:px-5 py-2 sm:py-2.5 rounded-xs transition-colors cursor-pointer text-sm ${
              activeClub === c.key && !selectedThreadId
                ? "bg-navy text-white font-black shadow-xs"
                : "bg-surface hover:bg-gray-200 text-ink"
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Main Community Feed */}
      <div className="w-full">
        {/* Posts Feed */}
        <div className="space-y-6">
          {selectedThreadId ? (
            <div className="flex items-center justify-between pb-3 border-b border-hairline">
              <Link
                href={activeClub === "all" ? "/community" : `/community/${activeClub}`}
                onClick={() => setSelectedThreadId(null)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-navy hover:text-indigo transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>
                  Back to{" "}
                  {activeClub === "all"
                    ? "All Rooms"
                    : `${activeClub.charAt(0).toUpperCase() + activeClub.slice(1)} Room`}
                </span>
              </Link>
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted">
                Direct Thread View
              </span>
            </div>
          ) : (
            /* Post Creation Box with Login Gate */
            <div className="bg-surface border border-hairline p-4 rounded-xs">
            <div className="flex items-center gap-3 mb-2">
              <span className="w-8 h-8 rounded-full bg-navy text-white flex items-center justify-center font-bold text-xs shrink-0">
                {isSubscriber ? subscriberName.charAt(0).toUpperCase() : <Lock className="w-4 h-4 text-ember" />}
              </span>
              <input
                type="text"
                placeholder={
                  isSubscriber
                    ? `Start a topic in the ${activeClub.toUpperCase()} room...`
                    : "Log in to post a topic or comment in the room..."
                }
                value={newPostTitle}
                onClick={() => {
                  if (!isSubscriber) setLoginModalOpen(true);
                }}
                onChange={(e) => setNewPostTitle(e.target.value)}
                className="flex-1 bg-white border border-hairline px-3 py-2 text-xs rounded-xs focus:outline-indigo"
              />
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-hairline text-xs font-semibold text-muted">
              <span className="text-[11px] text-gray-500">
                {isSubscriber
                  ? `Posting to: ${activeClub === "all" ? "Arsenal & All Rooms" : `${activeClub.toUpperCase()} Room`}`
                  : "Authentication required to participate"}
              </span>
              <button
                type="button"
                onClick={handlePostSubmit}
                className="bg-navy text-white font-bold px-4 py-1.5 rounded-xs text-xs hover:bg-indigo transition-colors cursor-pointer flex items-center gap-1.5"
              >
                {isSubscriber ? (
                  <>
                    <Send className="w-3 h-3" />
                    <span>Post to Room</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3 h-3 text-ember" />
                    <span>Log In to Post</span>
                  </>
                )}
              </button>
            </div>
          </div>
          )}

          {/* Posts List */}
          {filteredPosts.map((post) => (
            <div key={post.id} className="bg-white border border-hairline p-6 rounded-xs space-y-4 shadow-2xs">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-navy">@{post.authorName}</span>
                  {post.badge && (
                    <span className="text-[10px] font-black uppercase bg-surface text-muted px-1.5 py-0.5 rounded border border-hairline">
                      {post.badge}
                    </span>
                  )}
                  <span className="text-gray-400">• {post.time}</span>
                </div>
                <span className="text-[10px] font-extrabold uppercase text-ember tracking-wider">
                  #{post.desk}
                </span>
              </div>

              <h2 className="font-headline font-bold text-base sm:text-lg text-ink leading-snug">
                {selectedThreadId ? (
                  post.title
                ) : (
                  <Link
                    href={`/community?club=${post.club === "all" ? activeClub : post.club}&thread=${post.id}`}
                    className="hover:text-indigo transition-colors"
                  >
                    {post.title}
                  </Link>
                )}
              </h2>

              <p className="text-xs sm:text-sm text-[#333] leading-relaxed">
                {post.content}
              </p>

              {/* Poll Rendering if present */}
              {post.poll && (
                <div className="bg-surface p-4 rounded-xs border border-hairline space-y-2 text-xs">
                  {post.poll.options.map((opt) => (
                    <div key={opt.name} className="space-y-1">
                      <div className="flex justify-between font-bold">
                        <span>{opt.name}</span>
                        <span>{opt.pct}%</span>
                      </div>
                      <div className="w-full bg-gray-200 h-2 rounded-xs overflow-hidden">
                        <div
                          className="bg-navy h-full"
                          style={{ width: `${opt.pct}%` }}
                        ></div>
                      </div>
                    </div>
                  ))}
                  <div className="text-[10px] text-muted pt-2 text-right">
                    {post.poll.total.toLocaleString()} votes
                  </div>
                </div>
              )}

              {/* Actions & Comment Count */}
              <div className="flex items-center justify-between pt-3 border-t border-hairline text-xs font-semibold text-muted">
                <div className="flex items-center gap-4">
                  <button className="flex items-center gap-1 hover:text-navy cursor-pointer">
                    <ThumbsUp className="w-3.5 h-3.5" />
                    <span>{post.upvotes}</span>
                  </button>
                  <span className="flex items-center gap-1">
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>{post.repliesCount} comments</span>
                  </span>
                </div>
                <button className="flex items-center gap-1 hover:text-navy cursor-pointer">
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Share</span>
                </button>
              </div>

              {/* Nested Replies */}
              {post.replies && post.replies.length > 0 && (
                <div className="bg-surface p-4 rounded-xs space-y-3 mt-4 border-l-2 border-l-navy">
                  {post.replies.map((reply, ridx) => (
                    <div key={ridx} className="text-xs space-y-1 pb-2 border-b border-hairline last:border-0 last:pb-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-navy">{reply.author}</span>
                        {reply.badge && (
                          <span
                            className={`text-[9px] font-black uppercase px-1 py-0.2 rounded ${
                              reply.badge === "EDITOR"
                                ? "bg-ember text-white"
                                : "bg-white text-muted border border-hairline"
                            }`}
                          >
                            {reply.badge}
                          </span>
                        )}
                        <span className="text-[11px] text-gray-400">• {reply.time}</span>
                      </div>
                      <p className="text-ink leading-relaxed">{reply.text}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Comment Input Box (Login gated) */}
              <div className="pt-3 border-t border-hairline">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder={
                      isSubscriber
                        ? `Reply as @${subscriberName}...`
                        : "Log in to join the conversation and comment..."
                    }
                    value={commentInputs[post.id] || ""}
                    onClick={() => {
                      if (!isSubscriber) setLoginModalOpen(true);
                    }}
                    onChange={(e) =>
                      setCommentInputs((prev) => ({
                        ...prev,
                        [post.id]: e.target.value,
                      }))
                    }
                    className="flex-1 text-xs bg-slate-50 border border-hairline rounded px-3 py-1.5 text-ink focus:outline-navy"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddReply(post.id)}
                    className="bg-navy hover:bg-indigo text-white px-3 py-1.5 rounded text-xs font-bold transition-colors cursor-pointer"
                  >
                    {isSubscriber ? "Reply" : "Log In"}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Subscriber Login Modal */}
      {loginModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-white rounded-xs shadow-2xl border border-hairline overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="bg-[#1D2B45] text-white p-5 flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="bg-[#CE3426] text-white text-[9px] font-black uppercase px-2 py-0.5 rounded-2xs tracking-wider">
                    AUTHENTICATION
                  </span>
                  <span className="text-xs text-gray-300 font-mono">
                    SUBSCRIBER ACCESS
                  </span>
                </div>
                <h3 className="font-display font-black text-xl text-white">
                  Log in to post and comment
                </h3>
                <p className="text-xs text-gray-300 mt-0.5 font-normal">
                  Verified discussion and replies are subscriber-only.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLoginModalOpen(false)}
                className="text-gray-300 hover:text-white p-1 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {communityError && (
                <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700 font-medium">
                  {communityError}
                </div>
              )}

              <div className="p-3 bg-surface border border-hairline rounded text-xs text-muted leading-relaxed flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 shrink-0 text-navy mt-0.5" />
                <span>
                  Three Points London uses Google Authentication for all Community threads, replies, and article comments.
                </span>
              </div>

              <button
                type="button"
                onClick={handleGoogleCommunityLogin}
                className="w-full bg-[#1D2B45] hover:bg-indigo text-white font-display font-extrabold text-xs uppercase tracking-wider py-3 rounded transition-colors cursor-pointer"
              >
                Sign in with Google
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CommunityPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full py-16 text-center text-xs text-muted font-mono">
          Loading Community Rooms...
        </div>
      }
    >
      <CommunityContent />
    </Suspense>
  );
}
