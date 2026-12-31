import { Link } from "react-router-dom";
import { useDispatch } from "react-redux";
import { useSelector } from "react-redux";
import { addItem } from "../redux/cartSlice";

import "./ProductCard.css";

const ProductCard = ({ product }) => {
    const dispatch = useDispatch();

    




    const {isAuthenticated,user} = useSelector((state) => state.auth)

    const isOwner = isAuthenticated && Number(user?.id) === Number(product.seller)
    const handleAddToCart = () => {
        dispatch(addItem({...product,currentUserId : user?.id}));
    };
    return (
        <div className="product-card">

            <Link to={`/products/${product.id}`}>
                {product.image_url ? (
                    <img
                        src={product.image_url}
                        alt={product.title}
                        className="product-image"
                    />
                ) : (
                    <div className="no-image">
                        No Image
                    </div>
                )}
            </Link>

            <div className="product-content">

                <h3 className="product-title">
                    {product.title}
                </h3>

                <h4 className="product-price">
                    ₹{Number(product.price).toLocaleString("en-IN")}
                </h4>

                <p className="product-description">
                    {product.description}
                </p>

                <p className="product-category">
                    {product.category_name}
                </p>

                <div className="product-actions">


                    {!isOwner && !product.is_sold &&(
                        <button
                        className="add-cart-button"
                        onClick={handleAddToCart}
                    >
                        Add to Cart
                    </button>
                    )}
                    

                    <Link
                        to={`/products/${product.id}`}
                        className="view-details"
                    >
                        View Details
                    </Link>

                </div>

            </div>
        </div>
    );
};

export default ProductCard;