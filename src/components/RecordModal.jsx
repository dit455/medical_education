import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { X, CircleCheck } from "lucide-react";
import { formatDate, isDateField, parseDisplayDate } from "../utils.js";
import { sendInstitutionOtp } from "../api.js";

// Generic field-driven form modal used for add/edit/view of any entity row.
// `fields` is an array of [key, label, options?] tuples; an `options` array
// renders a <select>, otherwise a plain text <input>.
export default function RecordModal({ mode, row, fields, title, onClose, onSave, emailOtp = false, cleanNames = false, requiredKeys = [] }) {
  const [otpSent, setOtpSent] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  // In add/edit mode, date-like fields ("examDate", "studentDob", plain
  // "date", etc.) are shown to the user as DD/MM/YYYY, so pre-format any
  // incoming ISO values here. View mode formats separately, at display time.
  const [formValues, setFormValues] = useState(() => {
    if (mode === "view") return row;
    const initial = { ...row };
    fields.forEach(([key, , options]) => {
      if (!options && isDateField(key) && initial[key]) {
        initial[key] = formatDate(initial[key]);
      }
    });
    return initial;
  });
  const isViewMode = mode === "view";

  // Dropdown options (region / category) load from the API a moment after the
  // modal opens. The <select> then SHOWS the first option, but formValues has
  // no value for it yet - so an untouched dropdown would be submitted empty.
  // Keep the state in sync with what is actually displayed.
  useEffect(() => {
    if (isViewMode) return;
    setFormValues((prev) => {
      let changed = false;
      const next = { ...prev };
      fields.forEach(([key, , options]) => {
        if (!options || options.length === 0) return;
        const normalized = options.map((option) =>
          typeof option === "object" && option !== null ? option : { value: option, label: option },
        );
        const match = normalized.find(
          (o) => o.value === next[key] || o.label === next[key],
        );
        const resolved = match ? match.value : normalized[0].value;
        if (next[key] !== resolved) {
          next[key] = resolved;
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [fields, isViewMode]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);

  function setField(key, value) {
    setFormValues((prev) => {
      const next = { ...prev, [key]: value };
      if (emailOtp && key === "email") next.otp = "";
      return next;
    });
    if (emailOtp && key === "email") setOtpSent(false);
  }

  async function handleSendOtp() {
    const email = (formValues.email || "").trim();
    if (!/^[^\s@]+@gmail\.com$/i.test(email)) {
      alert("Enter a valid Gmail address first.");
      return;
    }
    setOtpSending(true);
    try {
      await sendInstitutionOtp(email);
      setOtpSent(true);
      alert(`OTP sent to ${email}. Enter the 6-digit code to continue.`);
    } catch (err) {
      alert(err.message || "Could not send OTP.");
    } finally {
      setOtpSending(false);
    }
  }

    return createPortal(
    <div className="modal-backdrop" role="presentation">
      <section className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-heading">
          <div>
            <p className="eyebrow">{mode}</p>
            <h3>{title}</h3>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={24} />
          </button>
        </div>

        {isViewMode ? (
          <div className="view-grid">
            {fields.map(([key, label, options]) => {
              const normalizedOptions = options
                ? options.map((option) =>
                    typeof option === "object" && option !== null
                      ? option
                      : { value: option, label: option },
                  )
                : null;
              const raw = formValues[key];
              const display = normalizedOptions
                ? normalizedOptions.find(
                    (o) => o.value === raw || o.label === raw,
                  )?.label ?? raw ?? "—"
                : isDateField(key)
                  ? formatDate(raw) ?? "—"
                  : raw ?? "—";
                  return (
                <div className="view-row" key={key}>
                  <span className="view-label">{label}</span>
                  <span className="view-value">{display === "" ? "—" : display}</span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="form-grid">
            {fields.map(([key, label, options]) => {
              // Options can be plain strings (legacy) or { value, label } objects
              // (used for DB-backed dropdowns like region/year/semester, where the
              // stored value is an id but the user should see a readable name).
              const normalizedOptions = options
                ? options.map((option) =>
                    typeof option === "object" && option !== null
                      ? option
                      : { value: option, label: option },
                  )
                : null;
              // The stored row value may be the option's id (value) or, for rows
              // loaded from the API with a human-readable display field (e.g. an
              // institution's region name), its label - match either way so the
              // <select> shows the right entry instead of falling back to blank.
              const currentValue = normalizedOptions
                ? normalizedOptions.find(
                    (option) => option.value === formValues[key] || option.label === formValues[key],
                  )?.value ?? normalizedOptions[0]?.value ?? ""
                : null;
              return (
                <label key={key}>
                  <span>{label}{requiredKeys.includes(key) && " *"}</span>
                  {normalizedOptions ? (
                    <select
                      aria-label={label}
                      data-field={key}
                      name={key}
                      value={currentValue}
                      onChange={(e) => setField(key, e.target.value)}
                      disabled={isViewMode}
                    >
                      {normalizedOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  ) : (
                      <input
                      type={key === "password" ? "password" : "text"}
                      aria-label={label}
                      data-field={key}
                      name={key}
                      placeholder={key === "email" ? "name@gmail.com" : isDateField(key) ? "DD/MM/YYYY" : undefined}
                      value={formValues[key] || ""}
                      onChange={(e) =>
                        setField(
                          key,
                          key === "name" || key === "subject" || key === "abbreviation"
                              ? (cleanNames
                                ? e.target.value.toUpperCase().replace(/[^A-Z0-9 ]/g, "").replace(/^\s+/, "").replace(/\s{2,}/g, " ")
                                : e.target.value.toUpperCase())
                            : e.target.value
                        )
                      }
                      style={key === "name" || key === "subject" || key === "abbreviation" ? { textTransform: "uppercase" } : undefined}
                                            disabled={isViewMode}
                    />
                  )}
                  {emailOtp && key === "email" && (
                    <button
                      type="button"
                      className="secondary-btn"
                      style={{ marginTop: 6 }}
                      onClick={handleSendOtp}
                      disabled={otpSending || !formValues.email}
                    >
                      {otpSending ? "Sending..." : otpSent ? "Resend OTP" : "Send OTP"}
                    </button>
                  )}
                </label>
              );
            })}
            {emailOtp && otpSent && (
              <label>
                <span>Email OTP</span>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="6-digit code"
                  value={formValues.otp || ""}
                  onChange={(e) =>
                    setFormValues((prev) => ({ ...prev, otp: e.target.value.replace(/\D/g, "") }))
                  }
                />
              </label>
            )}
          </div>
        )}

        <div className="modal-actions">
          <button className="secondary-btn" onClick={onClose}>
            Cancel
          </button>
            {!isViewMode && (
            <button
              className="primary-btn"
                onClick={async () => {
                if (emailOtp && !/^\d{6}$/.test(formValues.otp || "")) {
                  alert(otpSent ? "Enter the 6-digit OTP sent to the email." : "Click Send OTP to verify the email first.");
                  return;
                }
                const payload = { ...formValues };
                fields.forEach(([key, , options]) => {
                  if (options && options.length) {
                    const normalized = options.map((option) =>
                      typeof option === "object" && option !== null
                        ? option
                        : { value: option, label: option },
                    );
                    const match = normalized.find(
                      (o) => o.value === payload[key] || o.label === payload[key],
                    );
                    payload[key] = match ? match.value : normalized[0].value;
                  } else if (!options && isDateField(key)) {
                    payload[key] = parseDisplayDate(payload[key]);
                  }
                });
                try {
                  await onSave(payload);
                } catch (err) {
                  alert(err.message || "Could not save.");
                }
              }}
            >
              <CircleCheck size={24} />
              Save
            </button>
          )}
        </div>
            </section>
    </div>,
    document.body
  );
}