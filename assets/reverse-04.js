/* Progressive enhancement only: keep one film playing at a time. All content works without it. */
(() => {
  'use strict';
  const videos = Array.from(document.querySelectorAll('.reverse-04 video'));
  videos.forEach((video) => {
    video.addEventListener('play', () => {
      videos.forEach((other) => {
        if (other !== video) other.pause();
      });
    });
  });
})();
