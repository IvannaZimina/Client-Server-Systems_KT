
// C16 Ex4 — Kliendipoolne jõudlus ja vahemälu

// 1. Pakitavad sisutüübid
export const COMPRESSIBLE = [
  'application/json',
  'application/javascript',
  'application/xml',
  'application/xhtml+xml',
  'image/svg+xml',
];

// 2. Pakkimise reeglid
export function shouldCompress(contentType, bytes) {
  const type = String(contentType)
    .split(';')[0]
    .trim()
    .toLowerCase();

  const packed =
    /^(image\/(png|jpeg|webp|avif|gif)|audio\/|video\/|application\/(zip|gzip|x-gzip|x-7z-compressed|pdf)|font\/woff2?)/;

  if (packed.test(type)) {
    return {
      compress: false,
      reason: 'juba pakitud vorming',
    };
  }

  if (
    !type.startsWith('text/') &&
    !COMPRESSIBLE.includes(type) &&
    !type.endsWith('+json') &&
    !type.endsWith('+xml')
  ) {
    return {
      compress: false,
      reason: 'mittepakitav sisutüüp',
    };
  }

  if (bytes < 1024) {
    return {
      compress: false,
      reason: 'liiga väike vastus',
    };
  }

  return {
    compress: true,
    reason: 'pakitav tekstisisu',
  };
}

// 3. Vahemälu kehtetuks tegemine
export const INVALIDATE = {
  hash_in_name: {
    takesEffect: 'KOHE',
    method: 'uus URL sisu muutumisel',
  },
  purge: {
    takesEffect: 'minutites',
    method: 'CDN-i vahemälu puhastamine',
  },
};

// 4. Vahemälu strateegia
export function pickStrategy({ assetKind }) {
  if (
    ['js', 'css', 'image', 'font'].includes(assetKind)
  ) {
    return 'hash in name';
  }

  return 'short lifetime + validation';
}

// 5. CDN-i mõju serveri koormusele
export function requestsToServer({
  requests,
  hitRate,
}) {
  const savedRequests = Math.round(requests * hitRate);

  return {
    toServer: requests - savedRequests,
    savedRequests,
  };
}

// 6. CDN-i risk
export const CDN_TRAP =
  'CDN võib vahemällu salvestada ka katkise vastuse.';
