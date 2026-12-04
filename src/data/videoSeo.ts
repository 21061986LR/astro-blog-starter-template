/** Video metadata for files visibly embedded on the public website.
 * uploadDate is the GitHub upload timestamp for the current video asset, as directed
 * by the site owner. The three reel files were initially uploaded in July, but were
 * replaced on 4 August; the current versions' August upload dates are used.
 * These dates describe repository uploads, not independently verified first
 * publication dates. Replace if the actual first public video dates are known.
 */
const site = "https://foreveryoungbeautybylayla.co.uk";

export const websiteVideos = [
  {
    "id": "jet",
    "uploadDate": "2026-08-21T11:33:49Z",
    "file": "/videos/Jet_Plasma_Highlight.mp4",
    "thumbnail": "/videos/Jet_Plasma_Highlight-poster.jpg",
    "name": "Jet Plasma treatment at Forever Young Beauty by Layla",
    "description": "A short Jet Plasma treatment video from Forever Young Beauty by Layla in Titchfield Common, Fareham."
  },
  {
    "id": "microneedling",
    "uploadDate": "2026-09-30T18:46:29Z",
    "file": "/videos/Microneedling_Highlight.mp4",
    "thumbnail": "/videos/Microneedling_Highlight-poster.jpg",
    "name": "Microneedling treatment at Forever Young Beauty by Layla",
    "description": "A short microneedling treatment video from Forever Young Beauty by Layla in Titchfield Common, Fareham."
  },
  {
    "id": "reel1",
    "uploadDate": "2026-08-04T19:18:51Z",
    "file": "/videos/reel1.mp4",
    "thumbnail": "/images/poster1b.jpg",
    "name": "LED light therapy at Forever Young Beauty by Layla",
    "description": "A short video showing LED light therapy in the Forever Young Beauty by Layla treatment room in Titchfield Common."
  },
  {
    "id": "reel2",
    "uploadDate": "2026-08-04T19:18:51Z",
    "file": "/videos/reel2.mp4",
    "thumbnail": "/images/poster2b.jpg",
    "name": "Advanced skin treatment at Forever Young Beauty by Layla",
    "description": "A short video showing a skin treatment at Forever Young Beauty by Layla in Titchfield Common, Fareham."
  },
  {
    "id": "reel3",
    "uploadDate": "2026-08-04T19:18:51Z",
    "file": "/videos/reel3.mp4",
    "thumbnail": "/images/poster3b.jpg",
    "name": "Facial and skincare treatment at Forever Young Beauty by Layla",
    "description": "A short facial and skincare treatment video from Forever Young Beauty by Layla in Titchfield Common."
  },
  {
    "id": "acne",
    "uploadDate": "2026-11-08T14:00:33Z",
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
      uploadDate: video.uploadDate,
    };
  });
}
