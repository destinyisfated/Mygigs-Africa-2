"use client";
import React, { useEffect, useState } from "react";
import { useUser, useAuth } from "@clerk/nextjs";
import { Pencil, Trash2, Loader2, PlusCircle } from "lucide-react";

export default function FreelancerGigs() {
  const { user } = useUser();
  const { getToken } = useAuth();
  const [gigs, setGigs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingGig, setEditingGig] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    price: "",
    location: "",
    image: null,
  });

  // 🔹 Fetch gigs belonging to the authenticated freelancer
  const fetchGigs = async () => {
    try {
      setLoading(true);
      const token = await getToken();
      const res = await fetch("http://localhost:8000/core/freelancer/gigs/", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setGigs(data);
    } catch (error) {
      console.error("❌ Error fetching gigs:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) fetchGigs();
  }, [user]);

  // 🔹 Handle input change for forms
  const handleChange = (e) => {
    if (e.target.name === "image") {
      setFormData({ ...formData, image: e.target.files[0] });
    } else {
      setFormData({ ...formData, [e.target.name]: e.target.value });
    }
  };

  // 🔹 CREATE Gig
  const handleCreateGig = async (e) => {
    e.preventDefault();
    try {
      const token = await getToken();
      const form = new FormData();
      Object.entries(formData).forEach(([key, value]) => form.append(key, value));

      const res = await fetch("http://localhost:8000/core/create-gig/", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });

      const newGig = await res.json();
      if (res.ok) {
        setGigs([...gigs, newGig]);
        setShowCreateModal(false);
        setFormData({ title: "", description: "", price: "", location: "", image: null });
      } else {
        alert("Failed to create gig. Please check your input.");
      }
    } catch (error) {
      console.error("❌ Error creating gig:", error);
    }
  };

  // 🔹 UPDATE Gig
  const handleUpdateGig = async (e) => {
    e.preventDefault();
    try {
      const token = await getToken();
      const res = await fetch(`http://localhost:8000/core/freelancer/gig/${editingGig.id}/update/`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });
      const updated = await res.json();
      if (res.ok) {
        setGigs(gigs.map((gig) => (gig.id === updated.id ? updated : gig)));
        setEditingGig(null);
      } else {
        alert("Failed to update gig.");
      }
    } catch (error) {
      console.error("❌ Error updating gig:", error);
    }
  };

  // 🔹 DELETE Gig
  const handleDeleteGig = async (gigId) => {
    if (!confirm("Are you sure you want to delete this gig?")) return;
    try {
      const token = await getToken();
      await fetch(`http://localhost:8000/core/freelancer/gig/${gigId}/delete/`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      setGigs(gigs.filter((gig) => gig.id !== gigId));
    } catch (error) {
      console.error("❌ Error deleting gig:", error);
    }
  };

  // 🔹 Editing handler
  const handleEditClick = (gig) => {
    setEditingGig(gig);
    setFormData({
      title: gig.title,
      description: gig.description,
      price: gig.price,
      location: gig.location,
      image: null,
    });
  };

  // 🔹 UI
  if (loading)
    return (
      <div className="flex justify-center items-center py-10 text-gray-600">
        <Loader2 className="animate-spin mr-2" /> Loading your gigs...
      </div>
    );

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-semibold">🎨 Your Gigs</h1>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm"
        >
          <PlusCircle size={18} /> New Gig
        </button>
      </div>

      {gigs.length === 0 ? (
        <p className="text-gray-500">You haven’t created any gigs yet.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {gigs.map((gig) => (
            <div
              key={gig.id}
              className="bg-white shadow-md rounded-2xl p-4 flex flex-col justify-between border border-gray-100"
            >
              <div>
                {gig.image && (
                  <img
                    src={gig.image}
                    alt={gig.title}
                    className="rounded-xl w-full h-40 object-cover mb-3"
                  />
                )}
                <h2 className="text-lg font-bold text-gray-800">{gig.title}</h2>
                <p className="text-sm text-gray-600 mb-2">{gig.description}</p>
                <p className="text-sm text-gray-500 mb-1">
                  💰 <strong>${gig.price}</strong>
                </p>
                <p className="text-sm text-gray-500">
                  📍 <strong>{gig.location}</strong>
                </p>
              </div>

              <div className="flex justify-end mt-3 gap-3">
                <button
                  onClick={() => handleEditClick(gig)}
                  className="flex items-center gap-1 text-blue-600 hover:text-blue-800 text-sm"
                >
                  <Pencil size={16} /> Edit
                </button>
                <button
                  onClick={() => handleDeleteGig(gig.id)}
                  className="flex items-center gap-1 text-red-600 hover:text-red-800 text-sm"
                >
                  <Trash2 size={16} /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 🟩 Create Gig Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex justify-center items-center">
          <div className="bg-white rounded-xl p-6 w-[400px]">
            <h2 className="text-lg font-semibold mb-4">Create New Gig</h2>
            <form onSubmit={handleCreateGig} className="space-y-3">
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="Title"
                className="w-full border p-2 rounded-lg"
                required
              />
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Description"
                className="w-full border p-2 rounded-lg"
                required
              />
              <input
                type="number"
                name="price"
                value={formData.price}
                onChange={handleChange}
                placeholder="Price"
                className="w-full border p-2 rounded-lg"
                required
              />
              <input
                type="text"
                name="location"
                value={formData.location}
                onChange={handleChange}
                placeholder="Location"
                className="w-full border p-2 rounded-lg"
                required
              />
              <input
                type="file"
                name="image"
                accept="image/*"
                onChange={handleChange}
                className="w-full border p-2 rounded-lg"
              />
              <div className="flex justify-end gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 bg-gray-200 rounded-lg text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 🟦 Edit Gig Modal */}
      {editingGig && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex justify-center items-center">
          <div className="bg-white rounded-xl p-6 w-[400px]">
            <h2 className="text-lg font-semibold mb-4">Edit Gig</h2>
            <form onSubmit={handleUpdateGig} className="space-y-3">
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                className="w-full border p-2 rounded-lg"
                required
              />
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                className="w-full border p-2 rounded-lg"
                required
              />
              <input
                type="number"
                name="price"
                value={formData.price}
                onChange={handleChange}
                className="w-full border p-2 rounded-lg"
                required
              />
              <input
                type="text"
                name="location"
                value={formData.location}
                onChange={handleChange}
                className="w-full border p-2 rounded-lg"
                required
              />
              <div className="flex justify-end gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => setEditingGig(null)}
                  className="px-4 py-2 bg-gray-200 rounded-lg text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
