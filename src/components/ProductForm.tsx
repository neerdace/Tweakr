"use client";

import { useActionState, useState } from "react";
import { upload } from "@vercel/blob/client";
import { saveProduct } from "@/app/actions/admin";
import type { FormState } from "@/app/actions/auth";

type Initial = {
  id?: number; name: string; description: string; price: string; compareAt: string; sku: string; format: string; software: string; fileLabel: string | null; fileSize: number;
  categoryId: string; imageUrl: string; image: string | null; featured: boolean; active: boolean;
};
export const EMPTY_PRODUCT: Initial = { name: "", description: "", price: "", compareAt: "", sku: "", format: "", software: "", fileLabel: null, fileSize: 0, categoryId: "", imageUrl: "", image: null, featured: false, active: true };

const hex = (n: number) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => b.toString(16).padStart(2, "0")).join("");

export default function ProductForm({ initial, categories, direct = false }: { initial: Initial; categories: { id: number; name: string }[]; direct?: "s3" | "blob" | false }) {
  // On Vercel the asset file goes from the browser straight to Blob (the form only receives its name).
  const [up, setUp] = useState<{ phase: "idle" | "busy" | "done" | "error"; pct: number; name: string; label: string; size: number; msg: string }>({ phase: "idle", pct: 0, name: "", label: "", size: 0, msg: "" });
  async function pick(file: File | undefined) {
    if (!file) { setUp({ phase: "idle", pct: 0, name: "", label: "", size: 0, msg: "" }); return; }
    const ext = (file.name.split(".").pop() ?? "").toLowerCase();
    const name = `${hex(16)}.${ext}`;
    setUp({ phase: "busy", pct: 0, name: "", label: file.name, size: file.size, msg: "" });
    try {
      if (direct === "s3") {
        const r = await fetch("/api/upload-url", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) });
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || "Could not start the upload");
        await new Promise<void>((resolve, reject) => {
          const x = new XMLHttpRequest();
          x.open("PUT", j.url);
          x.setRequestHeader("Content-Type", j.type);
          x.upload.onprogress = (e) => e.lengthComputable && setUp((u) => ({ ...u, pct: Math.round((e.loaded / e.total) * 100) }));
          x.onload = () => (x.status >= 200 && x.status < 300 ? resolve() : reject(new Error(`Storage refused the file (${x.status}). Check the bucket CORS rule in the guide.`)));
          x.onerror = () => reject(new Error("The browser could not reach the storage. Check the bucket CORS rule in the guide."));
          x.send(file);
        });
      } else {
        await upload(`assets/${name}`, file, { access: "private", handleUploadUrl: "/api/blob-upload", multipart: file.size > 8 * 1024 * 1024, onUploadProgress: (e) => setUp((u) => ({ ...u, pct: Math.round(e.percentage) })) });
      }
      setUp({ phase: "done", pct: 100, name, label: file.name, size: file.size, msg: "" });
    } catch (e) {
      setUp({ phase: "error", pct: 0, name: "", label: "", size: 0, msg: e instanceof Error ? e.message : "Upload failed" });
    }
  }
  const [state, action, pending] = useActionState<FormState, FormData>(saveProduct, undefined);
  const sv = (k: string, d: string) => (typeof state?.values?.[k] === "string" ? (state.values![k] as string) : d);
  // After a failed save, remember the checkbox choices too.
  const flag = (k: "featured" | "active", d: boolean) => (state?.values ? state.values[k] === "on" : d);
  const editing = !!initial.id;

  return (
    <form action={action} className="pform" encType="multipart/form-data">
      {editing ? <input type="hidden" name="id" value={initial.id} /> : null}
      <div className="box">
        <div className="field"><label htmlFor="name">Product name</label><input className="input" id="name" name="name" required maxLength={120} defaultValue={sv("name", initial.name)} placeholder="Golden Hour LUT Pack" /></div>
        <div className="field"><label htmlFor="description">Description</label><textarea className="input" id="description" name="description" required maxLength={3000} defaultValue={sv("description", initial.description)} placeholder="What is inside, the look or style, how to install it, what software it needs." /></div>
        <div className="row2">
          <div className="field"><label htmlFor="price">Price</label><input className="input" id="price" name="price" type="number" inputMode="decimal" min="0" step="0.01" required defaultValue={sv("price", initial.price)} placeholder="19.99" /><span className="hint">What the customer pays. Write 19.99. Use 0 for a free asset.</span></div>
          <div className="field"><label htmlFor="compareAt">Old price (optional)</label><input className="input" id="compareAt" name="compareAt" type="number" inputMode="decimal" min="0.01" step="0.01" defaultValue={sv("compareAt", initial.compareAt)} placeholder="24.99" /><span className="hint">If higher than the price, the product shows a SALE tag.</span></div>
        </div>
        <div className="row2">
          <div className="field"><label htmlFor="sku">SKU</label><input className="input" id="sku" name="sku" required maxLength={40} defaultValue={sv("sku", initial.sku)} placeholder="LUT-1001" /><span className="hint">Your own unique code.</span></div>
          <div className="field"><label htmlFor="categoryId">Category</label>
            <select className="input" id="categoryId" name="categoryId" defaultValue={sv("categoryId", initial.categoryId)}>
              <option value="">No category</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select></div>
        </div>
        <div className="row2">
          <div className="field"><label htmlFor="format">What is inside</label><input className="input" id="format" name="format" maxLength={120} defaultValue={sv("format", initial.format)} placeholder="24 .cube LUTs, 4K" /><span className="hint">Shown as &quot;You get&quot; on the product page.</span></div>
          <div className="field"><label htmlFor="software">Works with</label><input className="input" id="software" name="software" maxLength={160} defaultValue={sv("software", initial.software)} placeholder="Premiere Pro, DaVinci Resolve" /><span className="hint">Software names, separated by commas.</span></div>
        </div>
      </div>

      <div className="stack">
        <div className="box">
          <h2>Asset file</h2>
          {initial.fileLabel ? <p className="hint" style={{ marginTop: 0 }}>Current file: <b>{initial.fileLabel}</b> ({(initial.fileSize / 1024 / 1024).toFixed(1)} MB). Choosing a new file replaces it for everyone who bought it.</p> : <p className="hint" style={{ marginTop: 0 }}>This is what buyers download. Zip several files together.</p>}
          <div className="field"><label htmlFor="assetFile">{initial.fileLabel ? "Replace the file" : "Asset file"}</label>
            {direct ? (
              <>
                <input className="input" id="assetFile" type="file" required={!initial.fileLabel && up.phase !== "done"} onChange={(e) => pick(e.target.files?.[0])} />
                <input type="hidden" name="assetName" value={up.name} /><input type="hidden" name="assetLabel" value={up.label} /><input type="hidden" name="assetSize" value={up.size} />
                {up.phase === "busy" ? <span className="hint" role="status">Uploading {up.label}... {up.pct}%</span> : null}
                {up.phase === "done" ? <span className="hint" role="status">Uploaded: {up.label}. Now press Save.</span> : null}
                {up.phase === "error" ? <span className="hint" role="alert" style={{ color: "var(--danger)" }}>{up.msg} Choose the file again.</span> : null}
              </>
            ) : <input className="input" id="assetFile" name="assetFile" type="file" required={!initial.fileLabel} />}<span className="hint">Up to 100 MB. ZIP, CUBE, MP4, MOV, WAV, MP3, PSD, MOGRT, XMP, DNG, TTF, OTF, PDF and more.</span></div>
        </div>
        <div className="box">
          <h2>Preview image</h2>
          {initial.image ? <div className="preview"><img src={initial.image} alt="Current product" /></div> : <p className="hint">No preview yet. Until you add one, the shop shows simple artwork.</p>}
          <div className="field"><label htmlFor="imageFile">{initial.image ? "Replace image" : "Upload an image"}</label><input className="input" id="imageFile" name="imageFile" type="file" accept="image/png,image/jpeg,image/webp" /><span className="hint">JPG, PNG or WebP, up to 2 MB. Square images look best.</span></div>
          <div className="field"><label htmlFor="imageUrl">Or paste an image link</label><input className="input" id="imageUrl" name="imageUrl" type="url" defaultValue={sv("imageUrl", initial.imageUrl)} placeholder="https://..." /></div>
          {initial.image ? <label className="checks"><span style={{ display: "inline-flex", gap: 8, alignItems: "center", fontSize: 14 }}><input type="checkbox" name="removeImage" /> Remove the current image</span></label> : null}
        </div>
        <div className="box">
          <h2>Visibility</h2>
          <div className="checks" style={{ flexDirection: "column", gap: 10 }}>
            <label><input type="checkbox" name="active" defaultChecked={flag("active", initial.active)} /> Show in the shop</label>
            <label><input type="checkbox" name="featured" defaultChecked={flag("featured", initial.featured)} /> Feature on the home page</label>
          </div>
        </div>
        {state?.error ? <div className="alert err" role="alert">{state.error}</div> : null}
        {state?.error ? <p className="hint">If you chose files, choose the files again: browsers clear file fields after an error.</p> : null}
        <button className="btn primary block" type="submit" disabled={pending || up.phase === "busy"}>{pending ? "Saving..." : editing ? "Save changes" : "Add product"}</button>
      </div>
    </form>
  );
}
