import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./authSlice";
import productReducer from "./productSlice";
import cartReducer from "./cartSlice";
import checkoutReducer from "./checkoutSlice";

export const store = configureStore({
    reducer: {
        auth: authReducer,
        products: productReducer,
        cart: cartReducer,
        checkout: checkoutReducer,

    },
});

store.subscribe(() => {
    const cartItems = store.getState().cart.items;

    localStorage.setItem(
        "cartItems",
        JSON.stringify(cartItems)
    );
});