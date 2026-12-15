"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Camera,
  Check,
  Copy,
  Gift,
  Heart,
  ImagePlus,
  LoaderCircle,
  LogOut,
  Menu,
  MessageCircle,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";

import api, { getApiError } from "@/lib/api";

type Occasion = {
  id: string;
  title: string;
  slug: string;
  occasion_type: string;
  event_date: string | null;
  share_url: string;
  wish_count: number;
  photos: string[];
  allow_photo_download: boolean;
};

type OccasionPhoto = {
  id: string;
  image_url: string;
};

type Wish = {
  id: string;
  sender_name: string;
  message: string;
  occasion_title: string;
  created_at: string;
  photos: string[];
};

type DashboardData = {
  user: {
    username: string;
    email: string;
  };
  stats: {
    occasion_count: number;
    wish_count: number;
    photo_count: number;
  };
  occasions: Occasion[];
  recent_wishes: Wish[];
};

const occasionTypes = [
  "Birthday",
  "Wedding",
  "Graduation",
  "Anniversary",
  "Baby Shower",
  "Engagement",
  "Retirement",
  "Other",
];

function formatDate(value: string | null) {
  if (!value) return "Date not specified";

  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(value));
}

function Gallery({
  photos,
  title,
}: {
  photos: string[];
  title: string;
}) {
  if (!photos.length) {
    return (
      <div className="flex h-52 flex-col items-center justify-center gap-3 bg-[#F4F5F6] text-slate">
        <Camera size={28} strokeWidth={1.4} />
        <span className="text-xs">No photos added yet</span>
      </div>
    );
  }

  const visible = photos.slice(0, 7);

  return (
    <div className="grid h-52 grid-cols-4 grid-rows-2 gap-1.5 overflow-hidden bg-[#F4F5F6]">
      <div className="relative col-span-2 row-span-2 overflow-hidden">
        <img
          src={visible[0]}
          alt={`${title} gallery`}
          className="h-full w-full object-cover"
        />
      </div>

      {visible.slice(1, 4).map((photo, index) => (
        <div key={photo} className="relative overflow-hidden">
          <img
            src={photo}
            alt={`${title} photo ${index + 2}`}
            className="h-full w-full object-cover"
          />
        </div>
      ))}

      {visible.length > 4 && (
        <div className="relative overflow-hidden">
          <img
            src={visible[4]}
            alt={`${title} photo 5`}
            className="h-full w-full object-cover"
          />
          {visible.length > 5 && (
            <div className="absolute inset-0 flex items-center justify-center bg-charcoal/60 text-sm font-semibold text-white">
              +{visible.length - 5}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function DownloadPermissionToggle({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#E5E7E9] bg-[#FAFAFA] p-4">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-charcoal">
          Allow photo downloads
        </p>
        <p className="mt-1 text-xs leading-5 text-slate">
          Let visitors download the celebration photos displayed on your
          public page.
        </p>
        <p className="mt-2 text-[11px] font-medium text-graphite">
          {checked ? "Downloads enabled" : "Downloads disabled"}
        </p>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label="Allow visitors to download celebration photos"
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors duration-200 ${
          checked ? "bg-charcoal" : "bg-[#CDD1D5]"
        }`}
      >
        <span
          className={`block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
            checked ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();

  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [copied, setCopied] = useState("");
  const [deleting, setDeleting] = useState("");

  const [editingOccasion, setEditingOccasion] = useState<Occasion | null>(null);
  const [editLoading, setEditLoading] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);

  const [editTitle, setEditTitle] = useState("");
  const [editOccasionType, setEditOccasionType] = useState("Birthday");
  const [editDescription, setEditDescription] = useState("");
  const [editEventDate, setEditEventDate] = useState("");

  const [editAllowPhotoDownload, setEditAllowPhotoDownload] = useState(false);

  const [existingPhotos, setExistingPhotos] = useState<OccasionPhoto[]>([]);
  const [removedPhotoIds, setRemovedPhotoIds] = useState<string[]>([]);
  const [newEditPhotos, setNewEditPhotos] = useState<File[]>([]);
  const [editPhotoPreviews, setEditPhotoPreviews] = useState<string[]>([]);

  const [title, setTitle] = useState("");
  const [occasionType, setOccasionType] = useState("Birthday");
  const [description, setDescription] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [allowPhotoDownload, setAllowPhotoDownload] = useState(false);
  const [photos, setPhotos] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Create preview URLs when the selected files change, then revoke them
  // when the selection changes or the component unmounts.
  useEffect(() => {
    const previewUrls = photos.map((photo) => URL.createObjectURL(photo));

    setPhotoPreviews(previewUrls);

    return () => {
      previewUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [photos]);

  useEffect(() => {
    const previewUrls = newEditPhotos.map((photo) =>
      URL.createObjectURL(photo)
    );

    setEditPhotoPreviews(previewUrls);

    return () => {
      previewUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [newEditPhotos]);

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileMenuOpen]);

  const closeMobileMenu = () => setMobileMenuOpen(false);

  const loadDashboard = useCallback(async () => {
    const token = sessionStorage.getItem("momento_access_token");

    if (!token) {
      router.replace("/login");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await api.get("/dashboard/summary", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setData(response.data);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const resetForm = () => {
    setTitle("");
    setOccasionType("Birthday");
    setDescription("");
    setEventDate("");
    setAllowPhotoDownload(false);
    setPhotos([]);
  };

  const handlePhotos = (files: FileList | null) => {
    if (!files) return;

    const selected = Array.from(files);

    if (selected.length > 7) {
      setError("You can select a maximum of 7 photos.");
      return;
    }

    if (selected.some((file) => !file.type.startsWith("image/"))) {
      setError("Please select image files only.");
      return;
    }

    if (selected.some((file) => file.size > 8 * 1024 * 1024)) {
      setError("Each photo must be 8 MB or smaller.");
      return;
    }

    setError("");
    setPhotos(selected);
  };

  const openEditOccasion = async (occasion: Occasion) => {
    const token = sessionStorage.getItem("momento_access_token");

    if (!token) {
      router.replace("/login");
      return;
    }

    try {
      setEditingOccasion(occasion);
      setEditLoading(true);
      setError("");

      const response = await api.get("/occasions/mine", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const occasions = response.data.occasions;
      const fullOccasion = occasions.find(
        (item: any) => item.id === occasion.id
      );

      if (!fullOccasion) {
        throw new Error("Unable to find this celebration.");
      }

      setEditTitle(fullOccasion.title);
      setEditOccasionType(
        fullOccasion.occasion_type.charAt(0).toUpperCase() +
          fullOccasion.occasion_type.slice(1)
      );
      setEditDescription(fullOccasion.description || "");
      setEditEventDate(fullOccasion.event_date || "");

      setEditAllowPhotoDownload(
        fullOccasion.allow_photo_download ?? false
      );

      setExistingPhotos(fullOccasion.photos || []);
      setRemovedPhotoIds([]);
      setNewEditPhotos([]);
    } catch (err) {
      setEditingOccasion(null);
      setError(getApiError(err));
    } finally {
      setEditLoading(false);
    }
  };

  const handleEditPhotos = (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const selected = Array.from(files);

    // Count existing photos that will remain, plus newly selected photos.
    const remainingExisting =
      existingPhotos.length - removedPhotoIds.length;

    const currentTotal = remainingExisting + newEditPhotos.length;

    if (currentTotal + selected.length > 7) {
      setError(
        `You can only have 7 photos. You currently have ${currentTotal} photos.`
      );
      return;
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (selected.some((file) => !allowedTypes.includes(file.type))) {
      setError("Only JPEG, PNG and WebP images are allowed.");
      return;
    }

    if (selected.some((file) => file.size > 8 * 1024 * 1024)) {
      setError("Each photo must be 8 MB or smaller.");
      return;
    }

    setError("");
    setNewEditPhotos((current) => [...current, ...selected]);
  };

  const closeEditModal = () => {
    if (savingEdit) return;

    setEditingOccasion(null);
    setExistingPhotos([]);
    setRemovedPhotoIds([]);
    setNewEditPhotos([]);
    setError("");
  };

  const saveOccasionChanges = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!editingOccasion) return;

    const token = sessionStorage.getItem("momento_access_token");

    if (!token) {
      router.replace("/login");
      return;
    }

    try {
      setSavingEdit(true);
      setError("");

      const headers = {
        Authorization: `Bearer ${token}`,
      };

      // Update the existing celebration.
      await api.patch(
        `/occasions/${editingOccasion.id}`,
        {
          title: editTitle,
          occasion_type: editOccasionType,
          description: editDescription || null,
          event_date: editEventDate || null,
          allow_photo_download: editAllowPhotoDownload,
        },
        { headers }
      );

      // Remove existing celebration photos selected for deletion.
      for (const photoId of removedPhotoIds) {
        await api.delete(
          `/occasions/${editingOccasion.id}/photos/${photoId}`,
          { headers }
        );
      }

      // Upload newly selected celebration photos.
      if (newEditPhotos.length > 0) {
        const formData = new FormData();

        newEditPhotos.forEach((photo) => {
          formData.append("files", photo);
        });

        await api.post(
          `/occasions/${editingOccasion.id}/photos`,
          formData,
          { headers }
        );
      }

      setEditingOccasion(null);
      setExistingPhotos([]);
      setRemovedPhotoIds([]);
      setNewEditPhotos([]);

      await loadDashboard();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSavingEdit(false);
    }
  };

  const createOccasion = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    const token = sessionStorage.getItem("momento_access_token");
    if (!token) return router.replace("/login");

    try {
      setCreating(true);
      setError("");

      const headers = {
        Authorization: `Bearer ${token}`,
      };

      const response = await api.post(
        "/occasions",
        {
          title,
          occasion_type: occasionType,
          description: description || null,
          event_date: eventDate || null,
          allow_photo_download: allowPhotoDownload,
        },
        { headers }
      );

      const occasionId = response.data.id;

      if (photos.length) {
        const formData = new FormData();
        photos.forEach((photo) => formData.append("files", photo));

        await api.post(
            `/occasions/${occasionId}/photos`,
            formData,
            {
                headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "multipart/form-data",
                },
            }
        );
      }

      setShowCreate(false);
      resetForm();
      await loadDashboard();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setCreating(false);
    }
  };

  const copyLink = async (path: string, id: string) => {
    const url = `${window.location.origin}${path}`;

    try {
      await navigator.clipboard.writeText(url);
      setCopied(id);
      window.setTimeout(() => setCopied(""), 2000);
    } catch {
      setError("Unable to copy the link. Please copy it from the address bar.");
    }
  };

  const deleteOccasion = async (id: string) => {
    if (!window.confirm("Delete this celebration and all its wishes?")) return;

    const token = sessionStorage.getItem("momento_access_token");
    if (!token) return router.replace("/login");

    try {
      setDeleting(id);
      await api.delete(`/occasions/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      await loadDashboard();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setDeleting("");
    }
  };

  const logout = () => {
    sessionStorage.removeItem("momento_access_token");
    sessionStorage.removeItem("momento_username");
    router.replace("/login");
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-white">
        <div className="flex items-center gap-3 text-sm text-slate">
          <LoaderCircle className="animate-spin" size={20} />
          Preparing your moments...
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#FAFAFA] text-charcoal">
      <header className="sticky top-0 z-30 border-b border-[#E8EAEC] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12">
          <Link
            href="/"
            className="font-display text-3xl font-semibold tracking-tight"
          >
            momento<span className="text-[#AEB4BC]">.</span>
          </Link>

          <div className="flex items-center gap-3 sm:gap-6">
            <span className="hidden text-sm text-slate sm:block">
              @{data?.user.username}
            </span>

            {/* Desktop sign out */}
            <button
              type="button"
              onClick={logout}
              className="hidden items-center gap-2 rounded-xl border border-[#E4E7EA] px-3 py-2.5 text-xs font-semibold transition hover:bg-platinum sm:flex sm:px-4 sm:text-sm"
            >
              <LogOut size={16} />
              Sign out
            </button>

            {/* Mobile menu button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open dashboard navigation"
              aria-expanded={mobileMenuOpen}
              aria-controls="dashboard-mobile-navigation"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E4E7EA] text-charcoal transition hover:bg-platinum sm:hidden"
            >
              <Menu size={21} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile dashboard navigation */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[50] sm:hidden">
          {/* Backdrop */}
          <button
            type="button"
            aria-label="Close dashboard navigation"
            onClick={closeMobileMenu}
            className="absolute inset-0 h-full w-full bg-charcoal/45 backdrop-blur-[2px]"
          />

          {/* Navigation drawer */}
          <aside
            id="dashboard-mobile-navigation"
            role="dialog"
            aria-modal="true"
            aria-label="Dashboard navigation"
            className="absolute right-0 top-0 flex h-full w-[min(88%,360px)] flex-col bg-white shadow-2xl motion-safe:animate-[dashboard-drawer-in_250ms_ease-out]"
          >
            {/* Drawer header */}
            <div className="flex h-[72px] items-center justify-between border-b border-[#E8EAEC] px-6">
              <Link
                href="/dashboard"
                onClick={closeMobileMenu}
                className="font-display text-3xl font-semibold tracking-tight text-charcoal"
              >
                momento<span className="text-[#AEB4BC]">.</span>
              </Link>

              <button
                type="button"
                onClick={closeMobileMenu}
                aria-label="Close menu"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E8EAEC] text-charcoal transition hover:bg-platinum"
              >
                <X size={20} />
              </button>
            </div>

            {/* User information */}
            <div className="border-b border-[#E8EAEC] px-6 py-6">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-platinum text-graphite">
                  <Sparkles size={19} />
                </div>

                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate">
                    Your personal space
                  </p>
                  <p className="mt-1 truncate text-sm font-semibold text-charcoal">
                    @{data?.user.username}
                  </p>
                </div>
              </div>
            </div>

            {/* Navigation links */}
            <nav className="flex flex-1 flex-col px-6 py-7">
              <p className="mb-4 text-[10px] font-bold uppercase tracking-[0.2em] text-[#AEB4BC]">
                Workspace
              </p>

              <div className="space-y-2">
                <a
                  href="#dashboard-overview"
                  onClick={closeMobileMenu}
                  className="flex items-center gap-4 rounded-xl px-4 py-4 text-sm font-medium text-graphite transition hover:bg-platinum"
                >
                  <Sparkles size={19} strokeWidth={1.7} />
                  Dashboard
                </a>

                <a
                  href="#my-celebrations"
                  onClick={closeMobileMenu}
                  className="flex items-center gap-4 rounded-xl px-4 py-4 text-sm font-medium text-graphite transition hover:bg-platinum"
                >
                  <Gift size={19} strokeWidth={1.7} />
                  My Celebrations
                </a>

                <a
                  href="#recent-wishes"
                  onClick={closeMobileMenu}
                  className="flex items-center gap-4 rounded-xl px-4 py-4 text-sm font-medium text-graphite transition hover:bg-platinum"
                >
                  <Heart size={19} strokeWidth={1.7} />
                  Recent Wishes
                </a>
              </div>

              {/* Create occasion */}
              <div className="mt-8 border-t border-[#E8EAEC] pt-7">
                <p className="mb-4 text-[10px] font-bold uppercase tracking-[0.2em] text-[#AEB4BC]">
                  Create something special
                </p>

                <button
                  type="button"
                  onClick={() => {
                    closeMobileMenu();
                    setError("");
                    setShowCreate(true);
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-charcoal px-4 py-4 text-sm font-semibold text-white transition hover:bg-graphite"
                >
                  <Plus size={18} />
                  Create an Occasion
                </button>
              </div>

              {/* Sign out */}
              <div className="mt-auto border-t border-[#E8EAEC] pt-6">
                <button
                  type="button"
                  onClick={() => {
                    closeMobileMenu();
                    logout();
                  }}
                  className="flex w-full items-center gap-4 rounded-xl px-4 py-4 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                >
                  <LogOut size={19} />
                  Sign Out
                </button>

                <p className="mt-5 text-center text-[11px] text-[#AEB4BC]">
                  Every moment deserves to be remembered.
                </p>
              </div>
            </nav>
          </aside>
        </div>
      )}

      <div className="mx-auto max-w-[1440px] px-5 py-9 sm:px-8 sm:py-12 lg:px-12">
            <section
        id="dashboard-overview"
        className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end scroll-mt-24"
      >
          <div>
            <p className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-slate">
              <Sparkles size={14} />
              Your personal celebration space
            </p>
            <h1 className="font-display text-4xl leading-tight tracking-tight sm:text-5xl">
              Welcome back, {data?.user.username}.
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-7 text-slate sm:text-base">
              Every beautiful moment deserves to be celebrated.
              Here's a little home for the memories you're creating.
            </p>
          </div>

          <button
            onClick={() => {
              setError("");
              setShowCreate(true);
            }}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-charcoal px-6 text-sm font-semibold text-white shadow-lg shadow-charcoal/10 transition hover:bg-graphite"
          >
            <Plus size={18} />
            Create an occasion
          </button>
        </section>

        {error && (
          <div className="mb-6 flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <p>{error}</p>
            <button onClick={() => setError("")} aria-label="Dismiss error">
              <X size={17} />
            </button>
          </div>
        )}

        <section className="mb-10 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            {
              label: "Your occasions",
              value: data?.stats.occasion_count ?? 0,
              icon: Gift,
              detail: "Special moments created",
            },
            {
              label: "Wishes received",
              value: data?.stats.wish_count ?? 0,
              icon: Heart,
              detail: "Messages from loved ones",
            },
            {
              label: "Photos collected",
              value: data?.stats.photo_count ?? 0,
              icon: Camera,
              detail: "Memories worth keeping",
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-[#E8EAEC] bg-white p-5 sm:p-6"
            >
              <div className="mb-5 flex items-center justify-between">
                <span className="text-sm font-medium text-slate">{stat.label}</span>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-platinum text-graphite">
                  <stat.icon size={19} strokeWidth={1.6} />
                </span>
              </div>
              <p className="font-display text-4xl">{stat.value}</p>
              <p className="mt-2 text-xs text-slate">{stat.detail}</p>
            </div>
          ))}
        </section>

        <section id="my-celebrations" className="mb-12 scroll-mt-24">
          <div className="mb-6 flex items-end justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate">
                Your celebrations
              </p>
              <h2 className="mt-2 font-display text-3xl">Moments you've created</h2>
            </div>
            <span className="text-xs text-slate">
              {data?.occasions.length ?? 0} total
            </span>
          </div>

          {!data?.occasions.length ? (
            <div className="rounded-2xl border border-dashed border-[#CDD1D5] bg-white px-6 py-16 text-center">
              <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-platinum text-graphite">
                <Gift size={25} />
              </div>
              <h3 className="font-display text-2xl">Your first moment starts here.</h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate">
                Create a celebration page, add your favourite pictures
                and invite the people who matter to leave you a wish.
              </p>
              <button
                onClick={() => setShowCreate(true)}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-charcoal px-5 py-3 text-sm font-semibold text-white hover:bg-graphite"
              >
                <Plus size={17} />
                Create your first occasion
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {data.occasions.map((occasion) => (
                <article
                  key={occasion.id}
                  className="overflow-hidden rounded-2xl border border-[#E8EAEC] bg-white"
                >
                  <Gallery photos={occasion.photos} title={occasion.title} />

                  <div className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate">
                          {occasion.occasion_type}
                        </p>
                        <h3 className="whitespace-pre-wrap break-words mt-1 truncate font-display text-2xl">
                          {occasion.title}
                        </h3>
                        <p className="mt-1 text-xs text-slate">
                          {formatDate(occasion.event_date)}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          onClick={() => openEditOccasion(occasion)}
                          className="rounded-lg p-2 text-slate transition hover:bg-platinum hover:text-charcoal"
                          aria-label="Edit occasion"
                          title="Edit celebration"
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          onClick={() => deleteOccasion(occasion.id)}
                          disabled={deleting === occasion.id}
                          className="rounded-lg p-2 text-slate transition hover:bg-red-50 hover:text-red-600"
                          aria-label="Delete occasion"
                          title="Delete celebration"
                        >
                          {deleting === occasion.id ? (
                            <LoaderCircle size={17} className="animate-spin" />
                          ) : (
                            <Trash2 size={17} />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-[#EEF0F1] pt-4">
                      <span className="flex items-center gap-2 text-xs text-slate">
                        <MessageCircle size={15} />
                        {occasion.wish_count} wishes
                      </span>
                      <Link
                        href={occasion.share_url}
                        target="_blank"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-graphite hover:underline"
                      >
                        View page <ArrowUpRight size={14} />
                      </Link>
                    </div>

                    <button
                      onClick={() => copyLink(occasion.share_url, occasion.id)}
                      className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#DDE0E3] text-xs font-semibold transition hover:bg-platinum"
                    >
                      {copied === occasion.id ? (
                        <>
                          <Check size={15} /> Link copied
                        </>
                      ) : (
                        <>
                          <Copy size={15} /> Copy celebration link
                        </>
                      )}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section id="recent-wishes" className="scroll-mt-24">
          <div className="mb-6">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate">
              From your people
            </p>
            <h2 className="mt-2 font-display text-3xl">Recent wishes</h2>
          </div>

          {!data?.recent_wishes.length ? (
            <div className="rounded-2xl border border-[#E8EAEC] bg-white px-6 py-10 text-center">
              <Heart className="mx-auto mb-3 text-sterling" size={25} />
              <p className="font-display text-xl">Your wishes will find a home here.</p>
              <p className="mt-2 text-sm text-slate">
                Once someone sends a wish, it will appear here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {data.recent_wishes.map((wish) => (
                <article
                  key={wish.id}
                  className="rounded-2xl border border-[#E8EAEC] bg-white p-5 sm:p-6"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{wish.sender_name}</p>
                      <p className="mt-1 text-[11px] text-slate">
                        For {wish.occasion_title}
                      </p>
                    </div>
                    <Heart size={18} className="shrink-0 text-sterling" />
                  </div>
                  <p className="whitespace-pre-wrap break-words mt-4 text-sm leading-7 text-graphite">
                    {wish.message}
                  </p>
                  {wish.photos.length > 0 && (
                    <div className="mt-4 flex gap-2 overflow-x-auto">
                      {wish.photos.slice(0, 7).map((photo) => (
                        <img
                          key={photo}
                          src={photo}
                          alt="Shared memory"
                          className="h-20 w-20 shrink-0 rounded-xl object-cover"
                        />
                      ))}
                    </div>
                  )}
                  <p className="mt-4 text-[11px] text-slate">
                    {formatDate(wish.created_at)}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>


      {editingOccasion && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-charcoal/50 p-0 backdrop-blur-sm sm:items-center sm:p-5">
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl sm:p-8">
            <div className="mb-7 flex items-start justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate">
                  Refine your memory
                </p>
                <h2 className="mt-2 font-display text-3xl">
                  Edit celebration
                </h2>
                <p className="mt-2 text-sm text-slate">
                  Update your celebration details and manage its photos.
                </p>
              </div>

              <button
                type="button"
                onClick={closeEditModal}
                disabled={savingEdit}
                className="rounded-full p-2 hover:bg-platinum disabled:opacity-50"
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            {editLoading ? (
              <div className="flex items-center justify-center gap-3 py-16 text-sm text-slate">
                <LoaderCircle size={20} className="animate-spin" />
                Loading celebration details...
              </div>
            ) : (
              <form onSubmit={saveOccasionChanges} className="space-y-5">
                {error && (
                  <div className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    <p>{error}</p>
                    <button
                      type="button"
                      onClick={() => setError("")}
                      aria-label="Dismiss error"
                    >
                      <X size={16} />
                    </button>
                  </div>
                )}

                <div>
                  <label className="mb-2 block text-xs font-semibold">
                    Occasion title
                  </label>
                  <input
                    required
                    minLength={2}
                    maxLength={120}
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="h-12 w-full rounded-xl border border-[#DDE0E3] px-4 text-sm outline-none transition focus:border-graphite"
                    placeholder="e.g. My Birthday Celebration"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-xs font-semibold">
                      Occasion type
                    </label>
                    <select
                      value={editOccasionType}
                      onChange={(e) => setEditOccasionType(e.target.value)}
                      className="h-12 w-full rounded-xl border border-[#DDE0E3] bg-white px-3 text-sm outline-none focus:border-graphite"
                    >
                      {occasionTypes.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-semibold">
                      Date (optional)
                    </label>
                    <input
                      type="date"
                      value={editEventDate}
                      onChange={(e) => setEditEventDate(e.target.value)}
                      className="h-12 w-full rounded-xl border border-[#DDE0E3] px-3 text-sm outline-none focus:border-graphite"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-semibold">
                    A short description (optional)
                  </label>
                  <textarea
                    rows={3}
                    maxLength={2000}
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    placeholder="Share a little about this special moment..."
                    className="w-full resize-none rounded-xl border border-[#DDE0E3] p-4 text-sm outline-none focus:border-graphite"
                  />
                </div>

                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <label className="text-xs font-semibold">
                      Celebration photos
                    </label>
                    <span className="text-[11px] text-slate">
                      {existingPhotos.length -
                        removedPhotoIds.length +
                        newEditPhotos.length}/7 photos
                    </span>
                  </div>

                  {(existingPhotos.length > 0 || newEditPhotos.length > 0) && (
                    <div className="mb-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
                      {existingPhotos.map((photo) => {
                        const removed = removedPhotoIds.includes(photo.id);

                        if (removed) return null;

                        return (
                          <div key={photo.id} className="relative">
                            <img
                              src={photo.image_url}
                              alt="Celebration photo"
                              className="aspect-square w-full rounded-xl object-cover"
                            />

                            <button
                              type="button"
                              onClick={() =>
                                setRemovedPhotoIds((current) => [
                                  ...current,
                                  photo.id,
                                ])
                              }
                              className="absolute right-1 top-1 rounded-full bg-charcoal/80 p-1.5 text-white transition hover:bg-red-600"
                              aria-label="Remove existing photo"
                            >
                              <X size={13} />
                            </button>
                          </div>
                        );
                      })}

                      {editPhotoPreviews.map((preview, index) => (
                        <div
                          key={`${newEditPhotos[index]?.name}-${index}`}
                          className="relative"
                        >
                          <img
                            src={preview}
                            alt="New celebration photo"
                            className="aspect-square w-full rounded-xl object-cover"
                          />

                          <button
                            type="button"
                            onClick={() =>
                              setNewEditPhotos((current) =>
                                current.filter((_, i) => i !== index)
                              )
                            }
                            className="absolute right-1 top-1 rounded-full bg-charcoal/80 p-1.5 text-white transition hover:bg-red-600"
                            aria-label="Remove selected photo"
                          >
                            <X size={13} />
                          </button>

                          <span className="absolute bottom-1 left-1 rounded bg-white/90 px-1.5 py-0.5 text-[9px] font-semibold text-graphite">
                            NEW
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {existingPhotos.length -
                    removedPhotoIds.length +
                    newEditPhotos.length < 7 && (
                    <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[#C9CDD1] bg-[#FAFAFA] px-4 py-7 text-center transition hover:bg-platinum">
                      <ImagePlus size={24} className="mb-2 text-slate" />
                      <span className="text-sm font-semibold">
                        Add more photos
                      </span>
                      <span className="mt-1 text-xs text-slate">
                        JPEG, PNG or WebP · Maximum 7 total · 8 MB each
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        className="hidden"
                        onChange={(e) => {
                          handleEditPhotos(e.target.files);
                          e.target.value = "";
                        }}
                      />
                    </label>
                  )}
                </div>

                <DownloadPermissionToggle
                  checked={editAllowPhotoDownload}
                  onChange={setEditAllowPhotoDownload}
                />

                <div className="flex flex-col gap-3 border-t border-[#EEF0F1] pt-5 sm:flex-row">
                  <button
                    type="button"
                    onClick={closeEditModal}
                    disabled={savingEdit}
                    className="h-12 flex-1 rounded-xl border border-[#DDE0E3] text-sm font-semibold transition hover:bg-platinum disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={savingEdit || !editTitle.trim()}
                    className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-charcoal text-sm font-semibold text-white transition hover:bg-graphite disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {savingEdit ? (
                      <>
                        <LoaderCircle size={17} className="animate-spin" />
                        Saving changes...
                      </>
                    ) : (
                      <>
                        Save changes
                        <Check size={17} />
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}


      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal/50 p-0 backdrop-blur-sm sm:items-center sm:p-5">
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl sm:p-8">
            <div className="mb-7 flex items-start justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate">
                  A new memory
                </p>
                <h2 className="mt-2 font-display text-3xl">Create an occasion</h2>
                <p className="mt-2 text-sm text-slate">
                  Give your people a beautiful place to celebrate you.
                </p>
              </div>
              <button
                onClick={() => {
                  setShowCreate(false);
                  resetForm();
                }}
                className="rounded-full p-2 hover:bg-platinum"
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={createOccasion} className="space-y-5">
              <div>
                <label className="mb-2 block text-xs font-semibold">Occasion title</label>
                <input
                  required
                  minLength={2}
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. My 25th Birthday"
                  className="h-12 w-full rounded-xl border border-[#DDE0E3] px-4 text-sm outline-none transition focus:border-graphite"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-xs font-semibold">Occasion type</label>
                  <select
                    value={occasionType}
                    onChange={(e) => setOccasionType(e.target.value)}
                    className="h-12 w-full rounded-xl border border-[#DDE0E3] bg-white px-3 text-sm outline-none focus:border-graphite"
                  >
                    {occasionTypes.map((type) => (
                      <option key={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-2 block text-xs font-semibold">Date (optional)</label>
                  <input
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="h-12 w-full rounded-xl border border-[#DDE0E3] px-3 text-sm outline-none focus:border-graphite"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold">
                  A short description (optional)
                </label>
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Share a little about this special moment..."
                  className="w-full resize-none rounded-xl border border-[#DDE0E3] p-4 text-sm outline-none focus:border-graphite"
                />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-xs font-semibold">Your photos</label>
                  <span className="text-[11px] text-slate">{photos.length}/7 selected · Optional</span>
                </div>
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[#C9CDD1] bg-[#FAFAFA] px-4 py-7 text-center transition hover:bg-platinum">
                  <ImagePlus size={24} className="mb-2 text-slate" />
                  <span className="text-sm font-semibold">Choose photos</span>
                  <span className="mt-1 text-xs text-slate">JPEG, PNG or WebP · Up to 7 · 8 MB each</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    className="hidden"
                    onChange={(e) => handlePhotos(e.target.files)}
                  />
                </label>

                {photos.length > 0 && (
                  <div className="mt-3 grid grid-cols-4 gap-2">
                    {photoPreviews.map((preview, index) => (
                      <div key={`${photos[index]?.name}-${index}`} className="relative">
                        <img
                          src={preview}
                          alt={photos[index]?.name || `Selected photo ${index + 1}`}
                          className="aspect-square w-full rounded-lg object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => setPhotos((current) => current.filter((_, i) => i !== index))}
                          className="absolute right-1 top-1 rounded-full bg-charcoal/80 p-1 text-white"
                          aria-label="Remove photo"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <DownloadPermissionToggle
                checked={allowPhotoDownload}
                onChange={setAllowPhotoDownload}
              />

              <button
                type="submit"
                disabled={creating}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-charcoal text-sm font-semibold text-white transition hover:bg-graphite disabled:opacity-60"
              >
                {creating ? (
                  <>
                    <LoaderCircle size={17} className="animate-spin" />
                    Creating your occasion...
                  </>
                ) : (
                  <>
                    Create occasion <ArrowUpRight size={17} />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
