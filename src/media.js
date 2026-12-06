// All replaceable assets live here. Put files in /public and reference them with a leading slash.

// Hero reel cards. Add entries to replace the placeholder frames:
// { id: 'r1', title: 'GRWM', thumb: '/reels/grwm.jpg', href: 'https://www.instagram.com/reel/...' }
export const REELS = [];

// Scroll-scrubbed campaign film. Drop the file at public/video/campaign.mp4.
// If the file is missing the site shows the aqua placeholder instead.
// For smooth scrubbing export with a keyframe on every frame:
// ffmpeg -i in.mp4 -vf scale=1280:-2 -g 1 -an -movflags +faststart -crf 23 public/video/campaign.mp4
// Optional poster (shown while loading): set poster to '/video/poster.jpg'.
export const CAMPAIGN = { src: '/video/campaign.mp4', poster: null };

// Collection covers: { 'chrome-baby': '/collections/chrome-baby.jpg' }
export const COLLECTION_COVERS = {};

// Product images: key = product id, value = [mainImage, hoverImage]
export const PRODUCT_IMAGES = {};

// Universe scrapbook. Set src for a photo/video thumbnail, href to open a video, video: true for the play badge.
export const UNIVERSE_ITEMS = [
  { id: 'grwm', label: 'GRWM', caption: 'get ready with me', sticker: 'GRWM', rot: '-2deg', src: null, video: true, href: null },
  { id: 'outfit', label: 'OUTFIT CHECK', caption: 'outfit check, girl', sticker: '', rot: '1.5deg', src: null },
  { id: 'portrait', label: 'FLASH PORTRAIT', caption: 'flash on, no filter', sticker: 'ALT PICK', rot: '2deg', src: null },
  { id: 'bts', label: 'BEHIND THE SCENES', caption: 'behind the scenes', sticker: '', rot: '-1.5deg', src: null, video: true, href: null },
  { id: 'nails', label: 'NAIL CLOSE-UP', caption: 'nails of the week', sticker: 'NEW', rot: '1deg', src: null },
  { id: 'dump', label: 'PHOTO DUMP', caption: 'photo dump #01', sticker: '', rot: '-2.5deg', src: null },
  { id: 'fit', label: 'FIT PIC', caption: 'excuze moi', sticker: '', rot: '2deg', src: null },
];
