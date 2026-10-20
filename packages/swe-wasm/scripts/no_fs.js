// Emscripten JS library used by build.sh together with -sFILESYSTEM=0.
// The stock FILESYSTEM=0 stub of __syscall_openat returns undefined, which the C side reads as
// fd 0, so fopen() "succeeds" on a file that does not exist and Swiss Ephemeris then reports a
// damaged ephemeris file instead of a missing one. Make every open fail with ENOENT (44).
/* global addToLibrary */
addToLibrary({
  // (dirfd, path, flags, varargs) => -ENOENT
  __syscall_openat: () => -44,
});
