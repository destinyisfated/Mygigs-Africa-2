"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useUser, useAuth } from "@clerk/nextjs";
import {
  Search,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Loader2,
  X,
  Briefcase,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function DashboardPage() {
  const { user } = useUser();
  const { getToken } = useAuth();

  const [gigs, setGigs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [coverLetter, setCoverLetter] = useState("");
  const [selectedGig, setSelectedGig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isFreelancer, setIsFreelancer] = useState(false);

  const [query, setQuery] = useState("");
  const [filterLocation, setFilterLocation] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const gigsPerPage = 12;
  const gigsTopRef = useRef(null);
  const [showFilterBar, setShowFilterBar] = useState(true);

  // Scroll behavior for filter bar
  useEffect(() => {
    let lastScroll = window.scrollY;
    const onScroll = () => {
      const current = window.scrollY;
      if (current > lastScroll && current > 120) {
        setShowFilterBar(false);
      } else {
        setShowFilterBar(true);
      }
      lastScroll = current;
    };
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // animations
  const containerVariants = {
    hidden: {},
    show: {
      transition: { staggerChildren: 0.06 },
    },
  };
  const cardVariants = {
    hidden: { opacity: 0, y: 10, scale: 0.97 },
    show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.3 } },
    exit: { opacity: 0, y: 10, transition: { duration: 0.2 } },
  };

  // Fetch gigs
  useEffect(() => {
    const fetchGigs = async () => {
      try {
        setLoading(true);
        const res = await fetch("http://localhost:8000/core/gigs/");
        if (!res.ok) throw new Error("Failed to fetch gigs");
        const data = await res.json();
        setGigs(data || []);
      } catch (err) {
        console.error("fetch gigs error:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchGigs();
  }, []);

  // Fetch user data + applications
  useEffect(() => {
    const fetchApplications = async () => {
      try {
        const token = await getToken();
        const res = await fetch(
          "http://localhost:8000/core/freelancer/applications/",
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        if (res.ok) {
          const data = await res.json();
          setApplications(data || []);
        }
      } catch (err) {
        console.error("error fetching applications:", err);
      }
    };

    const detectRole = async () => {
      try {
        const token = await getToken();
        const res = await fetch("http://localhost:8000/core/user/role/", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          if (data.role === "freelancer") {
            setIsFreelancer(true);
            fetchApplications();
          }
        }
      } catch (err) {
        console.error("role detection error:", err);
      }
    };
    if (user) detectRole();
  }, [user, getToken]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return gigs
      .filter((g) => (filterCategory ? g.category === filterCategory : true))
      .filter((g) =>
        filterLocation
          ? g.location?.toLowerCase().includes(filterLocation.toLowerCase())
          : true
      )
      .filter((g) => {
        if (!q) return true;
        return (
          g.title?.toLowerCase().includes(q) ||
          g.description?.toLowerCase().includes(q)
        );
      });
  }, [gigs, query, filterCategory, filterLocation]);

  useEffect(() => setCurrentPage(1), [filtered.length, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / gigsPerPage));
  const currentGigs = filtered.slice(
    (currentPage - 1) * gigsPerPage,
    currentPage * gigsPerPage
  );

  useEffect(() => {
    if (gigsTopRef.current) {
      setTimeout(() => {
        gigsTopRef.current.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 50);
    }
  }, [currentPage]);

  const handleApply = async (e) => {
    e.preventDefault();
    if (!selectedGig) return alert("Select a gig to apply for.");
    if (!coverLetter?.trim()) return alert("Cover letter required.");
    setLoading(true);
    try {
      const token = await getToken({ template: "default" });
      const res = await fetch("http://localhost:8000/core/apply/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          gig: selectedGig.id,
          cover_letter: coverLetter,
        }),
      });
      if (res.ok) {
        alert("Application submitted!");
        setCoverLetter("");
        setSelectedGig(null);
      } else {
        alert("Failed to submit.");
      }
    } finally {
      setLoading(false);
    }
  };

  const getPageWindow = () => {
    const maxShow = 7;
    if (totalPages <= maxShow)
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    const half = Math.floor(maxShow / 2);
    let start = Math.max(1, currentPage - half);
    let end = Math.min(totalPages, start + maxShow - 1);
    if (end - start + 1 < maxShow) start = Math.max(1, end - maxShow + 1);
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  };

  const categories = useMemo(() => {
    const s = new Set();
    gigs.forEach((g) => g.category && s.add(g.category));
    return Array.from(s);
  }, [gigs]);

  const CreatorBadge = ({ creator }) => {
    const name =
      creator?.name || creator?.email || creator?.username || "Unknown";
    return (
      <div className="inline-flex items-center gap-3">
        <div className="w-9 h-9 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 font-semibold">
          {creator?.image ? (
            <img
              src={creator.image}
              alt={name}
              className="w-full h-full object-cover rounded-full"
            />
          ) : (
            <span>{name.charAt(0).toUpperCase()}</span>
          )}
        </div>
        <div className="text-sm leading-tight">
          <p className="font-medium text-gray-800">{name}</p>
          <p className="text-gray-500 text-xs">
            {creator?.email?.slice(0, 25) || ""}
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white pb-12">
      <div className="max-w-7xl mx-auto px-4 md:px-8 lg:px-12 pt-8">
        <header className="mb-4">
          <h1 className="text-3xl font-extrabold text-slate-900">
            {isFreelancer ? "Freelancer Dashboard" : "Explore Gigs"}
          </h1>
        </header>

        {/* Sticky / Animated Filter Bar */}
        <motion.div
          animate={
            showFilterBar ? { y: 0, opacity: 1 } : { y: -80, opacity: 0 }
          }
          transition={{ duration: 0.4, ease: "easeInOut" }}
          className="sticky top-4 z-50"
        >
          <div className="backdrop-blur-md bg-white/70 border border-slate-200 rounded-2xl shadow-sm p-3 flex flex-col sm:flex-row flex-wrap gap-3">
            {/* Search */}
            <div className="relative flex-1 min-w-[200px]">
              <Search
                className="absolute left-3 top-3 text-slate-400"
                size={18}
              />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search gigs..."
                className="w-full pl-10 pr-3 py-3 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-indigo-400 focus:outline-none"
              />
            </div>
            {/* Category */}
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="pl-3 pr-3 py-3 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-indigo-400 min-w-[180px]"
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            {/* Location */}
            <div className="relative min-w-[180px]">
              <MapPin
                className="absolute left-3 top-3 text-slate-400"
                size={18}
              />
              <input
                value={filterLocation}
                onChange={(e) => setFilterLocation(e.target.value)}
                placeholder="Location"
                className="w-full pl-10 pr-3 py-3 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-indigo-400 focus:outline-none"
              />
            </div>
          </div>
        </motion.div>

        <div ref={gigsTopRef} className="pt-8" />

        {/* Gig Cards */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6 mt-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="bg-white h-72 rounded-2xl animate-pulse"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center text-slate-600 py-10">No gigs found.</div>
        ) : (
          <motion.div
            className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-6 mt-6"
            variants={containerVariants}
            initial="hidden"
            animate="show"
          >
            {currentGigs.map((gig) => (
              <motion.div
                key={gig.id}
                variants={cardVariants}
                className="bg-white rounded-2xl border shadow-sm overflow-hidden flex flex-col hover:shadow-md transition-all duration-300"
              >
                <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                  {gig.image ? (
                    <img
                      src={`http://localhost:8000${gig.image}`}
                      alt={gig.title}
                      className="object-cover w-full h-full"
                    />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center text-gray-400 text-sm">
                      No Image
                    </div>
                  )}
                </div>
                <div className="p-4 flex flex-col justify-between flex-1">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900 line-clamp-2">
                      {gig.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 line-clamp-3">
                      {gig.description}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-xs text-slate-500 flex items-center gap-1">
                      <MapPin size={14} /> {gig.location || "Remote"}
                    </span>
                    <span className="bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full text-xs font-semibold">
                      KSh {gig.price || "—"}
                    </span>
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <CreatorBadge
                      creator={
                        gig.creator || {
                          name: gig.creator_name,
                          email: gig.creator_email,
                        }
                      }
                    />
                    <button
                      onClick={() => setSelectedGig(gig)}
                      className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm hover:bg-indigo-700 transition-colors"
                    >
                      Apply
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}

        {/* Pagination */}
        {!loading && filtered.length > gigsPerPage && (
          <div className="mt-10 flex justify-center gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className={`p-2 rounded-full border bg-white shadow-sm ${
                currentPage === 1
                  ? "opacity-50 cursor-not-allowed"
                  : "hover:bg-slate-50"
              }`}
            >
              <ChevronLeft size={18} />
            </button>
            {getPageWindow().map((p) => (
              <button
                key={p}
                onClick={() => setCurrentPage(p)}
                className={`px-3 py-1 rounded-lg text-sm font-medium ${
                  currentPage === p
                    ? "bg-indigo-600 text-white"
                    : "bg-white border hover:bg-slate-50"
                }`}
              >
                {p}
              </button>
            ))}
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className={`p-2 rounded-full border bg-white shadow-sm ${
                currentPage === totalPages
                  ? "opacity-50 cursor-not-allowed"
                  : "hover:bg-slate-50"
              }`}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}

        {/* Apply Modal (unchanged) */}
        <AnimatePresence>
          {selectedGig && (
            <motion.div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <motion.div
                initial={{ y: 20, scale: 0.98 }}
                animate={{ y: 0, scale: 1 }}
                exit={{ y: 20, scale: 0.98 }}
                transition={{ type: "spring", stiffness: 180, damping: 18 }}
                className="w-full max-w-xl bg-white rounded-2xl shadow-2xl p-6"
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-xl font-semibold">
                      Apply for {selectedGig.title}
                    </h3>
                    <p className="text-sm text-slate-500 mt-1">
                      Posted by{" "}
                      {selectedGig.creator?.name || selectedGig.creator_name}
                    </p>
                  </div>
                  <button
                    onClick={() => setSelectedGig(null)}
                    className="text-slate-500 hover:text-slate-700 p-2 rounded"
                  >
                    <X />
                  </button>
                </div>

                <form onSubmit={handleApply} className="space-y-4">
                  <textarea
                    className="w-full border rounded-xl p-3 focus:ring-2 focus:ring-indigo-400"
                    placeholder="Write your cover letter..."
                    rows={6}
                    value={coverLetter}
                    onChange={(e) => setCoverLetter(e.target.value)}
                  />
                  <div className="flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedGig(null)}
                      className="px-4 py-2 rounded-xl border hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="px-5 py-2 rounded-xl bg-indigo-600 text-white flex items-center gap-2"
                    >
                      {loading && <Loader2 className="animate-spin" />}
                      Submit Application
                    </button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
