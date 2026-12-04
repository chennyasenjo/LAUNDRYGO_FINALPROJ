import { useEffect, useRef, useState } from "react";
import { Icon as PictureIcon } from "../shared/PortalIcon.jsx";
import { updateProfilePhoto, validateProfilePhotoFile } from "../../services/profilePhotoService.js";
import ProfileAvatar from "./ProfileAvatar.jsx";
import "./ProfilePhotoControl.css";

export default function ProfilePhotoControl({
  name,
  profilePhoto,
  avatarClassName,
  avatarWrapClassName = "",
  editButtonClassName = "",
}) {
  const inputRef = useRef(null);
  const [photo, setPhoto] = useState(profilePhoto || null);
  const [message, setMessage] = useState("");
  const [messageIsError, setMessageIsError] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setPhoto(profilePhoto || null);
  }, [profilePhoto]);

  async function savePhoto(file) {
    setMessage("");
    setMessageIsError(false);
    setSaving(true);
    try {
      const updated = await updateProfilePhoto(file);
      setPhoto(updated.profilePhoto || null);
      setMessage(file ? "Profile photo updated." : "Profile photo removed.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update your profile photo.");
      setMessageIsError(true);
    } finally {
      setSaving(false);
    }
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const validationError = validateProfilePhotoFile(file);
    if (validationError) {
      setMessage(validationError);
      setMessageIsError(true);
      return;
    }

    void savePhoto(file);
  }

  return (
    <div className={`profile-photo-control${avatarWrapClassName ? " profile-photo-control--expanded" : ""}`}>
      <div className={`profile-photo-control__avatar-wrap ${avatarWrapClassName}`.trim()}>
        <div className={`profile-photo-control__avatar ${avatarClassName}`.trim()} aria-hidden="true">
          <ProfileAvatar name={name} profilePhoto={photo} />
        </div>
        <button
          type="button"
          className={`profile-photo-control__edit ${editButtonClassName}`.trim()}
          aria-label="Change profile photo"
          title="Change profile photo"
          disabled={saving}
          onClick={() => inputRef.current?.click()}
        >
          <PictureIcon name="edit" size={14} />
        </button>
      </div>
      <input
        ref={inputRef}
        className="profile-photo-control__input"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-label="Choose a profile photo"
        onChange={handleFileChange}
      />
      {photo && (
        <button
          type="button"
          className="profile-photo-control__remove"
          disabled={saving}
          onClick={() => void savePhoto(null)}
        >
          Remove photo
        </button>
      )}
      {message && (
        <span
          className={`profile-photo-control__message${messageIsError ? " is-error" : ""}`}
          role={messageIsError ? "alert" : "status"}
        >
          {message}
        </span>
      )}
    </div>
  );
}
