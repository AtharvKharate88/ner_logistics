import { apiRequest } from "./api";

export async function getRouteHistory() {
    const payload = await apiRequest("/api/routes/history");

    if (!payload || !Array.isArray(payload.routes)) {
        throw new Error("The route history service returned an unexpected response.");
    }

    return payload.routes;
}
