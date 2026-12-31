import { useDispatch, useSelector } from "react-redux";
import { useNavigate, Link } from "react-router-dom";

import { logout } from "../redux/authSlice";

import "./Navbar.css";


const Navbar = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const { user, isAuthenticated } = useSelector(
        (state) => state.auth
    );

    const cartItems = useSelector(
        (state) => state.cart.items
    );


    const cartCount = cartItems.reduce(
        (total, item) => total + item.quantity,
        0
    );


    const handleLogout = () => {
        dispatch(logout());

        navigate("/login");
    };


    return (
        <nav className="navbar">

            <div className="navbar-container">

                {/* Logo */}

                <Link
                    to="/"
                    className="navbar-logo"
                >
                    OLX
                </Link>


                {/* Navigation */}

                <div className="navbar-links">

                    <Link to="/">
                        Home
                    </Link>

                    <Link to="/products">
                        Products
                    </Link>



                    {isAuthenticated && (
                        <Link to="/sell">
                            Sell
                        </Link>
                    )}


                    {isAuthenticated && (
                        <Link to="/cart">
                            Cart
                            {cartCount > 0 && (
                                <span className="cart-count">
                                    {cartCount}
                                </span>
                            )}
                        </Link>
                    )}


                    {!isAuthenticated ? (
                        <>
                            <Link to="/login">
                                Login
                            </Link>

                            <Link to="/signup">
                                Signup
                            </Link>
                        </>
                    ) : (
                        <div className="navbar-user">

                            <span>
                                Hi, {user?.name || "User"}
                            </span>

                            <button
                                onClick={handleLogout}
                                className="logout-button"
                            >
                                Logout
                            </button>

                        </div>
                    )}

                </div>

            </div>

        </nav>
    );
};


export default Navbar;