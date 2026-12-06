// @name AbortSignal.throwIfAborted Polyfill (best-effort)
(function () {
  "use strict";
  var global = typeof window !== "undefined" ? window : null;
  if (!global || typeof global.AbortSignal !== "function") return;
  var proto = global.AbortSignal.prototype;
  if (typeof proto.throwIfAborted === "function") return;

  function abortError() {
    try {
      return new global.DOMException("The operation was aborted.", "AbortError");
    } catch (e) {
      var err = new Error("The operation was aborted.");
      err.name = "AbortError";
      return err;
    }
  }

  proto.throwIfAborted = function throwIfAborted() {
    if (!this.aborted) {
      return;
    }
    var reason;
    try { reason = this.reason; } catch (e) {}
    throw reason !== undefined ? reason : abortError();
  };

  try { global.__internalUserscriptsAbortSignalThrowIfAbortedPolyfill = true; } catch (e) {}
})();