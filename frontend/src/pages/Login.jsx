import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";

import api from "../api/axios";
import { extractApiError } from "../utils/errorHandler";
import { login } from "../redux/authSlice";
import "./Login.css";


function Login() {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        email: "",
        password: "",
    });

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);


    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });

        setError("");
    };


    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.email || !formData.password) {
            setError("Please enter email and password.");
            return;
        }

        try {
            setLoading(true);
            setError("");

            const response = await api.post("users/login/", {
                email: formData.email.trim(),
                password: formData.password,
            });

            console.log("Login response:", response.data);

            dispatch(login(response.data));

            navigate("/products");

        } catch (error) {
            console.log("Login error:", error.response?.data);

            setError(
                extractApiError(
                    error,
                    "Login failed. Please try again."
                )
            );

        } finally {
            setLoading(false);
        }
    };


    return (
        <div className="login-page">

            <div className="login-card">

                <h2>Welcome Back</h2>

                <p className="login-subtitle">
                    Login to continue to OLX
                </p>


                {error && (
                    <div className="login-error">
                        {error}
                    </div>
                )}


                <form onSubmit={handleSubmit}>

                    <div className="form-group">

                        <label>Email</label>

                        <input
                            type="email"
                            name="email"
                            placeholder="Enter your email"
                            value={formData.email}
                            onChange={handleChange}
                        />

                    </div>


                    <div className="form-group">

                        <label>Password</label>

                        <input
                            type="password"
                            name="password"
                            placeholder="Enter your password"
                            value={formData.password}
                            onChange={handleChange}
                        />

                    </div>


                    <button
                        type="submit"
                        className="login-button"
                        disabled={loading}
                    >
                        {loading ? "Logging in..." : "Login"}
                    </button>

                </form>


                <p className="signup-text">
                    Don't have an account?{" "}
                    <span
                        onClick={() => navigate("/signup")}
                    >
                        Sign up
                    </span>
                </p>

            </div>

        </div>
    );
}

export default Login;