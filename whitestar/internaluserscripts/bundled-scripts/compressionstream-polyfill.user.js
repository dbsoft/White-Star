// ==UserScript==
// @name         CompressionStream Polyfill (best-effort)
// @namespace    internal-userscripts
// @description  Minimal CompressionStream/DecompressionStream over TransformStream and ZLib.
// @match        *://*/*
// @grant        none
// @run-at       document-start
// ==/UserScript==
// @name CompressionStream Polyfill (best-effort)
(function () {
  "use strict";
  var global = typeof window !== "undefined" ? window : null;
  if (!global) return;
  if (typeof global.TransformStream !== "function") return;
  if (typeof global.ZLib !== "function" ||
      typeof global.ZLib.prototype.compress !== "function" ||
      typeof global.ZLib.prototype.decompress !== "function") return;

  var VALID = ["deflate", "deflate-raw", "gzip"];
  var loaded = 0;

  function toBytes(chunk) {
    if (chunk instanceof global.Uint8Array) return chunk;
    if (chunk && typeof chunk.byteLength === "number" &&
        chunk.buffer instanceof global.ArrayBuffer) {
      return new global.Uint8Array(chunk.buffer, chunk.byteOffset, chunk.byteLength);
    }
    if (chunk instanceof global.ArrayBuffer) return new global.Uint8Array(chunk);
    throw new TypeError("Chunk must be a BufferSource");
  }

  function concat(chunks, total) {
    var out = new global.Uint8Array(total), offset = 0;
    for (var i = 0; i < chunks.length; i++) {
      out.set(chunks[i], offset);
      offset += chunks[i].byteLength;
    }
    return out;
  }

  function makePair(format, decompress) {
    var z = new global.ZLib();
    var chunks = [], total = 0;
    return new global.TransformStream({
      transform: function (chunk) {
        var bytes = toBytes(chunk);
        chunks.push(bytes);
        total += bytes.byteLength;
      },
      flush: function (controller) {
        var input = concat(chunks, total);
        var out = decompress ? z.decompress(format, input) : z.compress(format, input);
        if (out.byteLength > 0) controller.enqueue(out);
      }
    });
  }

  function defineBranded(name, decompress) {
    function Ctor(format) {
      if (!(this instanceof Ctor)) throw new TypeError(name + " must be constructed with 'new'");
      if (format === undefined) format = "deflate";
      if (VALID.indexOf(String(format)) === -1) throw new TypeError("Unsupported compression format: " + format);
      var pair = makePair(String(format), decompress);
      this._readable = pair.readable;
      this._writable = pair.writable;
      this._isPolyfill = true;
    }
    ["readable", "writable"].forEach(function (prop) {
      Object.defineProperty(Ctor.prototype, prop, {
        get: function () {
          if (!this || this._isPolyfill !== true) throw new TypeError(name + ".prototype." + prop + " brand check failed");
          return prop === "readable" ? this._readable : this._writable;
        },
        enumerable: true,
        configurable: true
      });
    });
    return Ctor;
  }

  if (typeof global.CompressionStream !== "function") { global.CompressionStream = defineBranded("CompressionStream", false); loaded = 1; }
  if (typeof global.DecompressionStream !== "function") { global.DecompressionStream = defineBranded("DecompressionStream", true); loaded = 1; }
  if (loaded) { try { global.__internalUserscriptsCompressionStreamPolyfill = true; } catch (e) {} }
})();