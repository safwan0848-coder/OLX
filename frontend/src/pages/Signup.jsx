import { useState } from "react";
import { useNavigate } from "react-router-dom";

import api from "../api/axios";
import { extractApiError } from "../utils/errorHandler";
import "./Signup.css";


function Signup() {
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: "",
        confirm_password: "",
    });

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState("");


    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });

        setError("");
        setSuccess("");
    };


    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setSuccess("");


        if (
            !formData.name ||
            !formData.email ||
            !formData.password ||
            !formData.confirm_password
        ) {
            setError("Please fill in all fields.");
            return;
        }

        if(!/^[a-zA-Z0-9 ]+$/.test(formData.name)){
            setError('this values not allowed')
            return
        }

        if(formData.name.trim().length < 1){
            setError('name not contain empty space')
            return
        }

        if(/^\d+$/.test(formData.name)){
            setError('only numbers not contain in name')
            return
        }

        if(formData.name.trim().length < 3){
            setError('minimum length of name is 3')
            return
        }

        if (formData.password.trim().length < 6) {
            setError(
                "Password must be at least 6 characters."
            );
            return;          
        }

        else if(!/[a-z]/.test(formData.password)){
            setError('password must be contain atleast 1 LowerCase letter')
            return
        }
        else if(!/[A-Z]/.test(formData.password)){
            setError('password must be contain atleast 1 UpperCase letter')
            return
        }
        else if(!/[0-9]/.test(formData.password)){
            setError('password must be contain atleast 1 number')
            return
        }

        else if(!/[^a-zA-Z0-9]/.test(formData.password)){
            setError('password must be contain atleast 1 special character')
            return
        }

        else {
            setError('')
        }

        if (formData.password !== formData.confirm_password) {
            setError("Passwords do not match.");
            return;
        }




        try {
            setLoading(true);

            const response = await api.post("users/signup/", {
                ...formData,
                name: formData.name.trim(),
                email: formData.email.trim(),
            });

            console.log("Signup response:", response.data);

            setSuccess(
                "Account created successfully!"
            );


            setTimeout(() => {
                navigate("/login");
            }, 1000);



} catch (error) {
    console.log(
        "Signup error:",
        error.response?.data
    );

    setError(
        extractApiError(
            error,
            "Signup failed. Please try again."
        )
    );
} finally {
    setLoading(false);
}

    };


    return (
        <div className="signup-page">

            <div className="signup-card">

                <h2>Create Account</h2>

                <p className="signup-subtitle">
                    Join our OLX marketplace
                </p>


                {error && (
                    <div className="signup-error">
                        {error}
                    </div>
                )}


                {success && (
                    <div className="signup-success">
                        {success}
                    </div>
                )}


                <form onSubmit={handleSubmit}>

                    <div className="form-group">

                        <label>Name</label>

                        <input
                            type="text"
                            name="name"
                            placeholder="Enter your name"
                            value={formData.name}
                            onChange={handleChange}
                        />

                    </div>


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
                            placeholder="Enter password"
                            value={formData.password}
                            onChange={handleChange}
                        />

                    </div>


                    <div className="form-group">

                        <label>Confirm Password</label>

                        <input
                            type="password"
                            name="confirm_password"
                            placeholder="Confirm password"
                            value={formData.confirm_password}
                            onChange={handleChange}
                        />

                    </div>


                    <button
                        type="submit"
                        className="signup-button"
                        disabled={loading}
                    >
                        {loading
                            ? "Creating Account..."
                            : "Signup"}
                    </button>

                </form>


                <p className="login-text">
                    Already have an account?{" "}

                    <span
                        onClick={() => navigate("/login")}
                    >
                        Login
                    </span>
                </p>

            </div>

        </div>
    );
}


export default Signup;