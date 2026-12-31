import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";

import {
    checkoutProducts,
    resetCheckout,
} from "../redux/checkoutSlice";

import { clearCart } from "../redux/cartSlice";

import "./Checkout.css";

const Checkout = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const items = useSelector(
        (state) => state.cart.items
    );

    const {
        loading,
        success,
        error,
    } = useSelector(
        (state) => state.checkout
    );

    const total = items.reduce(
        (sum, item) =>
            sum + Number(item.price) * item.quantity,
        0
    );

    const handleCheckout = () => {
        const productIds = items.map(
            (item) => item.id
        );

        dispatch(
            checkoutProducts({
                productIds,
            })
        );
    };

    useEffect(() => {
        if (success) {
            dispatch(clearCart());
            dispatch(resetCheckout());

            navigate("/products");
        }
    }, [success, dispatch, navigate]);

    if (items.length === 0) {
        return (
            <div className="checkout-page">
                <div className="checkout-empty">
                    <h2>Your Cart is Empty</h2>

                    <p>
                        Add some products before proceeding
                        to checkout.
                    </p>

                    <Link
                        to="/products"
                        className="back-products-button"
                    >
                        Browse Products
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="checkout-page">

            <div className="checkout-header">
                <h2>Checkout</h2>

                <p>
                    Review your order before placing it.
                </p>
            </div>

            <div className="checkout-layout">

                <div className="checkout-items">

                    <h3>Order Items</h3>

                    {items.map((item) => (
                        <div
                            className="checkout-item"
                            key={item.id}
                        >

                            <div className="checkout-item-image">

                                {item.image_url ? (
                                    <img
                                        src={item.image_url}
                                        alt={item.title}
                                    />
                                ) : (
                                    <span>
                                        No Image
                                    </span>
                                )}

                            </div>

                            <div className="checkout-item-info">

                                <h4>{item.title}</h4>

                                <p>
                                    Price: ₹
                                    {Number(
                                        item.price
                                    ).toLocaleString(
                                        "en-IN"
                                    )}
                                </p>

                                <p>
                                    Quantity:{" "}
                                    {item.quantity}
                                </p>

                            </div>

                            <div className="checkout-item-total">
                                ₹
                                {(
                                    Number(item.price) *
                                    item.quantity
                                ).toLocaleString("en-IN")}
                            </div>

                        </div>
                    ))}

                </div>

                <div className="checkout-summary">

                    <h3>Order Summary</h3>

                    <div className="summary-row">
                        <span>Items</span>

                        <span>
                            {items.reduce(
                                (sum, item) =>
                                    sum + item.quantity,
                                0
                            )}
                        </span>
                    </div>

                    <div className="summary-row">
                        <span>Subtotal</span>

                        <span>
                            ₹
                            {total.toLocaleString(
                                "en-IN"
                            )}
                        </span>
                    </div>

                    <hr />

                    <div className="summary-total">
                        <span>Total</span>

                        <span>
                            ₹
                            {total.toLocaleString(
                                "en-IN"
                            )}
                        </span>
                    </div>

                    {error && (
                        <div className="checkout-error">
                            {error.message ||
                                error.detail ||
                                "Checkout failed. Please try again."}
                        </div>
                    )}

                    <button
                        className="place-order-button"
                        onClick={handleCheckout}
                        disabled={loading}
                    >
                        {loading
                            ? "Processing..."
                            : "Place Order"}
                    </button>

                    <button
                        className="back-to-cart-button"
                        onClick={() =>
                            navigate("/cart")
                        }
                        disabled={loading}
                    >
                        Back to Cart
                    </button>

                </div>

            </div>

        </div>
    );
};

export default Checkout;