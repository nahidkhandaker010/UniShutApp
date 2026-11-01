// In dev, Vite proxies "/api" to http://localhost:8080 (see vite.config.js),
// so a relative base keeps the browser and backend connected. In production,
// set VITE_API_BASE to the deployed backend URL.
const BASE_URL = import.meta.env.VITE_API_BASE || "/api";


export async function api(
    endpoint,
    options = {}
) {

    const token =
        localStorage.getItem("token");


    const headers = {
        "Content-Type": "application/json",
        ...options.headers
    };


    if (token) {

        headers.Authorization =
            `Bearer ${token}`;

    }


    return fetch(
        BASE_URL + endpoint,
        {
            ...options,
            headers
        }
    );
}