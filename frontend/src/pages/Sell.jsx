
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";

import api from "../api/axios";
import { getErrorMessage } from "../utils/errorHandler";

import "./Sell.css";

const Sell = () => {
    const navigate = useNavigate();

    const {
        register,
        handleSubmit,
        watch,
        getValues,
        setValue,
        formState: { errors },
        reset,
    } = useForm();

    const [categories, setCategories] = useState([]);
    const [loadingCategories, setLoadingCategories] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [generatingDescription, setGeneratingDescription] = useState(false);

    const [hasGenerated, setHasGenerated] = useState(false);

    const [serverError, setServerError] = useState("");
    const [aiError, setAiError] = useState("");
    const [imagePreview, setImagePreview] = useState(null);

    const selectedImage = watch("image");

    // 1. Fetch categories
    useEffect(() => {
        const fetchCategories = async () => {
            try {
                setLoadingCategories(true);
                setServerError("");

                const response = await api.get(
                    "products/categories/"
                );

                setCategories(response.data);

            } catch (error) {
                console.error(
                    "Category error:",
                    error.response?.data || error.message
                );

                setServerError("Failed to load categories.");

            } finally {
                setLoadingCategories(false);
            }
        };

        fetchCategories();
    }, []);

    // 2. Image preview
    useEffect(() => {
        if (selectedImage && selectedImage.length > 0) {
            const file = selectedImage[0];

            const previewUrl = URL.createObjectURL(file);

            setImagePreview(previewUrl);

            return () => {
                URL.revokeObjectURL(previewUrl);
            };
        }

        setImagePreview(null);
    }, [selectedImage]);

    const generateDescription = async () => {
        try {
            setAiError("");
            setServerError("");

            const title = getValues("title")?.trim();
            const price = getValues("price");
            const categoryId = getValues("category");

            if (!title || !price || !categoryId) {
                setAiError(
                    "Enter product title, price and category first."
                );
                return;
            }

            if (/^\d+$/.test(title.trim())){
                setAiError(
                    'only numbers dont contain in title'
                );
                return
            }

            const selectedCategory = categories.find(
                (category) =>
                    String(category.id) === String(categoryId)
            );

            if (!selectedCategory) {
                setAiError("Please select a valid category.");
                return;
            }

            setGeneratingDescription(true);

            const response = await api.post(
                "ai/generate-description/",
                {
                    title: title,
                    price: price,
                    category: selectedCategory.name,
                }
            );

            const description = response.data.description;

            if (!description || !description.trim()) {
                throw new Error(
                    "AI returned an empty description."
                );
            }

            setValue(
                "description",
                description.trim(),
                {
                    shouldValidate: true,
                    shouldDirty: true,
                }
            );

            setHasGenerated(true);

        } catch (error) {
            console.error(
                "AI description error:",
                error.response?.data || error.message
            );

            const data = error.response?.data;
            const status = error.response?.status;

            const apiMessage =
                data && typeof data === "object"
                    ? data.error || data.detail
                    : null;

            setAiError(
                apiMessage ||
                (status && status >= 500
                    ? "The description service had a problem. Please try again in a moment."
                    : "Failed to generate description. Please try again.")
            );

        } finally {
            setGeneratingDescription(false);
        }
    };

    const onSubmit = async (data) => {
        try {
            setSubmitting(true);
            setServerError("");

            const formData = new FormData();

            formData.append(
                "title",
                data.title.trim()
            );

            formData.append(
                "description",
                data.description.trim()
            );

            formData.append(
                "price",
                data.price
            );

            // Send category ID to Django
            formData.append(
                "category",
                data.category
            );

            if (data.image && data.image.length > 0) {
                formData.append(
                    "image",
                    data.image[0]
                );
            }

            const response = await api.post(
                "products/",
                formData
            );

            console.log(
                "Product created:",
                response.data
            );

            alert("Product added successfully!");

            reset();

            setImagePreview(null);
            setAiError("");
            setHasGenerated(false);

            navigate("/products");

        } catch (error) {
            console.error(
                "Sell product error:",
                error.response?.data || error.message
            );

            const backendError = error.response?.data;

            if (
                backendError &&
                typeof backendError === "object"
            ) {
                const errorMessages = Object.entries(backendError)
                    .map(([field, messages]) => {
                        const message = Array.isArray(messages)
                            ? messages.join(", ")
                            : typeof messages === "string"
                                ? messages
                                : JSON.stringify(messages);

                        return `${field}: ${message}`;
                    })
                    .join(" | ");

                setServerError(
                    errorMessages ||
                    getErrorMessage(error).message ||
                    "Failed to add product."
                );

            } else {
                const formattedError = getErrorMessage(error);

                setServerError(
                    formattedError.message ||
                    "Failed to add product."
                );
            }

        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="sell-page">

            <div className="sell-card">

                <h2>Sell Product</h2>

                <p className="sell-subtitle">
                    Add your product and start selling.
                </p>

                {/* Server Error */}
                {serverError && (
                    <div className="sell-error">
                        {serverError}
                    </div>
                )}

                <form onSubmit={handleSubmit(onSubmit)}>

                    {/* Product Title */}
                    <div className="sell-form-group">

                        <label>Product Title</label>

                        <input
                            type="text"
                            placeholder="Enter product title"
                            {...register("title", {
                                required: "Title is required",

                                validate: {
                                    notEmptySpace: (value) =>
                                        value.trim().length > 0 ||
                                        "Title cannot be empty.",

                                    validLength: (value) =>
                                        value.trim().length >= 5 ||
                                        "Title should be 5 or more characters.",

                                    validCharacters: (value) =>
                                        /^[a-zA-Z0-9\s.,'’()&+/-]+$/.test(value) ||
                                        "Title contains invalid characters.",

                                    containsLetter: (value) =>
                                        /[a-zA-Z]/.test(value) ||
                                        "Title must contain letters and numbers.",

                                    Onlydigit : (value) => !/\d+$/.test(value) || 'title not contain only numbers'
                                },

                            })}
                        />

                        {errors.title && (
                            <p className="field-error">
                                {errors.title.message}
                            </p>
                        )}

                    </div>

                    {/* Description */}
                    <div className="sell-form-group">

                        <label>Description</label>

                        <textarea
                            rows="5"
                            placeholder="Describe your product"
                            {...register("description", {
                                required: "Description is required",

                                validate: {
                                    avoidSpace: (value) =>
                                        value.trim().length > 0 ||
                                        "Description cannot be empty.",

                                    validCharacters: (value) =>
                                        /^[\p{L}\p{N}\p{P}\p{S}\s]+$/u.test(value) ||
                                        "Description contains invalid characters.",

                                    containsLetter: (value) =>
                                        /\p{L}/u.test(value) ||
                                        "Description must contain at least one letter.",
                                },
                            })}
                        />

                        {errors.description && (
                            <p className="field-error">
                                {errors.description.message}
                            </p>
                        )}

                        {aiError && (
                            <p className="field-error">
                                {aiError}
                            </p>
                        )}

                        <button
                            type="button"
                            className="sell-button"
                            onClick={generateDescription}
                            disabled={
                                generatingDescription ||
                                loadingCategories
                            }
                        >
                            {generatingDescription
                                ? "Generating Description..."
                                : hasGenerated
                                    ? "🔄 Regenerate Description"
                                    : "✨ Generate Description with AI"}
                        </button>

                    </div>

                    {/* Price */}
                    <div className="sell-form-group">

                        <label>Price</label>

                        <input
                            type="number"
                            min="1"
                            placeholder="Enter price"
                            {...register("price", {
                                required: "Price is required",

                                validate: {
                                    minValue: (value) =>
                                        Number(value) > 0 ||
                                        "Price should be greater than 0.",
                                },
                            })}
                        />

                        {errors.price && (
                            <p className="field-error">
                                {errors.price.message}
                            </p>
                        )}

                    </div>

                    {/* Category */}
                    <div className="sell-form-group">

                        <label>Category</label>

                        <select
                            {...register("category", {
                                required: "Please select a category.",
                            })}
                            disabled={loadingCategories}
                        >

                            <option value="">
                                {loadingCategories
                                    ? "Loading categories..."
                                    : "Select Category"}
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

                        {errors.category && (
                            <p className="field-error">
                                {errors.category.message}
                            </p>
                        )}

                    </div>

                    {/* Product Image */}
                    <div className="sell-form-group">

                        <label>Product Image</label>

                        <input
                            type="file"
                            accept="image/*"
                            {...register("image", {
                                required: "Product image is required",

                                validate: (files) => {
                                    if (
                                        !files ||
                                        files.length === 0
                                    ) {
                                        return "Product image is required.";
                                    }

                                    const file = files[0];

                                    if (!file.type.startsWith("image/")) {
                                        return "Please select a valid image.";
                                    }

                                    if (file.size > 5 * 1024 * 1024) {
                                        return "Image size must be less than 5MB.";
                                    }

                                    return true;
                                },
                            })}
                        />

                        {errors.image && (
                            <p className="field-error">
                                {errors.image.message}
                            </p>
                        )}

                    </div>

                    {/* Image Preview */}
                    {imagePreview && (
                        <div className="image-preview-container">

                            <p>Image Preview</p>

                            <img
                                src={imagePreview}
                                alt="Product preview"
                                className="image-preview"
                            />

                        </div>
                    )}

                    {/* Submit Product */}
                    <button
                        type="submit"
                        className="sell-button"
                        disabled={
                            submitting ||
                            loadingCategories ||
                            generatingDescription
                        }
                    >
                        {submitting
                            ? "Adding Product..."
                            : "Sell Product"}
                    </button>

                </form>

            </div>

        </div>
    );
};

export default Sell;
