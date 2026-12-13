import { useEffect } from "react";
import "./ConfirmDeleteModal.css";

function ConfirmDeleteModal({ isOpen, title, itemName, onCancel, onConfirm }) {
  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e) {
      if (e.key === "Escape") onCancel();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      className="seller-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="seller-delete-modal-title"
      onClick={onCancel}
    >
      <div
        className="seller-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="seller-modal-icon" aria-hidden="true">🗑️</div>
        <h2 id="seller-delete-modal-title">{title || "Delete Property?"}</h2>
        <p>
          Are you sure you want to delete{" "}
          <strong>{itemName || "this property"}</strong>? This action cannot be
          undone.
        </p>

        <div className="seller-modal-actions">
          <button
            type="button"
            className="seller-modal-cancel"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className="seller-modal-confirm"
            onClick={onConfirm}
          >
            Delete Property
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmDeleteModal;
