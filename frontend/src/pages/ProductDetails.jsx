import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate, useParams } from "react-router-dom";

import { fetchProduct } from "../redux/productSlice";
import { addItem } from "../redux/cartSlice";
import api from "../api/axios";
import { getErrorMessage } from "../utils/errorHandler";

import "./ProductDetails.css";

const ProductDetails = () => {
    const { id } = useParams();

    const dispatch = useDispatch();
    const navigate = useNavigate();

    const {
        product,
        loading,
        error,
    } = useSelector((state) => state.products);

    const { user, isAuthenticated } = useSelector(
        (state) => state.auth
    );

    const [deleteLoading, setDeleteLoading] = useState(false);
    const [deleteError, setDeleteError] = useState("");

    useEffect(() => {
        dispatch(fetchProduct(id));
    }, [dispatch, id]);

    if (loading) {
        return (
            <div className="product-details-status">
                <p>Loading product...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="product-details-status error">
                <h3>Something went wrong</h3>
                <p>
                    {error.message || "Failed to load product."}
                </p>

                <Link to="/products">
                    Back to Products
                </Link>
            </div>
        );
    }

    if (!product) {
        return (
            <div className="product-details-status">
                <h3>Product not found</h3>

                <Link to="/products">
                    Back to Products
                </Link>
            </div>
        );
    }

    const isOwner =
    isAuthenticated &&
    Number(user?.id) === Number(product.seller);

    const handleAddToCart = () => {
        dispatch(addItem({...product,currentUserId : user?.id,}));
        
    };

    const handleDelete = async () => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this product?"
        );

        if (!confirmed) {
            return;
        }

        try {
            setDeleteLoading(true);
            setDeleteError("");

            await api.delete(`products/${product.id}/`);

            navigate("/products");
        } catch (error) {
            const formattedError = getErrorMessage(error);

            setDeleteError(
                formattedError.message ||
                "Failed to delete product."
            );
        } finally {
            setDeleteLoading(false);
        }
    };

    return (
        <div className="product-details-page">

            <div className="product-details-card">

                {/* Product Image */}
                <div className="product-details-image-section">

                    {product.image_url ? (
                        <img
                            src={product.image_url}
                            alt={product.title}
                            className="product-details-image"
                        />
                    ) : (
                        <div className="product-details-no-image">
                            No Image Available
                        </div>
                    )}

                </div>

                <div className="product-details-content">

                    <span className="product-details-category">
                        {product.category_name}
                    </span>

                    <h1>{product.title}</h1>

                    <h2>
                        ₹
                        {Number(product.price).toLocaleString(
                            "en-IN"
                        )}
                    </h2>

                    <div className="product-details-section">
                        <h3>Description</h3>

                        <p>
                            {product.description}
                        </p>
                    </div>

                    <div className="product-details-section">
                        <h3>Seller</h3>

                        <p>
                            Seller ID: {product.seller}
                        </p>
                    </div>

                    {deleteError && (
                        <div className="delete-error">
                            {deleteError}
                        </div>
                    )}
                    {!isOwner &&  !product.is_sold &&(
                        <div className="product-details-actions">

                        <button
                            className="add-cart-button"
                            onClick={handleAddToCart}
                        >
                            Add to Cart
                        </button>

                        <Link
                            to="/cart"
                            className="go-cart-button"
                        >
                            Go to Cart
                        </Link>

                    </div>
                    )}
                    

                    {isOwner && (
                        <div className="owner-actions">

                            <Link
                                to={`/products/${product.id}/edit`}
                                className="edit-product-button"
                            >
                                Edit Product
                            </Link>

                            <button
                                className="delete-product-button"
                                onClick={handleDelete}
                                disabled={deleteLoading}
                            >
                                {deleteLoading
                                    ? "Deleting..."
                                    : "Delete Product"}
                            </button>

                        </div>
                    )}

                    <Link
                        to="/products"
                        className="back-products"
                    >
                        ← Back to Products
                    </Link>

                </div>
            </div>

        </div>
    );
};

export default ProductDetails;