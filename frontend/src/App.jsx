import {
    BrowserRouter,
    Routes,
    Route,
} from "react-router-dom";

import Signup from "./pages/Signup";
import Login from "./pages/Login";

import ProtectedRoute from "./components/ProtectedRoute";
import PublicRoute from "./components/PublicRoute";

import Navbar from "./components/Navbar";

import Sell from "./pages/Sell";
import ProductList from "./pages/ProductList";
import ProductDetails from "./pages/ProductDetails";
import EditProduct from "./pages/EditProduct";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";

function Home() {
    return (
        <div>
            <h2>Home Page</h2>
        </div>
    );
}


function Dashboard() {
    return (
        <div>
            <h2>Dashboard</h2>
        </div>
    );
}





function App() {

    return (
        <BrowserRouter>

            <Navbar />

            <Routes>

                <Route
                    path="/"
                    element={<Home />}
                />

                <Route element={<PublicRoute />}>

                    <Route
                        path="/login"
                        element={<Login />}
                    />

                    <Route
                        path="/signup"
                        element={<Signup />}
                    />

                </Route>
                <Route
                    path="/products"
                    element={<ProductList />}
                />

                <Route
                    path="/products/:id"
                    element={<ProductDetails />}
                />

                <Route element={<ProtectedRoute />}>

                    <Route
                        path="/sell"
                        element={<Sell />}
                    />

                    <Route
                        path="/products/:id/edit"
                        element={<EditProduct />}
                    />

                    <Route
                        path="/cart"
                        element={<Cart />}
                    />

                    <Route
                        path="/checkout"
                        element={<Checkout />}
                    />

                    <Route
                        path="/dashboard"
                        element={<Dashboard />}
                    />    


                </Route>

            </Routes>

        </BrowserRouter>
    );
}

export default App;