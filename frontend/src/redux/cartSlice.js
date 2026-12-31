import { createSlice } from "@reduxjs/toolkit";


const loadCart = () => {
    try {
        return JSON.parse(localStorage.getItem("cartItems")) || [];
    } catch {
        return [];
    }
};

const initialState = {
    items: loadCart(),
};


const cartSlice = createSlice({
    name: "cart",

    initialState,

    reducers: {
        addItem: (state, action) => {

            if (!action.payload.currentUserId) {
                 return;
            }
            if(action.payload.is_sold === true){
                return;
            }

            if (Number(action.payload.currentUserId) === Number(action.payload.seller)){
                return
            }
    const existingItem = state.items.find(
        (item) => item.id === action.payload.id
    );

    if (existingItem) {
        return
    } else {
        state.items.push({
            ...action.payload,
            quantity: 1,
        });
    }
},

        removeItem: (state, action) => {
            state.items = state.items.filter(
                (item) => item.id !== action.payload
            );
        },




clearCart: (state) => {
    state.items = [];
},

    },
});

export const {
    addItem,
    removeItem,
    clearCart,
} = cartSlice.actions;
export default cartSlice.reducer;