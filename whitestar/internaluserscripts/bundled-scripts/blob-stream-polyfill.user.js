// @name Blob stream/arrayBuffer/text Polyfill (best-effort)
(function () {
  "use strict";
  var global = typeof window !== "undefined" ? window : null;
  if (!global || typeof global.Blob !== "function") return;
  if (typeof global.ReadableStream !== "function" ||
      typeof global.FileReader !== "function") return;

  var proto = global.Blob.prototype;
  var loaded = 0;

  if (typeof proto.stream !== "function") {
    proto.stream = function stream() {
      var blob = this;
      return new global.ReadableStream({
        start: function (controller) {
          var reader = new global.FileReader();
          reader.onload = function () {
            try {
              controller.enqueue(new global.Uint8Array(reader.result));
              controller.close();
            } catch (e) {
              controller.error(e);
            }
          };
          reader.onerror = function () { controller.error(reader.error); };
          reader.readAsArrayBuffer(blob);
        }
      });
    };
    loaded = 1;
  }

  if (typeof proto.arrayBuffer !== "function") {
    proto.arrayBuffer = function arrayBuffer() {
      var blob = this;
      return new global.Promise(function (resolve, reject) {
        var reader = new global.FileReader();
        reader.onload = function () { resolve(reader.result); };
        reader.onerror = function () { reject(reader.error); };
        reader.readAsArrayBuffer(blob);
      });
    };
    loaded = 1;
  }

  if (typeof proto.text !== "function") {
    proto.text = function text() {
      var blob = this;
      return new global.Promise(function (resolve, reject) {
        var reader = new global.FileReader();
        reader.onload = function () { resolve(String(reader.result)); };
        reader.onerror = function () { reject(reader.error); };
        reader.readAsText(blob, "utf-8");
      });
    };
    loaded = 1;
  }

  if (loaded) {
    try { global.__internalUserscriptsBlobStreamPolyfill = true; } catch (e) {}
  }
})();