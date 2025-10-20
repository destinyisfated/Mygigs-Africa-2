"use client";

import React, { useEffect, useState } from "react";
import { useUser, useAuth } from "@clerk/nextjs";

export default function DashboardPage() {
  const { user } = useUser();
  const { getToken } = useAuth();
  const [gigs, setGigs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [coverLetter, setCoverLetter] = useState("");
  const [selectedGigId, setSelectedGigId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [isFreelancer, setIsFreelancer] = useState(false);

  // Fetch gigs (for normal users)
  useEffect(() => {
    const fetchGigs = async () => {
      try {
        const res = await fetch(`http://localhost:8000/core/gigs/`);
        if (!res.ok) throw new Error("Failed to fetch gigs");
        const data = await res.json();
        setGigs(data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchGigs();
  }, []);

  // Fetch freelancer applications (for freelancers)
  useEffect(() => {
    const fetchApplications = async () => {
      try {
        const token = await getToken();
        const res = await fetch(
          `http://localhost:8000/core/freelancer/applications/`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        if (res.ok) {
          const data = await res.json();
          setApplications(data);
        }
      } catch (err) {
        console.error("Error fetching applications:", err);
      }
    };

    // Detect freelancer role (Clerk metadata or backend lookup)
    const checkRole = async () => {
      const token = await getToken();
      const res = await fetch(`http://localhost:8000/core/user/role/`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.role === "freelancer") {
          setIsFreelancer(true);
          fetchApplications();
        }
      }
    };
    if (user) checkRole();
  }, [user, getToken]);

  // Apply for a gig
  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGigId) return alert("Select a gig to apply for.");
    if (!coverLetter) return alert("Cover letter is required.");
    setLoading(true);

    try {
      const token = await getToken({ template: "default" });
      const res = await fetch(`http://localhost:8000/core/apply/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ gig: selectedGigId, cover_letter: coverLetter }),
      });

      if (res.ok) {
        alert("Application submitted successfully!");
        setCoverLetter("");
        setSelectedGigId(null);
      } else {
        const data = await res.json();
        alert(data.detail || "Failed to submit application");
      }
    } catch (err) {
      console.error(err);
      alert("An error occurred while applying.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <h1 className="text-3xl font-bold mb-8 text-gray-800">
        {isFreelancer ? "Freelancer Dashboard" : "Available Gigs"}
      </h1>

      {/* User View: Gigs List */}
      {!isFreelancer && (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {gigs.map((gig: any) => (
            <div
              key={gig.id}
              className="bg-white p-5 rounded-2xl shadow hover:shadow-lg transition"
            >
              <h2 className="font-semibold text-lg mb-2">{gig.title}</h2>
              <p className="text-gray-600 mb-2 line-clamp-3">
                {gig.description}
              </p>
              <p className="text-sm text-gray-500 mb-3">
                Location: {gig.location}
              </p>
              <button
                onClick={() => setSelectedGigId(gig.id)}
                className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700"
              >
                Apply for Gig
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Application Form */}
      {selectedGigId && !isFreelancer && (
        <form
          onSubmit={handleApply}
          className="bg-white mt-8 p-6 rounded-xl shadow-md max-w-md"
        >
          <h3 className="text-lg font-bold mb-3">Apply for Gig #{selectedGigId}</h3>
          <textarea
            className="w-full border p-3 rounded mb-3"
            placeholder="Enter your cover letter..."
            value={coverLetter}
            onChange={(e) => setCoverLetter(e.target.value)}
            rows={4}
          />
          <div className="flex gap-3">
            <button
              type="submit"
              disabled={loading}
              className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
            >
              {loading ? "Submitting..." : "Submit Application"}
            </button>
            <button
              type="button"
              onClick={() => setSelectedGigId(null)}
              className="bg-gray-300 px-4 py-2 rounded hover:bg-gray-400"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Freelancer View: Applications */}
      {isFreelancer && (
        <div className="bg-white p-6 rounded-2xl shadow-md">
          <h2 className="text-2xl font-semibold mb-5">Applications to My Gigs</h2>
          {applications.length === 0 ? (
            <p className="text-gray-500">No applications yet.</p>
          ) : (
            <table className="min-w-full border-collapse">
              <thead>
                <tr className="border-b text-left">
                  <th className="p-2">Gig</th>
                  <th className="p-2">Applicant</th>
                  <th className="p-2">Cover Letter</th>
                  <th className="p-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((app: any) => (
                  <tr key={app.id} className="border-b hover:bg-gray-50">
                    <td className="p-2">{app.gig_title}</td>
                    <td className="p-2">{app.applicant_name}</td>
                    <td className="p-2 text-sm text-gray-600">
                      {app.cover_letter.slice(0, 80)}...
                    </td>
                    <td className="p-2">
                      <span
                        className={`px-2 py-1 rounded text-xs font-medium ${
                          app.status === "HIRED"
                            ? "bg-green-100 text-green-700"
                            : app.status === "REJECTED"
                            ? "bg-red-100 text-red-700"
                            : "bg-yellow-100 text-yellow-700"
                        }`}
                      >
                        {app.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
