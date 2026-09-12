export type EmbedInfo =
  | { kind: "youtube"; embedUrl: string }
  | { kind: "vimeo"; embedUrl: string }
  | { kind: "video"; url: string }
  | { kind: "audio"; url: string }
  | { kind: "image"; url: string }
  | { kind: "pdf"; url: string }
  | { kind: "none" };

const YOUTUBE_PATTERN =
  /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
const VIMEO_PATTERN = /vimeo\.com\/(?:video\/)?(\d+)/;

const VIDEO_EXT = /\.(mp4|webm|ogv|mov|m4v)(\?.*)?$/i;
const AUDIO_EXT = /\.(mp3|wav|ogg|m4a|aac)(\?.*)?$/i;
const IMAGE_EXT = /\.(png|jpe?g|gif|webp)(\?.*)?$/i;

export function getEmbedInfo(attachment: { type: string; url: string }): EmbedInfo {
  const { type, url } = attachment;

  if (type === "VIDEO") return { kind: "video", url };
  if (type === "AUDIO") return { kind: "audio", url };
  if (type === "IMAGE") return { kind: "image", url };
  if (type === "PDF") return { kind: "pdf", url };

  const youtubeMatch = url.match(YOUTUBE_PATTERN);
  if (youtubeMatch) {
    return { kind: "youtube", embedUrl: `https://www.youtube.com/embed/${youtubeMatch[1]}` };
  }

  const vimeoMatch = url.match(VIMEO_PATTERN);
  if (vimeoMatch) {
    return { kind: "vimeo", embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}` };
  }

  if (VIDEO_EXT.test(url)) return { kind: "video", url };
  if (AUDIO_EXT.test(url)) return { kind: "audio", url };
  if (IMAGE_EXT.test(url)) return { kind: "image", url };

  return { kind: "none" };
}
