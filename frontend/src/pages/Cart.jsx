import { useDispatch, useSelector } from "react-redux";
import {
    removeItem,
    clearCart,
} from "../redux/cartSlice";
import { Link, useNavigate } from "react-router-dom";

import "./Cart.css";

const Cart = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const items = useSelector((state) => state.cart.items);

    const total = items.reduce(
        (sum, item) =>
            sum + Number(item.price) * item.quantity,
        0
    );

    const handleClearCart = () => {
        const confirmed = window.confirm(
            "Are you sure you want to clear your cart?"
        );

        if (confirmed) {
            dispatch(clearCart());
        }
    };

    if (items.length === 0) {
        return (
            <div className="cart-page">
                <div className="empty-cart">
                    <h2>Your Cart is Empty</h2>

                    <p>
                        You haven't added any products to your cart yet.
                    </p>

                    <Link
                        to="/products"
                        className="browse-products-button"
                    >
                        Browse Products
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="cart-page">

            <div className="cart-header">
                <h2>Shopping Cart</h2>

                <span>
                    {items.length} item
                    {items.length !== 1 ? "s" : ""}
                </span>
            </div>

            <div className="cart-layout">

                <div className="cart-items">

                    {items.map((item) => (
                        <div
                            className="cart-item"
                            key={item.id}
                        >
                            <div className="cart-item-image-container">

                                {item.image_url ? (
                                    <img
                                        src={item.image_url}
                                        alt={item.title}
                                        className="cart-item-image"
                                    />
                                ) : (
                                    <div className="cart-no-image">
                                        No Image
                                    </div>
                                )}

                            </div>

                            <div className="cart-item-info">

                                <Link
                                    to={`/products/${item.id}`}
                                    className="cart-item-title"
                                >
                                    {item.title}
                                </Link>

                                <p className="cart-item-price">
                                    ₹
                                    {Number(item.price).toLocaleString(
                                        "en-IN"
                                    )}
                                </p>



                            </div>

                            <div className="cart-item-right">

                                <p className="item-total">
                                    ₹
                                    {(
                                        Number(item.price) *
                                        item.quantity
                                    ).toLocaleString("en-IN")}
                                </p>

                                <button
                                    className="remove-button"
                                    onClick={() =>
                                        dispatch(
                                            removeItem(item.id)
                                        )
                                    }
                                >
                                    Remove
                                </button>

                            </div>

                        </div>
                    ))}

                </div>

                <div className="cart-summary">

                    <h3>Order Summary</h3>

                    <div className="summary-row">
                        <span>Items</span>

                        <span>
                            {items.reduce(
                                (total, item) =>
                                    total + item.quantity,
                                0
                            )}
                        </span>
                    </div>

                    <div className="summary-row">
                        <span>Subtotal</span>

                        <span>
                            ₹{total.toLocaleString("en-IN")}
                        </span>
                    </div>

                    <hr />

                    <div className="summary-total">
                        <span>Total</span>

                        <span>
                            ₹{total.toLocaleString("en-IN")}
                        </span>
                    </div>

                    <button
                        className="checkout-button"
                        onClick={() =>
                            navigate("/checkout")
                        }
                    >
                        Proceed to Checkout
                    </button>

                    <button
                        className="clear-cart-button"
                        onClick={handleClearCart}
                    >
                        Clear Cart
                    </button>

                    <Link
                        to="/products"
                        className="continue-shopping"
                    >
                        ← Continue Shopping
                    </Link>

                </div>

            </div>

        </div>
    );
};

export default Cart;