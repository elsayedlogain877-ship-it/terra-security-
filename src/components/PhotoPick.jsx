import { useRef } from "react";
import { Person } from "./Icons.jsx";
import { readPhoto } from "../utils.js";

export default function PhotoPick({ photo, onPick, onError }) {
  const ref = useRef(null);
  const change = async (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!f) return;
    try {
      onPick(await readPhoto(f));
    } catch (x) {
      onError(x.message);
    }
  };
  return (
    <>
      <input ref={ref} type="file" accept="image/*" hidden onChange={change} />
      <button type="button" className="av" aria-label={photo ? "Change photo" : "Add photo"} onClick={() => ref.current.click()}>
        {photo ? <img src={photo} alt="" /> : <Person />}
        <span className="edit">{photo ? "✎" : "+"}</span>
      </button>
    </>
  );
}
