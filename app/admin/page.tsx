"use client";

import React, { useEffect, useState, useRef } from "react";
import Image from "next/image";
import { Upload, Plus, Save, Trash2, Lock, Check, Ruler, Layers, Box, X } from "lucide-react";

interface AdminDesign {
  _id: string;
  title: string;
  category: string;
  galleryType: "invites" | "boxes";
  imageUrl: string;
  altText: string;
  order: number;
  subImages?: string[];
  sizeSpec?: string;
  includeSpec?: string;
  moqSpec?: string;
}

const CATEGORIES = [
  "New Arrival",
  "Royal",
  "Acrylic",
  "Digital",
  "Floral",
  "Box Invitation",
  "Favor Box",
  "Announcement Box",
  "Card Box",
  "Rigid Box",
  "Packaging",
];

const DEFAULT_SIZE = 'Card: 5" × 7" (127 × 178 mm) · Envelope: 5.25" × 7.25" (Custom die-cut sizes available upon request).';
const DEFAULT_INCLUDE = "Outer Luxury Foil Envelope, Main Invitation Card, Event/RSVP Insert, & Custom Embossed Wax Seal Medallion.";
const DEFAULT_MOQ = "50 Pieces minimum order for custom hot-foil stamping & bespoke calligraphy.";

export default function AdminReplicaPage() {
  const [pin, setPin] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [authError, setAuthError] = useState("");

  const [designs, setDesigns] = useState<AdminDesign[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [draft, setDraft] = useState<AdminDesign | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");

  const mainFileRef = useRef<HTMLInputElement>(null);
  const subFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/admin/designs")
      .then((r) => r.json())
      .then((data) => {
        const list: AdminDesign[] = data.designs || [];
        setDesigns(list);
        if (list.length > 0) {
          setSelectedId(list[0]._id);
          setDraft({
            ...list[0],
            sizeSpec: list[0].sizeSpec || DEFAULT_SIZE,
            includeSpec: list[0].includeSpec || DEFAULT_INCLUDE,
            moqSpec: list[0].moqSpec || DEFAULT_MOQ,
            subImages: list[0].subImages || [list[0].imageUrl],
          });
        }
      });
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pin.trim()) return;
    setAuthError("");
    setAuthenticated(true);
  };

  const selectDesign = (id: string) => {
    const found = designs.find((d) => d._id === id);
    if (!found) return;
    setSelectedId(id);
    setDraft({
      ...found,
      sizeSpec: found.sizeSpec || DEFAULT_SIZE,
      includeSpec: found.includeSpec || DEFAULT_INCLUDE,
      moqSpec: found.moqSpec || DEFAULT_MOQ,
      subImages: found.subImages && found.subImages.length > 0 ? found.subImages : [found.imageUrl],
    });
    setSavedMsg("");
  };

  const handleNewDesign = () => {
    const newId = `custom_${Date.now()}`;
    const created: AdminDesign = {
      _id: newId,
      title: "New Custom Suite",
      category: "New Arrival",
      galleryType: "invites",
      imageUrl: "/assets/invites/sh-3.jpg",
      altText: "Baroque luxury custom invitation",
      order: designs.length + 1,
      subImages: ["/assets/invites/sh-3.jpg"],
      sizeSpec: DEFAULT_SIZE,
      includeSpec: DEFAULT_INCLUDE,
      moqSpec: DEFAULT_MOQ,
    };
    setDesigns([created, ...designs]);
    setSelectedId(newId);
    setDraft(created);
    setSavedMsg("");
  };

  const uploadFile = async (file: File): Promise<string | null> => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/designs", {
      method: "POST",
      headers: { "x-admin-pin": pin },
      body: fd,
    });
    if (res.status === 401) {
      setAuthenticated(false);
      setAuthError("Invalid Admin PIN. Please try again.");
      return null;
    }
    const data = await res.json();
    return data.url || null;
  };

  const handleMainImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !draft) return;
    const url = await uploadFile(file);
    if (url) {
      setDraft({
        ...draft,
        imageUrl: url,
        subImages: [url, ...(draft.subImages || []).filter((u) => u !== draft.imageUrl)],
      });
    }
  };

  const handleSubImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !draft) return;
    const url = await uploadFile(file);
    if (url) {
      setDraft({
        ...draft,
        subImages: [...(draft.subImages || []), url],
      });
    }
  };

  const handleSave = async () => {
    if (!draft) return;
    setSaving(true);
    setSavedMsg("");
    try {
      const res = await fetch("/api/admin/designs", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-pin": pin,
        },
        body: JSON.stringify(draft),
      });
      if (res.status === 401) {
        setAuthenticated(false);
        setAuthError("Invalid Admin PIN. Please try again.");
        return;
      }
      if (res.ok) {
        setDesigns((prev) => prev.map((d) => (d._id === draft._id ? draft : d)));
        setSavedMsg("Saved!");
        setTimeout(() => setSavedMsg(""), 2500);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!draft) return;
    const res = await fetch("/api/admin/designs", {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        "x-admin-pin": pin,
      },
      body: JSON.stringify({ id: draft._id }),
    });
    if (res.ok) {
      const remaining = designs.filter((d) => d._id !== draft._id);
      setDesigns(remaining);
      if (remaining.length > 0) selectDesign(remaining[0]._id);
    }
  };

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center p-6">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm bg-white rounded-3xl shadow-xl border border-black/10 p-8 flex flex-col items-center text-center gap-4"
        >
          <div className="w-12 h-12 rounded-full bg-[#C9A84C]/15 flex items-center justify-center text-[#C9A84C]">
            <Lock size={22} />
          </div>
          <h1 className="font-serif text-2xl text-[#1A1A1A]">Client Studio Editor</h1>
          <p className="text-xs text-[#6B6B6B]">
            Enter your Admin PIN to upload images & edit design details.
          </p>
          <input
            type="password"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="Enter Admin PIN (default: baroque2026)"
            className="w-full px-4 py-3 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#C9A84C]"
          />
          {authError && <p className="text-xs text-red-600">{authError}</p>}
          <button
            type="submit"
            className="w-full py-3 rounded-full bg-[#1A1A1A] text-white text-xs uppercase tracking-widest font-medium hover:bg-[#C9A84C] hover:text-black transition-colors cursor-pointer"
          >
            Unlock Editor
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] pt-28 pb-10 px-4 sm:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Top Control Bar */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-black/10 shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 min-w-[240px]">
            <span className="w-2.5 h-2.5 rounded-full bg-[#C9A84C]" />
            <select
              value={selectedId}
              onChange={(e) => selectDesign(e.target.value)}
              className="flex-1 max-w-md px-3 py-2 rounded-xl border border-black/15 text-sm bg-[#FAF7F2] focus:outline-none focus:border-[#C9A84C]"
            >
              {designs.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.title} ({d.category})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleNewDesign}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#C9A84C] text-xs uppercase tracking-wider font-medium text-[#1A1A1A] hover:bg-[#C9A84C] hover:text-black transition-colors cursor-pointer"
            >
              <Plus size={14} />
              <span>New Design</span>
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#1A1A1A] text-white text-xs uppercase tracking-wider font-medium hover:bg-[#C9A84C] hover:text-black transition-colors cursor-pointer disabled:opacity-50"
            >
              {savedMsg ? <Check size={14} /> : <Save size={14} />}
              <span>{saving ? "Saving..." : savedMsg || "Save Changes"}</span>
            </button>
          </div>
        </div>

        {/* Exact Replica of DesignDetailModal Card (All Fields Editable) */}
        {draft && (
          <div className="bg-[#FAF7F2] rounded-3xl shadow-xl overflow-hidden border border-black/10">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-black/8 bg-white/60">
              <div className="flex items-center gap-3">
                <span className="w-2 h-2 rounded-full bg-[#C9A84C]" />
                <select
                  value={draft.galleryType}
                  onChange={(e) =>
                    setDraft({ ...draft, galleryType: e.target.value as "invites" | "boxes" })
                  }
                  className="text-xs uppercase tracking-widest text-[#6B6B6B] font-medium bg-transparent border border-black/10 rounded-lg px-2 py-1"
                >
                  <option value="invites">Wedding Invites</option>
                  <option value="boxes">Luxury Boxes</option>
                </select>
                <select
                  value={draft.category}
                  onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                  className="text-xs uppercase tracking-widest text-[#6B6B6B] font-medium bg-transparent border border-black/10 rounded-lg px-2 py-1"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex items-center gap-1 text-xs text-red-600 hover:text-red-700 cursor-pointer"
              >
                <Trash2 size={14} />
                <span>Delete</span>
              </button>
            </div>

            {/* Two-Column Replica */}
            <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-black/8">
              {/* LEFT: Main Image + Upload + Sub Images */}
              <div className="lg:col-span-6 p-6 flex flex-col items-center gap-4 bg-white/40">
                <div className="relative w-full aspect-[4/4] rounded-2xl overflow-hidden bg-[#F0ECE1] shadow-md border border-black/5">
                  <Image
                    src={draft.imageUrl}
                    alt={draft.title}
                    fill
                    className="object-cover"
                    sizes="500px"
                  />
                  <button
                    type="button"
                    onClick={() => mainFileRef.current?.click()}
                    className="absolute bottom-3 right-3 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/95 text-[#1A1A1A] text-xs font-medium shadow-md hover:bg-[#C9A84C] transition-colors cursor-pointer"
                  >
                    <Upload size={14} />
                    <span>Upload Main Image</span>
                  </button>
                  <input
                    ref={mainFileRef}
                    type="file"
                    accept="image/*"
                    onChange={handleMainImageUpload}
                    className="hidden"
                  />
                </div>

                {/* Sub Images Strip */}
                <div className="w-full flex items-center justify-center flex-wrap gap-2.5">
                  {(draft.subImages || []).map((url, idx) => (
                    <div
                      key={`${url}-${idx}`}
                      className="relative w-16 h-16 rounded-xl overflow-hidden border border-black/15 bg-white group"
                    >
                      <Image src={url} alt={`Sub ${idx + 1}`} fill className="object-cover" sizes="64px" />
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            subImages: (draft.subImages || []).filter((_, i) => i !== idx),
                          })
                        }
                        className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                        aria-label="Remove sub image"
                      >
                        <X size={11} />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => subFileRef.current?.click()}
                    className="w-16 h-16 rounded-xl border-2 border-dashed border-[#C9A84C]/60 flex flex-col items-center justify-center text-[#C9A84C] hover:bg-[#C9A84C]/10 transition-colors cursor-pointer"
                    title="Upload Sub Image"
                  >
                    <Upload size={16} />
                    <span className="text-[9px] uppercase mt-0.5">Add</span>
                  </button>
                  <input
                    ref={subFileRef}
                    type="file"
                    accept="image/*"
                    onChange={handleSubImageUpload}
                    className="hidden"
                  />
                </div>
              </div>

              {/* RIGHT: Editable Title & Product Specifications */}
              <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between bg-white/80">
                <div className="space-y-5">
                  <div>
                    <label className="block text-[10px] uppercase tracking-widest text-[#6B6B6B] mb-1">
                      Design Title
                    </label>
                    <input
                      type="text"
                      value={draft.title}
                      onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                      className="w-full font-serif text-2xl sm:text-3xl text-[#1A1A1A] bg-transparent border-b border-black/15 pb-1 focus:outline-none focus:border-[#C9A84C]"
                    />
                  </div>

                  {/* Product Specifications Box */}
                  <div className="bg-white rounded-2xl p-5 border border-black/8 shadow-sm space-y-4">
                    <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#9E7D2A] font-semibold">
                      <span className="w-2 h-2 rounded-full bg-[#C9A84C]" />
                      <span>Product Specifications</span>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-[#FAF7F2] border border-[#C9A84C]/30 flex items-center justify-center text-[#9E7D2A] shrink-0">
                        <Ruler size={14} />
                      </div>
                      <div className="flex-1">
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#1A1A1A] mb-1">
                          1. Size
                        </label>
                        <textarea
                          rows={2}
                          value={draft.sizeSpec || ""}
                          onChange={(e) => setDraft({ ...draft, sizeSpec: e.target.value })}
                          className="w-full text-xs text-[#4A4A4A] bg-[#FAF7F2] rounded-lg p-2 border border-black/10 focus:outline-none focus:border-[#C9A84C]"
                        />
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-[#FAF7F2] border border-[#C9A84C]/30 flex items-center justify-center text-[#9E7D2A] shrink-0">
                        <Layers size={14} />
                      </div>
                      <div className="flex-1">
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#1A1A1A] mb-1">
                          2. Include
                        </label>
                        <textarea
                          rows={2}
                          value={draft.includeSpec || ""}
                          onChange={(e) => setDraft({ ...draft, includeSpec: e.target.value })}
                          className="w-full text-xs text-[#4A4A4A] bg-[#FAF7F2] rounded-lg p-2 border border-black/10 focus:outline-none focus:border-[#C9A84C]"
                        />
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-[#FAF7F2] border border-[#C9A84C]/30 flex items-center justify-center text-[#9E7D2A] shrink-0">
                        <Box size={14} />
                      </div>
                      <div className="flex-1">
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#1A1A1A] mb-1">
                          3. MOQ (Minimum Order Quantity)
                        </label>
                        <textarea
                          rows={2}
                          value={draft.moqSpec || ""}
                          onChange={(e) => setDraft({ ...draft, moqSpec: e.target.value })}
                          className="w-full text-xs text-[#4A4A4A] bg-[#FAF7F2] rounded-lg p-2 border border-black/10 focus:outline-none focus:border-[#C9A84C]"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
