declare const __MEDIA__: string;

/** The address of a picture or a model, with the mark of what the files hold. A new picture has a new address, so an old one can be kept for good. */
export const media = (path: string) => `${path}?v=${__MEDIA__}`;
