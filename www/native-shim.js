/* Makes downloads (PDF, Word, JSON, CSV, HTML) work inside the Android app.
   Android WebView ignores <a download>, so we save the file and open the share sheet
   (choose "Save to Files/Drive", Messenger, etc.). Does nothing in a normal browser. */
(function () {
  var origClick = HTMLAnchorElement.prototype.click;
  function isNative() { return !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform()); }
  function toB64(blob) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { res(String(r.result).split(',')[1] || ''); };
      r.onerror = rej; r.readAsDataURL(blob);
    });
  }
  async function saveAndShare(name, href) {
    var P = Capacitor.Plugins, blob = await (await fetch(href)).blob();
    name = String(name).replace(/[^\w.\-]+/g, '_') || 'file';
    var w = await P.Filesystem.writeFile({ path: name, data: await toB64(blob), directory: 'CACHE' });
    await P.Share.share({ title: name, url: w.uri, dialogTitle: 'Save or send file' });
  }
  HTMLAnchorElement.prototype.click = function () {
    var a = this, href = a.href || '';
    if (isNative() && a.hasAttribute('download') && /^(blob:|data:)/.test(href)) {
      saveAndShare(a.getAttribute('download'), href).catch(function (e) {
        if (e && /cancel/i.test(String(e.message || e))) return;
        alert('Could not save file: ' + (e && e.message || e));
      });
      return;
    }
    return origClick.apply(a, arguments);
  };
})();
