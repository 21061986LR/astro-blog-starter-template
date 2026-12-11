import { websiteVideos } from './videoSeo';
const routes = {
  jet: ['jet-plasma', 'Jet Plasma', '/treatments/jet-plasma-fareham/'],
  microneedling: ['microneedling', 'Microneedling', '/treatments/microneedling-fareham/'],
  acne: ['acne-scarring', 'Microneedling for acne scarring', '/skin-concerns/acne-scarring-fareham/'],
  reel1: ['led-light-therapy', 'LED light therapy', '/'],
  reel2: ['advanced-skin-treatment', 'Advanced skin treatment', '/'],
  reel3: ['facial-skincare', 'Facial and skincare treatment', '/']
} as const;
export const films = websiteVideos.map(video => {
  const [slug, title, related] = routes[video.id];
  return { ...video, slug, title, related, path: '/watch/' + slug + '/' };
});
