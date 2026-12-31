import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../api/axios";
import { getErrorMessage } from "../utils/errorHandler";

const API_URL = "http://127.0.0.1:8000/api/v1/products/";

export const fetchProducts = createAsyncThunk(
    "products/fetchProducts",

    async (params = {}, thunkAPI) => {
        try {
            const response = await api.get("products/", {
                params: params,
            });

            return response.data;

        } catch (error) {
            return thunkAPI.rejectWithValue(
                getErrorMessage(error)
            );
        }
    }
);

export const fetchProduct = createAsyncThunk(
    "products/fetchProduct",

    async (id, thunkAPI) => {
        try {
            const response = await api.get(`products/${id}/`)

            return response.data;

        } catch (error) {
            return thunkAPI.rejectWithValue(
                getErrorMessage(error)
            );
        }
    }
);


const productSlice = createSlice({
    name: "products",

    initialState: {
        products: [],
        product: null,
        loading: false,
        error: null,
    },

    reducers: {
        clearProductError: (state) => {
            state.error = null;
        },

        clearProduct: (state) => {
            state.product = null;
        },
    },

    extraReducers: (builder) => {

        builder

            .addCase(fetchProducts.pending, (state) => {
                state.loading = true;
                state.error = null;
            })

            .addCase(fetchProducts.fulfilled, (state, action) => {
                state.loading = false;
                state.products = action.payload;
                state.error = null;
            })

            .addCase(fetchProducts.rejected, (state, action) => {
                state.loading = false;
                state.error =
                    action.payload ||
                    "Failed to fetch products";
            })


            // =================================
            // Fetch Single Product
            // =================================

            .addCase(fetchProduct.pending, (state) => {
                state.loading = true;
                state.error = null;
                state.product = null;
            })

            .addCase(fetchProduct.fulfilled, (state, action) => {
                state.loading = false;
                state.product = action.payload;
                state.error = null;
            })

            .addCase(fetchProduct.rejected, (state, action) => {
                state.loading = false;
                state.error =
                    action.payload ||
                    "Failed to fetch product";
            });
    },
});


export const {
    clearProductError,
    clearProduct,
} = productSlice.actions;

export default productSlice.reducer;