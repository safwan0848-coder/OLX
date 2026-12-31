import axios from "axios";

const API_BASE_URL =
    import.meta.env.VITE_API_URL ||
    "http://127.0.0.1:8000/api/v1/";

const api = axios.create({
    baseURL: API_BASE_URL,
});

api.interceptors.request.use(
    (config) => {
        const storedAuth = JSON.parse(
            localStorage.getItem("auth")
        );

        const accessToken =
            storedAuth?.accessToken;

        if (accessToken) {
            config.headers.Authorization =
                `Bearer ${accessToken}`;
        }

        if (!(config.data instanceof FormData)) {
            config.headers["Content-Type"] =
                "application/json";
        }

        return config;
    },

    (error) => Promise.reject(error)
);


api.interceptors.response.use(
    (response) => response,

    async (error) => {

        const originalRequest = error.config;

        if (
            error.response?.status === 401 &&
            !originalRequest._retry
        ) {
            originalRequest._retry = true;

            try {

                const storedAuth = JSON.parse(
                    localStorage.getItem("auth")
                );

                const refreshToken =
                    storedAuth?.refreshToken;

                if (!refreshToken) {
                    return Promise.reject(error);
                }

                const response = await axios.post(
                    `${API_BASE_URL}token/refresh/`,
                    {
                        refresh: refreshToken,
                    }
                );

                const newAccessToken =
                    response.data.access;

                const updatedAuth = {
                    ...storedAuth,
                    accessToken: newAccessToken,
                };

                localStorage.setItem(
                    "auth",
                    JSON.stringify(updatedAuth)
                );

                originalRequest.headers.Authorization =
                    `Bearer ${newAccessToken}`;

                return api(originalRequest);

            } catch (refreshError) {

                localStorage.removeItem("auth");

                window.location.href =
                    "/login";

                return Promise.reject(
                    refreshError
                );
            }
        }

        return Promise.reject(error);
    }
);

export default api;