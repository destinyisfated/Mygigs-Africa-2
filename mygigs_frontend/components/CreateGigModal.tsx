"use client";

import { useState, useCallback, useEffect } from "react";
import {
  ChevronDown,
  Briefcase,
  Image as ImageIcon,
  Eye,
  EyeOff,
  X, // Added for close button
  Loader2, // Added for loading spinner
} from "lucide-react";
import { useUser, useAuth } from "@clerk/nextjs";

// Renamed the component to CreateGigModal and added isOpen/onClose props
const CreateGigModal = ({ isOpen, onClose, onGigCreated }) => {
  // --- EXISTING LOGIC/STATE FROM ORIGINAL COMPONENT ---
  const [gigData, setGigData] = useState({
    title: "",
    description: "",
    category: "",
    price: "",
    location: "",
  });

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [showPreview, setShowPreview] = useState(false);

  const [message, setMessage] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setGigData((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const { getToken } = useAuth(); // 👈 get token from Clerk

  // Reset all form state when the modal is opened/closed
  const resetForm = useCallback(() => {
    setGigData({
      title: "",
      description: "",
      category: "",
      price: "",
      location: "",
    });
    setImageFile(null);
    setImagePreview(null);
    setShowPreview(false);
    setMessage(null);
    setLoading(false);
  }, []);

  // Hook to reset form when modal closes
  useEffect(() => {
    if (!isOpen) {
      resetForm();
    }
  }, [isOpen, resetForm]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    const requiredFields = [
      "title",
      "description",
      "category",
      "price",
      "location",
    ];
    const missingFields = requiredFields.filter((field) => !gigData[field]);

    if (missingFields.length > 0 || !imageFile) {
      setMessage({
        type: "error",
        text: "Please fill in all required fields and upload an image.",
      });
      setLoading(false);
      return;
    }

    const formData = new FormData();
    formData.append("title", gigData.title);
    formData.append("description", gigData.description);
    formData.append("category", gigData.category);
    formData.append("price", gigData.price);
    formData.append("location", gigData.location);
    formData.append("image", imageFile);

    try {
      const token = await getToken(); // 👈 Retrieve Clerk token

      const response = await fetch("http://localhost:8000/core/create-gig/", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`, // 👈 Send token to Django
        },
        body: formData,
      });

      if (response.ok) {
        setMessage({
          type: "success",
          text: "Gig created successfully! Closing...",
        });

        // The original code reset the form fields here.
        // We'll let the useEffect hook handle the full reset when the modal closes.

        // onGigCreated is a new prop to run a callback on the parent page
        if (onGigCreated) onGigCreated();

        setTimeout(() => {
          onClose(); // Close the modal instead of calling onBack
        }, 1500);
      } else {
        const errorData = await response.json();
        const errorMessage = errorData.detail || "Failed to create gig.";
        setMessage({ type: "error", text: errorMessage });
      }
    } catch (error) {
      console.error("Network error:", error);
      setMessage({
        type: "error",
        text: "A network error occurred. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const { isLoaded, isSignedIn } = useUser();

  if (!isLoaded || !isSignedIn) {
    return null; // Return null if not signed in or loading user data
  }
  // --- END OF EXISTING LOGIC/STATE ---

  // Do not render the modal component if it is not open
  if (!isOpen) {
    return null;
  }

  // MODAL UI AND STYLING
  return (
    // Backdrop for the modal
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900 bg-opacity-75 backdrop-blur-sm p-4">
      <style>
        {`
          /* Add subtle scrollbar styling for the modal content */
          .modal-content-scroll::-webkit-scrollbar {
              width: 6px;
          }
          .modal-content-scroll::-webkit-scrollbar-thumb {
              background-color: #f97316; /* Orange-500 */
              border-radius: 3px;
          }
          .modal-content-scroll::-webkit-scrollbar-track {
              background-color: #f3f4f6; /* Gray-100 */
          }
        `}
      </style>

      {/* Modal Container */}
      <div
        className="relative w-full max-w-2xl mx-auto bg-white rounded-2xl shadow-2xl border border-gray-100 transform transition-all duration-300 ease-out scale-100 opacity-100"
        onClick={(e) => e.stopPropagation()} // Prevent clicking the container from closing the modal
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 transition-colors p-1 rounded-full bg-white hover:bg-gray-100 z-10"
          aria-label="Close modal"
        >
          <X size={20} />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 p-6 border-b border-gray-100">
          <div className="p-2 bg-orange-100 rounded-lg text-orange-600">
            <Briefcase size={24} />
          </div>
          <h1 className="text-2xl font-extrabold text-gray-900">
            Create a New Gig
          </h1>
        </div>

        {/* Scrollable Form Content */}
        <div className="modal-content-scroll overflow-y-auto max-h-[80vh] p-6 space-y-8">
          {/* Live Preview Toggle */}
          <div className="text-right">
            <button
              onClick={() => setShowPreview(!showPreview)}
              className="flex items-center ml-auto gap-1 text-sm font-semibold text-orange-600 hover:text-orange-700 transition-colors"
            >
              {showPreview ? <EyeOff size={16} /> : <Eye size={16} />}
              {showPreview ? "Hide Live Preview" : "Show Live Preview"}
            </button>
          </div>

          {/* Live Preview Section */}
          {showPreview && (
            <div className="border-2 border-orange-200 border-dashed rounded-xl p-4 transition-all duration-300 ease-in-out bg-orange-50/50 shadow-inner">
              <h2 className="text-lg font-bold text-orange-800 mb-3">
                Gig Preview
              </h2>
              <div className="bg-white rounded-lg overflow-hidden shadow-xl transition-shadow hover:shadow-2xl">
                {imagePreview ? (
                  <img
                    src={imagePreview}
                    alt="Gig Preview"
                    className="w-full h-48 object-cover"
                  />
                ) : (
                  <div className="w-full h-48 bg-gray-100 flex items-center justify-center text-gray-400">
                    <ImageIcon size={48} />
                  </div>
                )}
                <div className="p-4 space-y-2">
                  <h3 className="text-xl font-bold text-gray-900">
                    {gigData.title || "Your Awesome Gig Title"}
                  </h3>
                  <p className="text-sm text-gray-600 line-clamp-2">
                    {gigData.description ||
                      "Detailed description of the service you offer..."}
                  </p>
                  <div className="flex justify-between items-center pt-2">
                    <p className="text-xl font-extrabold text-orange-600">
                      KSh {gigData.price || "0.00"}
                    </p>
                    <div className="flex flex-wrap gap-2 text-xs">
                      <span className="bg-orange-500/10 text-orange-700 font-medium rounded-full px-3 py-1">
                        {gigData.category || "Category"}
                      </span>
                      <span className="text-gray-500 font-medium px-2 py-1">
                        @{gigData.location || "Location"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Gig Creation Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            <InputField
              id="title"
              label="Gig Title"
              placeholder="e.g., I will design a modern logo for your brand"
              value={gigData.title}
              onChange={handleInputChange}
            />

            <TextAreaField
              id="description"
              label="Gig Description"
              placeholder="Describe your gig in detail (e.g., deliverables, process, experience)..."
              value={gigData.description}
              onChange={handleInputChange}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <SelectField
                id="category"
                label="Category"
                value={gigData.category}
                onChange={handleInputChange}
              >
                <option value="">Select a category</option>
                <option value="Web Development">Web Development</option>
                <option value="Graphic Design">Graphic Design</option>
                <option value="Content Writing">Content Writing</option>
                <option value="Digital Marketing">Digital Marketing</option>
              </SelectField>

              <InputField
                id="price"
                label="Price (KSh)"
                type="number"
                placeholder="e.g., 50.00"
                value={gigData.price}
                onChange={handleInputChange}
                step="0.01"
              />
            </div>

            <InputField
              id="location"
              label="Location"
              placeholder="e.g., Nairobi, Kenya (for local services)"
              value={gigData.location}
              onChange={handleInputChange}
            />

            {/* Image Upload Field */}
            <div>
              <label
                htmlFor="image-upload"
                className="block text-sm font-semibold text-gray-700 mb-2"
              >
                Gig Image (Required)
              </label>
              <div className="flex items-center gap-4">
                <label htmlFor="image-upload" className="cursor-pointer">
                  <input
                    type="file"
                    id="image-upload"
                    name="image"
                    className="hidden"
                    accept="image/*"
                    onChange={handleImageChange}
                    required
                  />
                  <div className="bg-orange-500 hover:bg-orange-600 text-white font-bold py-2 px-4 rounded-lg shadow-md transition-colors duration-200 flex items-center gap-2">
                    <ImageIcon size={18} />
                    {imageFile ? "Change Image" : "Upload Image"}
                  </div>
                </label>
                {imagePreview && (
                  <>
                    <div className="w-16 h-16 overflow-hidden rounded-lg border-2 border-orange-500 flex-shrink-0 shadow-sm">
                      <img
                        src={imagePreview}
                        alt="Gig Preview"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <span className="text-sm text-gray-600 truncate max-w-[200px]">
                      {imageFile.name}
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Message Alert */}
            {message && (
              <div
                className={`p-4 rounded-lg font-medium ${
                  message.type === "success"
                    ? "bg-green-100 text-green-800 border border-green-300"
                    : "bg-red-100 text-red-800 border border-red-300"
                }`}
              >
                {message.text}
              </div>
            )}

            {/* Submit Button */}
            <div className="pt-4 sticky bottom-0 bg-white/90 backdrop-blur-sm -mx-6 px-6 pb-6 border-t border-gray-100">
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-orange-600 hover:bg-orange-700 text-white font-extrabold py-3 rounded-xl transition-all duration-200 shadow-lg shadow-orange-500/50 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <Loader2 size={20} className="animate-spin" />
                    Processing...
                  </>
                ) : (
                  "Create Gig Listing"
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CreateGigModal;

// --- Helper Components for Cleaner UI Code ---

const InputField = ({ id, label, value, onChange, ...props }) => (
  <div>
    <label
      htmlFor={id}
      className="block text-sm font-semibold text-gray-700 mb-2"
    >
      {label}
    </label>
    <input
      type="text"
      id={id}
      name={id}
      value={value}
      onChange={onChange}
      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg bg-gray-50 focus:outline-none focus:ring-2 focus:ring-orange-500 transition-colors"
      required
      {...props}
    />
  </div>
);

const TextAreaField = ({ id, label, value, onChange, ...props }) => (
  <div>
    <label
      htmlFor={id}
      className="block text-sm font-semibold text-gray-700 mb-2"
    >
      {label}
    </label>
    <textarea
      id={id}
      name={id}
      value={value}
      onChange={onChange}
      rows="4"
      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg bg-gray-50 focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none transition-colors"
      required
      {...props}
    ></textarea>
  </div>
);

const SelectField = ({ id, label, value, onChange, children }) => (
  <div>
    <label
      htmlFor={id}
      className="block text-sm font-semibold text-gray-700 mb-2"
    >
      {label}
    </label>
    <div className="relative">
      <select
        id={id}
        name={id}
        value={value}
        onChange={onChange}
        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg appearance-none bg-gray-50 focus:outline-none focus:ring-2 focus:ring-orange-500 transition-colors"
        required
      >
        {children}
      </select>
      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
    </div>
  </div>
);
