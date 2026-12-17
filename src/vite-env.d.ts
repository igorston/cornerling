/// <reference types="vite/client" />
/// <reference types="svelte" />
interface DocumentPictureInPicture extends EventTarget {
  readonly window: Window | null;
  requestWindow(o?: { width?: number; height?: number; disallowReturnToOpener?: boolean }): Promise<Window>;
}
interface Window { documentPictureInPicture?: DocumentPictureInPicture; }
