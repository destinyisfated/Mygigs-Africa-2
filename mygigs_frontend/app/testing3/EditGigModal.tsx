import React, { useState } from "react";
import { useUser } from "@clerk/clerk-react";

const EditGigModal = ({ gig, isOpen, onClose, onUpdate }) => {
  const { user } = useUser();
  const [formData, setFormData] = useState({
    title: gig.title,
    description: gig.description,
    price: gig.price,
    location: gig.location,
  });
  const [image, setImage] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const token = await user.getToken();
      const data = new FormData();
      for (const key in formData) {
        data.append(key, formData[key]);
      }
      if (image) data.append("image", image);

      const response = await fetch(`http://localhost:8000/core/freelancer/gig/${gig.id}/update/`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: data,
      });

      if (response.ok) {
        const updatedGig = await response.json();
        onUpdate(updatedGig); // Update parent UI
        onClose();
      } else {
        console.error("❌ Failed to update gig:", await response.text());
      }
    } catch (error) {
      console.error("❌ Error updating gig:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-lg p-6 w-full max-w-lg relative">
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-gray-500 hover:text-red-500"
        >
          ✕
        </button>

        <h2 className="text-xl font-semibold mb-4">Edit Gig</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            name="title"
            value={formData.title}
            onChange={handleChange}
            placeholder="Gig Title"
            className="w-full border p-2 rounded-lg"
            required
          />
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            placeholder="Description"
            className="w-full border p-2 rounded-lg"
            rows="3"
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

          <div>
            <label className="block mb-1 font-medium">Gig Image</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setImage(e.target.files[0])}
              className="w-full"
            />
            {gig.image && (
              <img
                src={gig.image}
                alt="Current gig"
                className="mt-2 w-24 h-24 object-cover rounded-lg"
              />
            )}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition"
          >
            {isLoading ? "Saving..." : "Save Changes"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default EditGigModal;
