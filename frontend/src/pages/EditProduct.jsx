
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import api from "../api/axios";
import { getErrorMessage } from "../utils/errorHandler";

import "./EditProduct.css";

const EditProduct = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const user = useSelector((state) => state.auth.user);

    const [formData, setFormData] = useState({
        title: "",
        description: "",
        price: "",
        category: "",
        image: null,
    });

    const [categories, setCategories] = useState([]);

    const [currentImage, setCurrentImage] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);

    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(false);
    const [generatingDescription, setGeneratingDescription] =
        useState(false);

    const [hasGenerated, setHasGenerated] = useState(false);

    const [error, setError] = useState("");

    // Fetch product and categories
    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                setError("");

                const [productResponse, categoryResponse] =
                    await Promise.all([
                        api.get(`products/${id}/`),
                        api.get("products/categories/"),
                    ]);

                const product = productResponse.data;

                const sellerId =
                    typeof product.seller === "object"
                        ? product.seller?.id
                        : product.seller;

                // Check product ownership
                if (
                    !user?.id ||
                    !sellerId ||
                    String(sellerId) !== String(user.id)
                ) {
                    navigate("/products", { replace: true });
                    return;
                }

                setFormData({
                    title: product.title || "",
                    description: product.description || "",
                    price: product.price || "",
                    category: product.category || "",
                    image: null,
                });

                setCurrentImage(product.image_url || null);

                setCategories(categoryResponse.data);

            } catch (error) {
                console.error(
                    "Edit product error:",
                    error.response?.data || error.message
                );

                const formattedError = getErrorMessage(error);

                setError(
                    formattedError.message ||
                    "Failed to load product."
                );

            } finally {
                setLoading(false);
            }
        };

        fetchData();

    }, [id, user?.id, navigate]);


    // Handle input changes
    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previousData) => ({
            ...previousData,
            [name]: value,
        }));

        if (["title", "price", "category"].includes(name)) {
            setHasGenerated(false);
        }

        setError("");
    };


    // Handle image selection
    const handleImageChange = (event) => {
        const file = event.target.files[0];

        if (!file) {
            return;
        }

        if (!file.type.startsWith("image/")) {
            setError("Please select a valid image.");
            event.target.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setError("Image size must be less than 5MB.");
            event.target.value = "";
            return;
        }

        setFormData((previousData) => ({
            ...previousData,
            image: file,
        }));

        const previewUrl = URL.createObjectURL(file);

        setImagePreview(previewUrl);

        setError("");
    };


    // Generate AI Description using Groq API
    const generateDescription = async () => {

        if (!formData.title.trim()) {
            setError("Please enter product title.");
            return;
        }

        if (
            !formData.price ||
            Number(formData.price) <= 0
        ) {
            setError("Please enter a valid price.");
            return;
        }

        if (!formData.category) {
            setError("Please select a category.");
            return;
        }

        const selectedCategory = categories.find(
            (category) =>
                String(category.id) === String(formData.category)
        );

        if (!selectedCategory) {
            setError("Invalid category selected.");
            return;
        }

        try {
            setGeneratingDescription(true);
            setError("");

            const response = await api.post(
                "ai/generate-description/",
                {
                    title: formData.title.trim(),
                    price: formData.price,
                    category: selectedCategory.name,
                }
            );

            const description = response.data.description;

            if (!description) {
                throw new Error("AI returned an empty description.");
            }

            setFormData((previousData) => ({
                ...previousData,
                description: description.trim(),
            }));

            setHasGenerated(true);

        } catch (error) {
            console.error(
                "AI Description Error:",
                error.response?.data || error.message
            );

            const formattedError = getErrorMessage(error);

            setError(
                formattedError.message ||
                "Unable to generate description."
            );

        } finally {
            setGeneratingDescription(false);
        }
    };


    // Submit updated product
    const handleSubmit = async (event) => {
        event.preventDefault();

        const title = formData.title.trim();

        // Title validation
        if (!title) {
            setError("Title is required.");
            return;
        }

        if (title.length < 5) {
            setError("Title should contain at least 5 characters.");
            return;
        }

        if (!/^[a-zA-Z0-9 ]+$/.test(title)) {
            setError(
                "Title should contain only letters and numbers."
            );
            return;
        }

        if (!/[a-zA-Z]/.test(title)) {
            setError("Title must contain at least one letter.");
            return;
        }

        // Description validation
        if (!formData.description.trim()) {
            setError("Description is required.");
            return;
        }

        if (formData.description.trim().length < 10) {
            setError(
                "Description must contain at least 10 characters."
            );
            return;
        }

        // Price validation
        if (
            !formData.price ||
            Number(formData.price) <= 0
        ) {
            setError("Price must be greater than zero.");
            return;
        }

        // Category validation
        if (!formData.category) {
            setError("Please select a category.");
            return;
        }

        try {
            setUpdating(true);
            setError("");

            const data = new FormData();

            data.append("title", title);

            data.append(
                "description",
                formData.description.trim()
            );

            data.append("price", formData.price);

            data.append("category", formData.category);

            if (formData.image) {
                data.append("image", formData.image);
            }

            await api.put(
                `products/${id}/`,
                data
            );

            alert("Product updated successfully!");

            navigate(`/products/${id}`);

        } catch (error) {
            console.error(
                "Update error:",
                error.response?.data || error.message
            );

            const formattedError = getErrorMessage(error);

            setError(
                formattedError.message ||
                "Failed to update product."
            );

        } finally {
            setUpdating(false);
        }
    };


    // Loading state
    if (loading) {
        return (
            <div className="edit-product-status">
                <p>Loading product...</p>
            </div>
        );
    }


    return (
        <div className="edit-product-page">

            <div className="edit-product-card">

                <h2>Edit Product</h2>

                <p className="edit-product-subtitle">
                    Update your product information
                </p>

                {error && (
                    <div className="edit-product-error">
                        {error}
                    </div>
                )}


                <form onSubmit={handleSubmit}>

                    {/* Title */}
                    <div className="form-group">

                        <label>Title</label>

                        <input
                            type="text"
                            name="title"
                            value={formData.title}
                            onChange={handleChange}
                            placeholder="Enter product title"
                        />

                    </div>


                    {/* Description */}
                    <div className="form-group">

                        <label>Description</label>

                        <textarea
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            placeholder="Enter product description"
                            rows="5"
                        />

                        {/* AI Generate Button */}
                        <button
                            type="button"
                            onClick={generateDescription}
                            disabled={
                                generatingDescription || updating
                            }
                        >
                            {generatingDescription
                                ? "Generating..."
                                : hasGenerated
                                    ? "🔄 Regenerate Description"
                                    : "✨ Generate Description with AI"}
                        </button>

                    </div>


                    {/* Price */}
                    <div className="form-group">

                        <label>Price</label>

                        <input
                            type="number"
                            name="price"
                            value={formData.price}
                            onChange={handleChange}
                            placeholder="Enter price"
                            min="1"
                        />

                    </div>


                    {/* Category */}
                    <div className="form-group">

                        <label>Category</label>

                        <select
                            name="category"
                            value={formData.category}
                            onChange={handleChange}
                        >

                            <option value="">
                                Select Category
                            </option>

                            {categories.map((category) => (
                                <option
                                    key={category.id}
                                    value={category.id}
                                >
                                    {category.name}
                                </option>
                            ))}

                        </select>

                    </div>


                    {/* Current Image */}
                    {currentImage && (
                        <div className="form-group">

                            <label>Current Image</label>

                            <img
                                src={currentImage}
                                alt={formData.title}
                                className="current-product-image"
                            />

                        </div>
                    )}


                    {/* Change Image */}
                    <div className="form-group">

                        <label>Change Image</label>

                        <input
                            type="file"
                            accept="image/*"
                            onChange={handleImageChange}
                        />

                        <small>
                            Select a new image only if you want
                            to replace the current image.
                        </small>

                    </div>


                    {/* New Image Preview */}
                    {imagePreview && (
                        <div className="form-group">

                            <label>New Image Preview</label>

                            <img
                                src={imagePreview}
                                alt="New preview"
                                className="new-image-preview"
                            />

                        </div>
                    )}


                    {/* Action Buttons */}
                    <div className="edit-product-actions">

                        <button
                            type="submit"
                            className="update-button"
                            disabled={updating || generatingDescription}
                        >
                            {updating
                                ? "Updating..."
                                : "Update Product"}
                        </button>


                        <button
                            type="button"
                            className="cancel-button"
                            onClick={() => navigate(`/products/${id}`)}
                            disabled={updating || generatingDescription}
                        >
                            Cancel
                        </button>

                    </div>

                </form>

            </div>

        </div>
    );
};

export default EditProduct;
