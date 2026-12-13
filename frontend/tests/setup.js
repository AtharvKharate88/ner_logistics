import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// Leaflet can't draw in jsdom. These stand-ins expose what the app asks the map to show.
vi.mock("react-leaflet", async () => {
  const { createElement } = await import("react");
  const map = { invalidateSize() {}, setView() {}, fitBounds() {} };
  const box = (testId) => ({ children }) => createElement("div", { "data-testid": testId }, children);
  return {
    MapContainer: box("map"),
    TileLayer: () => null,
    Marker: box("map-marker"),
    Popup: box("map-popup"),
    Polyline: ({ positions, pathOptions }) =>
      createElement("div", {
        "data-testid": "map-line",
        "data-points": positions.length,
        "data-weight": pathOptions?.weight,
        "data-dash": String(pathOptions?.dashArray),
      }),
    useMap: () => map,
  };
});

window.scrollTo = () => {};

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});
