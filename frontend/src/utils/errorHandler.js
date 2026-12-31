const pickFirst = (value) => {
    if (!value) return null;
    return Array.isArray(value) ? value[0] : value;
};

// Pulls the most useful human-readable message out of an API error response.
// Handles both plain DRF responses ({non_field_errors: [...]}) and the
// project's wrapped response ({message, errors: {...}}).
export const extractApiError = (error, fallback) => {
    if (!error.response) {
        return (
            "Cannot reach the server. Make sure the backend is running " +
            "on http://127.0.0.1:8000."
        );
    }

    const data = error.response.data;

    if (typeof data === "string") {
        return data;
    }

    return (
        pickFirst(data?.non_field_errors) ||
        pickFirst(data?.detail) ||
        pickFirst(data?.errors?.non_field_errors) ||
        pickFirst(data?.errors?.detail) ||
        pickFirst(data?.email) ||
        pickFirst(data?.name) ||
        pickFirst(data?.password) ||
        pickFirst(data?.confirm_password) ||
        pickFirst(data?.errors?.email) ||
        pickFirst(data?.errors?.name) ||
        pickFirst(data?.errors?.password) ||
        pickFirst(data?.errors?.confirm_password) ||
        pickFirst(data?.message) ||
        fallback
    );
};

export const getErrorMessage = (error) => {
    if (!error.response) {
        return {
            type: "network",
            message:
                "Network error. Please check your internet connection or server.",
        };
    }

    const status = error.response.status;
    const data = error.response.data;

    if (status === 400) {
        return {
            type: "validation",
            message: data.message || "Please check your input.",
            errors: data.errors || data,
        };
    }

    if (status === 401) {
        return {
            type: "auth",
            message:
                "You are not authorized. Please login again.",
        };
    }

    if (status === 403) {
        return {
            type: "permission",
            message:
                "You do not have permission to perform this action.",
        };
    }

    if (status === 404) {
        return {
            type: "not_found",
            message:
                "The requested resource was not found.",
        };
    }

    if (status === 500) {
        return {
            type: "server",
            message:
                "Server error. Please try again later.",
        };
    }

    return {
        type: "unknown",
        message:
            "Something went wrong. Please try again.",
    };
};