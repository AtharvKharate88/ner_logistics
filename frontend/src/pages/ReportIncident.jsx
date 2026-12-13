import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { API_BASE_URL } from "../services/api";
import { logout } from "../utils/auth";
import "./ReportIncident.css";

const INITIAL_FORM = {
  type: "LANDSLIDE",
  severity: "MEDIUM",
  latitude: "",
  longitude: "",
  description: "",
};

function ReportIncident() {
  const navigate = useNavigate();

  const [form, setForm] = useState(INITIAL_FORM);
  const [photo, setPhoto] = useState(null);
  const [loading, setLoading] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(null);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      setPhoto(null);
      return;
    }

    setPhoto(file);
  };

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by this browser.");
      return;
    }

    setError("");
    setLocationLoading(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setForm((current) => ({
          ...current,
          latitude: position.coords.latitude.toFixed(7),
          longitude: position.coords.longitude.toFixed(7),
        }));

        setLocationLoading(false);
      },
      (locationError) => {
        setLocationLoading(false);

        if (locationError.code === 1) {
          setError("Location permission was denied.");
        } else {
          setError("Unable to get your current location.");
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
      }
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess(null);

    if (!form.latitude || !form.longitude) {
      setError("Add the location first: use your location or type the coordinates.");
      return;
    }

    setLoading(true);

    try {
      const token = localStorage.getItem("ner_token");

      if (!token) {
        navigate("/field-officer/login");
        return;
      }

      const formData = new FormData();

      formData.append("latitude", form.latitude);
      formData.append("longitude", form.longitude);
      formData.append("type", form.type);
      formData.append("severity", form.severity);
      formData.append("description", form.description);

      if (photo) {
        formData.append("photo", photo);
      }

      const response = await fetch(`${API_BASE_URL}/api/incidents`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      // Expired or revoked login: clear it and ask the officer to log in again.
      if (response.status === 401) {
        logout();
        navigate("/field-officer/login");
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to report incident.");
      }

      setSuccess(data);

      setForm(INITIAL_FORM);
      setPhoto(null);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="report-incident">
      <div className="report-incident__header">
        <div>
          <h1>Report an incident</h1>

          <p>
            Tell travellers about a problem on the road. Your report appears on
            any planned route that passes nearby.
          </p>
        </div>
      </div>

      {success ? (
        <div className="report-incident__success">
          <div>
            <h2>Report sent</h2>

            {success.incident?.incidentId ? (
              <p>
                Reference <strong>{success.incident.incidentId}</strong>
              </p>
            ) : null}

            <p>
              Anyone planning a route near this spot will now see it.
            </p>

            <div className="report-incident__success-actions">
              <button
                type="button"
                onClick={() => navigate("/dashboard")}
              >
                Back to dashboard
              </button>
              <button
                type="button"
                className="report-incident__secondary"
                onClick={() => setSuccess(null)}
              >
                Report another
              </button>
            </div>
          </div>
        </div>
      ) : (
        <form
          className="report-incident__form"
          onSubmit={handleSubmit}
        >
          <div className="report-incident__section">
            <h2>What happened</h2>

            <div className="report-incident__grid">
              <label>
                <span>Type</span>

                <select
                  name="type"
                  value={form.type}
                  onChange={handleChange}
                >
                  <option value="LANDSLIDE">Landslide</option>
                  <option value="FLOOD">Flood</option>
                  <option value="ROAD_DAMAGE">Road damage</option>
                  <option value="BRIDGE_DAMAGE">
                    Bridge damage
                  </option>
                  <option value="ACCIDENT">Accident</option>
                  <option value="CONGESTION">Congestion</option>
                  <option value="OTHER">Other</option>
                </select>
              </label>

              <label>
                <span>Severity</span>

                <select
                  name="severity"
                  value={form.severity}
                  onChange={handleChange}
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="CRITICAL">Critical</option>
                </select>
              </label>
            </div>

            <label>
              <span>Details (optional)</span>

              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="For example: debris covering one lane near the bridge, traffic moving slowly"
                rows="5"
              />
            </label>
          </div>

          <div className="report-incident__section">
            <div className="report-incident__section-header">
              <div>
                <h2>Where</h2>

                <p>
                  Use your phone's location, or type the coordinates.
                </p>
              </div>

              <button
                type="button"
                className="report-incident__location-button"
                onClick={useCurrentLocation}
                disabled={locationLoading}
              >
                {locationLoading
                  ? "Finding your location…"
                  : "Use my location"}
              </button>
            </div>

            <div className="report-incident__grid">
              <label>
                <span>Latitude</span>

                <input
                  type="number"
                  name="latitude"
                  value={form.latitude}
                  onChange={handleChange}
                  step="any"
                  placeholder="e.g. 25.9578198"
                  required
                />
              </label>

              <label>
                <span>Longitude</span>

                <input
                  type="number"
                  name="longitude"
                  value={form.longitude}
                  onChange={handleChange}
                  step="any"
                  placeholder="e.g. 91.8496976"
                  required
                />
              </label>
            </div>
          </div>

          <div className="report-incident__section">
            <h2>Photo (optional)</h2>

            <label className="report-incident__file">
              <span>{photo ? "Change photo" : "Choose a photo"}</span>

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoChange}
              />

              {photo ? (
                <small>{photo.name}</small>
              ) : (
                <small>
                  JPG, PNG or WEBP, up to 5 MB
                </small>
              )}
            </label>
          </div>

          {error ? (
            <div className="report-incident__error">
              {error}
            </div>
          ) : null}

          <div className="report-incident__actions">
            <button
              type="button"
              onClick={() => navigate("/dashboard")}
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading}
            >
              {loading
                ? "Sending…"
                : "Send report"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

export default ReportIncident;