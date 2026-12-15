"use client";

import { useCallback, useEffect, useState, Suspense } from "react";
import { useParams } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Heart,
  ImagePlus,
  LoaderCircle,
  Send,
  Sparkles,
  X,
  Download,
} from "lucide-react";
import Link from "next/link";

import api, { getApiError } from "@/lib/api";

// type PublicWish = {
//   id: string;
//   sender_name: string;
//   message: string;
//   created_at: string;
//   photos: string[];
// };

type PublicOccasion = {
  title: string;
  occasion_type: string;
  description: string | null;
  event_date: string | null;
  celebrant: {
    username: string;
    display_name: string;
  };
  photos: {
    id: string;
    image_url: string;
  }[];
  allow_photo_download: boolean;
};

function formatDate(value: string | null) {
  if (!value) return "";

  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(value));
}


type CelebrationPhoto = {
  id: string;
  image_url: string;
};

function CelebrationGallery({
  photos,
  allowPhotoDownload,
  username,
  slug,
}: {
  photos: CelebrationPhoto[];
  allowPhotoDownload: boolean;
  username: string;
  slug: string;
}) {
  const [downloadingPhotoId, setDownloadingPhotoId] = useState<string | null>(
    null
  );
  const [downloadError, setDownloadError] = useState("");

  const handleDownload = async (photo: CelebrationPhoto) => {
    try {
      setDownloadingPhotoId(photo.id);
      setDownloadError("");

      const response = await api.get(
        `/public/${encodeURIComponent(username)}/${encodeURIComponent(slug)}/photos/${photo.id}/download`,
        { responseType: "blob" }
      );

      const rawContentType = response.headers["content-type"];

      const contentType =
        typeof rawContentType === "string"
          ? rawContentType
          : "application/octet-stream";

      const extension = contentType.includes("png")
        ? "png"
        : contentType.includes("webp")
          ? "webp"
          : contentType.includes("jpeg")
            ? "jpg"
            : "jpg";

      const blob = new Blob([response.data], { type: contentType });
      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = `momento-celebration-${photo.id}.${extension}`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Photo download failed:", error);
      setDownloadError("Unable to download this photo. Please try again.");
    } finally {
      setDownloadingPhotoId(null);
    }
  };

  console.log("Gallery debug:", {
    photoCount: photos.length,
    allowPhotoDownload,
    username,
    slug,
  });

  if (!photos.length) return null;

  const renderPhoto = (
    photo: CelebrationPhoto,
    alt: string,
    className: string
  ) => (
    <div
      key={photo.id}
      className={`group relative overflow-hidden ${className}`}
    >
      <img
        src={photo.image_url}
        alt={alt}
        draggable={false}
        className="h-full w-full object-cover"
      />

      {allowPhotoDownload && (
        <button
          type="button"
          onClick={() => handleDownload(photo)}
          disabled={downloadingPhotoId === photo.id}
          aria-label="Download celebration photo"
          title="Download photo"
          className="absolute bottom-3 right-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/80 text-gray-800 shadow-md opacity-100 transition-all duration-200 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {downloadingPhotoId === photo.id ? (
            <LoaderCircle size={18} className="animate-spin" />
          ) : (
            <Download size={18} />
          )}
        </button>
      )}
    </div>
  );

  if (photos.length === 1) {
    return (
      <div className="mx-auto max-w-4xl overflow-hidden rounded-3xl">
        {renderPhoto(
          photos[0],
          "Celebration",
          "h-[min(600px,75vh)]"
        )}
        {downloadError && (
          <p className="mt-3 text-center text-xs text-red-600">
            {downloadError}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="grid grid-cols-2 gap-2 overflow-hidden rounded-3xl sm:gap-3">
        {renderPhoto(
          photos[0],
          "Celebration",
          "row-span-2 min-h-[230px] sm:min-h-[420px]"
        )}

        {photos.slice(1, 3).map((photo, index) =>
          renderPhoto(
            photo,
            `Celebration photo ${index + 2}`,
            "min-h-[110px] sm:min-h-[205px]"
          )
        )}

        {photos.slice(3, 7).map((photo, index) =>
          renderPhoto(
            photo,
            `Celebration photo ${index + 4}`,
            "aspect-[4/3]"
          )
        )}
      </div>

      {downloadError && (
        <p className="mt-3 text-center text-xs text-red-600">
          {downloadError}
        </p>
      )}
    </div>
  );
}


// function WishGallery({ photos }: { photos: string[] }) {
//   if (!photos.length) return null;

//   return (
//     <div
//       className={`mt-4 grid gap-2 ${
//         photos.length === 1
//           ? "grid-cols-1"
//           : photos.length === 2
//             ? "grid-cols-2"
//             : "grid-cols-2 sm:grid-cols-3"
//       }`}
//     >
//       {photos.map((photo, index) => (
//         <img
//           key={photo}
//           src={photo}
//           alt={`Shared memory ${index + 1}`}
//           className={`w-full rounded-xl object-cover ${
//             photos.length === 1
//               ? "max-h-80"
//               : "aspect-square"
//           }`}
//         />
//       ))}
//     </div>
//   );
// }

function PublicWishesContent() {
  const params = useParams<{ username: string; slug: string }>();
  const username = params.username;
  const slug = params.slug;

  const [occasion, setOccasion] = useState<PublicOccasion | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [senderName, setSenderName] = useState("");
  const [message, setMessage] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const urls = photos.map((photo) => URL.createObjectURL(photo));
    setPreviews(urls);

    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [photos]);

  const loadOccasion = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError("");

      const response = await api.get(
        `/public/${encodeURIComponent(username)}/${encodeURIComponent(slug)}`
      );

      // setOccasion(response.data);
      console.log("Public occasion response:", response.data);
      console.log("Download permission:", response.data.allow_photo_download);

      setOccasion(response.data);
    } catch (error) {
      setLoadError(getApiError(error));
    } finally {
      setLoading(false);
    }

    
  }, [username, slug]);

  useEffect(() => {
    loadOccasion();
  }, [loadOccasion]);

  const selectPhotos = (files: FileList | null) => {
    if (!files) return;

    const selected = Array.from(files);

    if (selected.length > 7) {
      setSubmitError("You can share a maximum of 7 photos.");
      return;
    }

    if (selected.some((file) => !file.type.startsWith("image/"))) {
      setSubmitError("Please select image files only.");
      return;
    }

    if (selected.some((file) => file.size > 8 * 1024 * 1024)) {
      setSubmitError("Each photo must be 8 MB or smaller.");
      return;
    }

    setSubmitError("");
    setPhotos(selected);
  };

  const submitWish = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError("");

    if (!senderName.trim() || !message.trim()) {
      setSubmitError("Please enter your name and your wish.");
      return;
    }

    try {
      setSubmitting(true);

      const formData = new FormData();
      formData.append("sender_name", senderName.trim());
      formData.append("message", message.trim());

      photos.forEach((photo) => {
        formData.append("files", photo);
      });

      await api.post(
        `/public/${encodeURIComponent(username)}/${encodeURIComponent(slug)}/wishes`,
        formData
      );

      setSubmitted(true);
      setSenderName("");
      setMessage("");
      setPhotos([]);

    } catch (error) {
      setSubmitError(getApiError(error));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-white">
        <div className="flex items-center gap-3 text-sm text-slate">
          <LoaderCircle size={20} className="animate-spin" />
          Opening this special moment...
        </div>
      </main>
    );
  }

  if (loadError || !occasion) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FAFAFA] px-5">
        <div className="max-w-md text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-platinum">
            <Heart size={27} className="text-slate" />
          </div>
          <h1 className="font-display text-3xl">This moment isn't available.</h1>
          <p className="mt-3 text-sm leading-7 text-slate">
            {loadError || "We couldn't find this celebration. The link may be incorrect or the page may have been removed."}
          </p>
          <a
            href="/"
            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-charcoal px-5 py-3 text-sm font-semibold text-white"
          >
            Visit Momento <ArrowRight size={16} />
          </a>
        </div>
      </main>
    );
  }


  // if (submitted) {
  //   return (
  //     <main className="flex min-h-screen flex-col bg-white text-charcoal">
  //       <header className="border-b border-[#E8EAEC]">
  //         <div className="mx-auto flex h-[68px] max-w-6xl items-center px-5 sm:px-8">
  //           <a
  //             href="/"
  //             className="font-display text-3xl font-semibold tracking-tight"
  //           >
  //             momento<span className="text-sterling">.</span>
  //           </a>
  //         </div>
  //       </header>

  //       <section className="flex flex-1 items-center justify-center px-5 py-20">
  //         <div className="w-full max-w-lg text-center">
  //           <div className="mx-auto mb-8 flex h-20 w-20 items-center justify-center rounded-full border border-[#DCE5DE] bg-[#F5F9F5]">
  //             <CheckCircle2
  //               size={38}
  //               strokeWidth={1.5}
  //               className="text-[#557A61]"
  //             />
  //           </div>

  //           <p className="mb-4 text-[10px] font-bold uppercase tracking-[0.25em] text-slate">
  //             A moment made more special
  //           </p>

  //           <h1 className="font-display text-4xl leading-tight tracking-tight sm:text-5xl">
  //             Your wish has been sent.
  //           </h1>

  //           <p className="mx-auto mt-5 max-w-md text-sm leading-8 text-slate sm:text-base">
  //             Thank you for taking the time to make this celebration
  //             more meaningful. Your thoughtful words have been
  //             delivered to {occasion.celebrant.display_name}.
  //           </p>

  //           <Link
  //             href={`/${occasion.celebrant.username}/${slug}`}
  //             className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-graphite underline underline-offset-4 transition hover:text-charcoal"
  //           >
  //             <ArrowRight className="h-4 w-4 rotate-180" />
  //             Submit another wish
  //           </Link>

  //           <div className="mx-auto mt-9 flex items-center justify-center gap-2 text-xs text-slate">
  //             <span className="h-px w-8 bg-silver" />
  //             Every moment deserves to be remembered
  //             <span className="h-px w-8 bg-silver" />
  //           </div>
  //         </div>
  //       </section>

  //       <footer className="border-t border-[#E8EAEC] px-5 py-8 text-center">
  //         <a href="/" className="font-display text-2xl font-semibold">
  //           momento<span className="text-sterling">.</span>
  //         </a>

  //         <p className="mt-2 text-[11px] text-slate">
  //           Every moment deserves to be remembered.
  //         </p>
  //       </footer>
  //     </main>
  //   );
  // }


  return (
    <main className="min-h-screen overflow-hidden bg-white text-charcoal">
      <header className="border-b border-[#E8EAEC]">
        <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between px-5 sm:px-8">
          <a href="/" className="font-display text-3xl font-semibold tracking-tight">
            momento<span className="text-sterling">.</span>
          </a>
          
          <span className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-slate sm:text-xs">
            <Sparkles size={14} />
            A moment worth celebrating
          </span>

        </div>
      </header>

      <section className="relative px-5 pb-14 pt-16 text-center sm:px-8 sm:pb-20 sm:pt-24">
        <div className="mx-auto max-w-3xl">
          <p className="mb-5 text-[10px] font-bold uppercase tracking-[0.25em] text-slate sm:text-xs">
            {occasion.occasion_type} celebration
          </p>

          <h1 className="whitespace-pre-wrap break-words font-display text-5xl leading-[1.1] tracking-tight sm:text-6xl lg:text-7xl">
            {occasion.title}
          </h1>

          <p className="mt-5 text-sm text-slate sm:text-base">
            A special moment for{" "}
            <span className="font-semibold text-graphite">
              {occasion.celebrant.display_name}
            </span>
          </p>

          {occasion.event_date && (
            <p className="mt-2 text-xs text-slate">
              {formatDate(occasion.event_date)}
            </p>
          )}

          {occasion.description && (
            <p className="whitespace-pre-wrap break-words mx-auto mt-7 max-w-2xl text-sm leading-8 text-slate sm:text-base">
              {occasion.description}
            </p>
          )}

           <a
              href="#send-wish"
              className="inline-flex items-center gap-2 rounded-full bg-charcoal px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-graphite sm:px-5 sm:text-sm"
            >
              Send a wish
              <ArrowRight size={15} />
            </a>

          <div className="mx-auto mt-9 flex items-center justify-center gap-2 text-xs text-slate">
            <span className="h-px w-8 bg-silver" />
            Made for memories
            <span className="h-px w-8 bg-silver" />
          </div>
        </div>
      </section>

      {occasion.photos.length > 0 && (
        <section className="px-5 pb-16 sm:px-8">
          <CelebrationGallery
            photos={occasion.photos}
            allowPhotoDownload={occasion.allow_photo_download}
            username={username}
            slug={slug}
          />
        </section>
      )}

      <section
        id="send-wish"
        className="border-y border-[#E8EAEC] bg-[#FAFAFA] px-5 py-16 sm:px-8 sm:py-20"
      >
        <div className="mx-auto max-w-2xl">
          <div className="mb-9 text-center">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#E1E4E7] bg-white">
              <Heart size={24} strokeWidth={1.5} />
            </div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate">
              Be part of this moment
            </p>
            <h2 className="mt-3 font-display text-4xl sm:text-5xl">
              Send a little love.
            </h2>
            <p className="mt-3 text-sm leading-7 text-slate">
              Your words, your memories, your love. Leave a wish
              {` for ${occasion.celebrant.display_name}`} to treasure.
            </p>
          </div>

          {/* {submitted && (
            <div className="mb-6 rounded-2xl border border-[#DCE5DE] bg-[#F5F9F5] p-5 text-center">
              <CheckCircle2 className="mx-auto mb-3 text-[#557A61]" size={27} />
              <p className="font-semibold text-[#355B40]">
                Your wish has been sent.
              </p>
              <p className="mt-1 text-xs text-[#557A61]">
                Thank you for making this moment more special.
              </p>
              <button
                onClick={() => setSubmitted(false)}
                className="mt-4 text-xs font-semibold text-graphite underline underline-offset-4"
              >
                Send another wish
              </button>
            </div>
          )} */}

          {!submitted && (
            <form
              onSubmit={submitWish}
              className="rounded-3xl border border-[#E5E8EA] bg-white p-5 shadow-[0_15px_50px_rgba(32,35,39,0.04)] sm:p-8"
            >
              <div className="space-y-5">
                <div>
                  <label className="mb-2 block text-xs font-semibold">
                    Your name
                  </label>
                  <input
                    required
                    minLength={2}
                    maxLength={100}
                    value={senderName}
                    onChange={(event) => setSenderName(event.target.value)}
                    placeholder="Enter your name"
                    className="h-12 w-full rounded-xl border border-[#DDE0E3] px-4 text-sm outline-none transition placeholder:text-[#AEB4BC] focus:border-graphite"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs font-semibold">
                    Your wish
                  </label>
                  <textarea
                    required
                    minLength={2}
                    maxLength={3000}
                    rows={6}
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    placeholder="Write something beautiful..."
                    className="w-full resize-y rounded-xl border border-[#DDE0E3] p-4 text-sm leading-7 outline-none transition placeholder:text-[#AEB4BC] focus:border-graphite"
                  />
                  <p className="mt-1 text-right text-[10px] text-slate">
                    {message.length}/3000
                  </p>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label className="text-xs font-semibold">
                      Add your favourite photos
                    </label>
                    <span className="text-[11px] text-slate">
                      Optional · {photos.length}/7
                    </span>
                  </div>

                  <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[#C9CDD1] bg-[#FAFAFA] px-4 py-7 text-center transition hover:bg-platinum">
                    <ImagePlus size={24} className="mb-2 text-slate" />
                    <span className="text-sm font-semibold">
                      Choose photos
                    </span>
                    <span className="mt-1 text-xs text-slate">
                      Share up to 7 photos · JPEG, PNG or WebP
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      className="hidden"
                      onChange={(event) => selectPhotos(event.target.files)}
                    />
                  </label>

                  {previews.length > 0 && (
                    <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
                      {previews.map((preview, index) => (
                        <div key={preview} className="relative">
                          <img
                            src={preview}
                            alt={`Selected photo ${index + 1}`}
                            className="aspect-square w-full rounded-xl object-cover"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setPhotos((current) =>
                                current.filter((_, i) => i !== index)
                              )
                            }
                            className="absolute right-1 top-1 rounded-full bg-charcoal/80 p-1.5 text-white"
                            aria-label="Remove photo"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {submitError && (
                  <p className="rounded-xl bg-red-50 px-4 py-3 text-xs text-red-700">
                    {submitError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-charcoal px-5 text-sm font-semibold text-white shadow-lg shadow-charcoal/10 transition hover:bg-graphite disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <LoaderCircle size={17} className="animate-spin" />
                      Sending your wish...
                    </>
                  ) : (
                    <>
                      Send your wish <Send size={16} />
                    </>
                  )}
                </button>

                <p className="text-center text-[10px] text-slate">
                  No account needed. Just a name, a message and a little love.
                </p>
              </div>
            </form>
          )}
        </div>
      </section>

      {/* <section className="px-5 py-16 sm:px-8 sm:py-20">
        <div className="mx-auto max-w-5xl">
          <div className="mb-9 text-center">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate">
              Words from the heart
            </p>
            <h2 className="mt-3 font-display text-4xl sm:text-5xl">
              Wishes & memories
            </h2>
            <p className="mt-3 text-sm text-slate">
              {occasion.wishes.length} wishes shared so far
            </p>
          </div>

          {occasion.wishes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#CDD1D5] px-6 py-12 text-center">
              <Heart className="mx-auto mb-4 text-sterling" size={26} />
              <p className="font-display text-2xl">
                Be the first to leave a wish.
              </p>
              <p className="mt-2 text-sm text-slate">
                Your message could be the first beautiful memory here.
              </p>
              <a
                href="#send-wish"
                className="mt-5 inline-flex items-center gap-2 text-xs font-semibold underline underline-offset-4"
              >
                Write a wish <ArrowRight size={14} />
              </a>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {occasion.wishes.map((wish) => (
                <article
                  key={wish.id}
                  className="rounded-2xl border border-[#E8EAEC] bg-white p-5 sm:p-6"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-platinum font-display text-lg">
                        {wish.sender_name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-semibold">
                          {wish.sender_name}
                        </p>
                        <p className="mt-0.5 text-[10px] text-slate">
                          {formatDate(wish.created_at)}
                        </p>
                      </div>
                    </div>
                    <Heart size={17} className="text-sterling" />
                  </div>

                  <p className="whitespace-pre-wrap text-sm leading-7 text-graphite">
                    {wish.message}
                  </p>

                  <WishGallery photos={wish.photos} />
                </article>
              ))}
            </div>
          )}
        </div>
      </section> */}


      {submitted && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/50 px-5 py-6 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="wish-success-title"
        >
          <div className="relative w-full max-w-md animate-in fade-in zoom-in-95 duration-200 rounded-3xl border border-[#E8EAEC] bg-white px-7 py-10 text-center shadow-2xl sm:px-10">

            {/* Close button */}
            <button
              type="button"
              onClick={() => setSubmitted(false)}
              aria-label="Close confirmation"
              className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full bg-platinum text-slate transition hover:bg-silver hover:text-charcoal"
            >
              <X size={17} />
            </button>

            {/* Success icon */}
            <div className="mx-auto mb-7 flex h-20 w-20 items-center justify-center rounded-full border border-[#DCE5DE] bg-[#F5F9F5]">
              <CheckCircle2
                size={38}
                strokeWidth={1.5}
                className="text-[#557A61]"
              />
            </div>

            <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.25em] text-slate">
              A moment made more special
            </p>

            <h2
              id="wish-success-title"
              className="font-display text-3xl leading-tight tracking-tight sm:text-4xl"
            >
              Your wish has been sent.
            </h2>

            <p className="mx-auto mt-4 max-w-sm text-sm leading-7 text-slate">
              Thank you for taking the time to make this celebration
              more meaningful. Your thoughtful words have been
              delivered to {occasion.celebrant.display_name}.
            </p>

            <button
              type="button"
              onClick={() => setSubmitted(false)}
              className="mt-8 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-charcoal px-5 text-sm font-semibold text-white transition hover:bg-graphite"
            >
              Submit another wish
              <ArrowRight size={16} />
            </button>

            <div className="mx-auto mt-7 flex items-center justify-center gap-2 text-[10px] text-slate">
              <span className="h-px w-6 bg-silver" />
              Every moment deserves to be remembered
              <span className="h-px w-6 bg-silver" />
            </div>
          </div>
        </div>
      )}


      <footer className="border-t border-[#E8EAEC] px-5 py-8 text-center">
        <a href="/" className="font-display text-2xl font-semibold">
          momento<span className="text-sterling">.</span>
        </a>
        <p className="mt-2 text-[11px] text-slate">
          Every moment deserves to be remembered.
        </p>
      </footer>
    </main>
  );
}

export default function PublicWishesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-white">
          <div className="text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[#D9DDE1] border-t-[#343A40]" />
            <p className="mt-4 text-sm text-[#737B84]">
              Preparing your celebration...
            </p>
          </div>
        </div>
      }
    >
      <PublicWishesContent />
    </Suspense>
  );
}
