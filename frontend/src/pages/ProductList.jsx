import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";

import api from "../api/axios";
import { fetchProducts } from "../redux/productSlice";
import ProductCard from "../components/ProductCard";

import "./ProductList.css";

const ProductList = () => {
    const dispatch = useDispatch();

    const [searchParams, setSearchParams] = useSearchParams();

    const {
        products,
        loading,
        error,
    } = useSelector((state) => state.products);

    const [search, setSearch] = useState(
        searchParams.get("search") || ""
    );

    const [category, setCategory] = useState(
        searchParams.get("category") || ""
    );

    const [minPrice, setMinPrice] = useState(
        searchParams.get("min_price") || ""
    );

    const [maxPrice, setMaxPrice] = useState(
        searchParams.get("max_price") || ""
    );

    const [ordering, setOrdering] = useState(
        searchParams.get("ordering") || ""
    );

    const [categories, setCategories] = useState([]);

    useEffect(() => {
        const params = {};

        const searchValue = searchParams.get("search");
        const categoryValue = searchParams.get("category");
        const minPriceValue = searchParams.get("min_price");
        const maxPriceValue = searchParams.get("max_price");
        const orderingValue = searchParams.get("ordering");

        if (searchValue) {
            params.search = searchValue;
        }

        if (categoryValue) {
            params.category = categoryValue;
        }

        if (minPriceValue) {
            params.min_price = minPriceValue;
        }

        if (maxPriceValue) {
            params.max_price = maxPriceValue;
        }

        if (orderingValue) {
            params.ordering = orderingValue;
        }

        dispatch(fetchProducts(params));
    }, [dispatch, searchParams]);

    useEffect(() => {
        const fetchCategories = async () => {
            try {
                const response = await api.get("products/categories/");
                setCategories(response.data);
            } catch (error) {
                console.error(
                    "Category error:",
                    error.response?.data || error.message
                );
            }
        };

        fetchCategories();
    }, []);

    const handleFilter = () => {
        const params = {};

        if (search.trim()) {
            params.search = search.trim();
        }

        if (category) {
            params.category = category;
        }

        if (minPrice) {
            params.min_price = minPrice;
        }

        if (maxPrice) {
            params.max_price = maxPrice;
        }

        if (ordering) {
            params.ordering = ordering;
        }

        setSearchParams(params);
    };

    const handleReset = () => {
        setSearch("");
        setCategory("");
        setMinPrice("");
        setMaxPrice("");
        setOrdering("");

        setSearchParams({});
    };

    return (
        <div className="product-list-page">

            <div className="product-list-header">
                <h2>Products</h2>
                <p>Find the products you are looking for</p>
            </div>

            <div className="filter-box">

                <div className="filter-group search-group">
                    <label>Search</label>

                    <input
                        type="text"
                        placeholder="Search products..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                <div className="filter-group">
                    <label>Category</label>

                    <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                    >
                        <option value="">
                            All Categories
                        </option>

                        {categories.map((item) => (
                            <option
                                key={item.id}
                                value={item.id}
                            >
                                {item.name}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="filter-group">
                    <label>Min Price</label>

                    <input
                        type="number"
                        placeholder="Min price"
                        min="0"
                        value={minPrice}
                        onChange={(e) => setMinPrice(e.target.value)}
                    />
                </div>

                <div className="filter-group">
                    <label>Max Price</label>

                    <input
                        type="number"
                        placeholder="Max price"
                        min="0"
                        value={maxPrice}
                        onChange={(e) => setMaxPrice(e.target.value)}
                    />
                </div>

                <div className="filter-group">
                    <label>Sort By</label>

                    <select
                        value={ordering}
                        onChange={(e) => setOrdering(e.target.value)}
                    >
                        <option value="">
                            Default
                        </option>

                        <option value="newest">
                            Newest
                        </option>

                        <option value="oldest">
                            Oldest
                        </option>

                        <option value="price_asc">
                            Price: Low to High
                        </option>

                        <option value="price_desc">
                            Price: High to Low
                        </option>
                    </select>
                </div>

                <div className="filter-buttons">

                    <button
                        className="apply-button"
                        onClick={handleFilter}
                    >
                        Apply Filters
                    </button>

                    <button
                        className="reset-button"
                        onClick={handleReset}
                    >
                        Reset
                    </button>

                </div>

            </div>

            <div className="product-results">

                <div className="results-header">
                    <h3>Available Products</h3>

                    {!loading && (
                        <span>
                            {products.length} product
                            {products.length !== 1 ? "s" : ""}
                        </span>
                    )}
                </div>

                {loading && (
                    <div className="status-message">
                        <p>Loading products...</p>
                    </div>
                )}

                {!loading && error && (
                    <div className="status-message error-message">
                        <p>
                            {error.message ||
                                "Failed to load products"}
                        </p>
                    </div>
                )}

                {!loading &&
                    !error &&
                    products.length === 0 && (
                        <div className="status-message">
                            <p>No products found.</p>
                            <span>
                                Try changing your filters.
                            </span>
                        </div>
                    )}

                {!loading &&
                    !error &&
                    products.length > 0 && (
                        <div className="product-grid">
                            {products.map((product) => (
                                <ProductCard
                                    key={product.id}
                                    product={product}
                                />
                            ))}
                        </div>
                    )}

            </div>

        </div>
    );
};

export default ProductList;