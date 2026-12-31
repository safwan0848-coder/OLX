import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../api/axios";

export const checkoutProducts = createAsyncThunk(
    "checkout/checkoutProducts",

    async ({ productIds }, thunkAPI) => {
        try {
            const response = await api.post(
                "checkout/",
                {
                    product_ids: productIds,
                }
            );

            return response.data;

        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data ||
                "Checkout failed"
            );
        }
    }
);


const checkoutSlice = createSlice({
    name: "checkout",

    initialState: {
        loading: false,
        success: false,
        error: null,
    },

    reducers: {
        resetCheckout: (state) => {
            state.loading = false;
            state.success = false;
            state.error = null;
        },
    },

    extraReducers: (builder) => {
        builder

            .addCase(checkoutProducts.pending, (state) => {
                state.loading = true;
                state.success = false;
                state.error = null;
            })

            .addCase(checkoutProducts.fulfilled, (state) => {
                state.loading = false;
                state.success = true;
                state.error = null;
            })

            .addCase(checkoutProducts.rejected, (state, action) => {
                state.loading = false;
                state.success = false;
                state.error = action.payload;
            });
    },
});


export const { resetCheckout } = checkoutSlice.actions;

export default checkoutSlice.reducer;