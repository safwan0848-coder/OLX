import { createSlice } from "@reduxjs/toolkit";


const getStoredAuth = () => {
    try {
        const storedAuth = localStorage.getItem("auth");

        if (!storedAuth) {
            return null;
        }

        return JSON.parse(storedAuth);

    } catch (error) {
        console.error(
            "Failed to read auth from localStorage:",
            error
        );

        localStorage.removeItem("auth");

        return null;
    }
};


const storedAuth = getStoredAuth();


const initialState = storedAuth || {
    user: null,
    accessToken: null,
    refreshToken: null,
    isAuthenticated: false,
};


const authSlice = createSlice({
    name: "auth",

    initialState,

    reducers: {

        login: (state, action) => {

            state.user = action.payload.user;

            state.accessToken =
                action.payload.access;

            state.refreshToken =
                action.payload.refresh;

            state.isAuthenticated = true;


            localStorage.setItem(
                "auth",
                JSON.stringify({
                    user: state.user,
                    accessToken: state.accessToken,
                    refreshToken: state.refreshToken,
                    isAuthenticated:
                        state.isAuthenticated,
                })
            );
        },

        logout: (state) => {

            state.user = null;

            state.accessToken = null;

            state.refreshToken = null;

            state.isAuthenticated = false;


            localStorage.removeItem("auth");
        },

        updateAccessToken: (state, action) => {

            state.accessToken = action.payload;

            localStorage.setItem(
                "auth",
                JSON.stringify({
                    user: state.user,
                    accessToken:
                        state.accessToken,
                    refreshToken:
                        state.refreshToken,
                    isAuthenticated:
                        state.isAuthenticated,
                })
            );
        },
    },
});


export const {
    login,
    logout,
    updateAccessToken,
} = authSlice.actions;


export default authSlice.reducer;