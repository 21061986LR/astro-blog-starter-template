/** Video metadata for files visibly embedded on the public website.
 * Google requires a verified first-publication uploadDate for VideoObject rich-result eligibility.
 * Do NOT infer that date from GitHub commits, file modification dates, or a new deployment.
 * Add accurate uploadDate values after confirming them with the business before merging.
 * The video sitemap itself does not require uploadDate.
 */
const site = "https://foreveryoungbeautybylayla.co.uk";

export const websiteVideos = [
  {
    "id": "jet",
    "file": "/videos/Jet_Plasma_Highlight.mp4",
    "thumbnail": "/videos/Jet_Plasma_Highlight-poster.jpg",
    "name": "Jet Plasma treatment at Forever Young Beauty by Layla",
    "description": "A short Jet Plasma treatment video from Forever Young Beauty by Layla in Titchfield Common, Fareham."
  },
  {
    "id": "microneedling",
    "file": "/videos/Microneedling_Highlight.mp4",
    "thumbnail": "/videos/Microneedling_Highlight-poster.jpg",
    "name": "Microneedling treatment at Forever Young Beauty by Layla",
    "description": "A short microneedling treatment video from Forever Young Beauty by Layla in Titchfield Common, Fareham."
  },
  {
    "id": "reel1",
    "file": "/videos/reel1.mp4",
    "thumbnail": "/images/poster1b.jpg",
    "name": "LED light therapy at Forever Young Beauty by Layla",
    "description": "A short video showing LED light therapy in the Forever Young Beauty by Layla treatment room in Titchfield Common."
  },
  {
    "id": "reel2",
    "file": "/videos/reel2.mp4",
    "thumbnail": "/images/poster2b.jpg",
    "name": "Advanced skin treatment at Forever Young Beauty by Layla",
    "description": "A short video showing a skin treatment at Forever Young Beauty by Layla in Titchfield Common, Fareham."
  },
  {
    "id": "reel3",
    "file": "/videos/reel3.mp4",
    "thumbnail": "/images/poster3b.jpg",
    "name": "Facial and skincare treatment at Forever Young Beauty by Layla",
    "description": "A short facial and skincare treatment video from Forever Young Beauty by Layla in Titchfield Common."
  },
  {
    "id": "acne",
    "file": "/videos/Acne_Scarring_Microneedling.mp4",
    "thumbnail": "/videos/Acne_Scarring_Microneedling-poster.png",
    "name": "Microneedling for acne scarring and skin texture at Forever Young Beauty by Layla",
    "description": "Layla demonstrates microneedling skincare in a short video accompanying information about acne scarring and skin texture."
  }
] as const;

export type WebsiteVideoId = (typeof websiteVideos)[number]["id"];

export function getVideoObjects(ids: readonly WebsiteVideoId[]) {
  return ids.map((id) => {
    const video = websiteVideos.find((item) => item.id === id);
    if (!video) throw new Error(`Unknown video id: ${id}`);
    return {
      "@context": "https://schema.org",
      "@type": "VideoObject",
      name: video.name,
      description: video.description,
      thumbnailUrl: site + video.thumbnail,
      contentUrl: site + video.file,
      // TODO: uploadDate (ISO 8601) once its original public publication date is verified.
    };
  });
}
