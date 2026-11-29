/* ckeditor-adapter.js: swaps CKEditor 5 in behind CMS.richtext.init() (same API:
   area, getHtml, setHtml, isEmpty) and exposes CMS.ckeditor.mount(host) for other pages.
   If CKEditor is not loaded, the original editor is used. Output always goes through CMS.sanitize.clean(). */
window.CMS = window.CMS || {};

CMS.ckeditor = (function () {
  function editorClass() { return window.ClassicEditor || (window.CKEDITOR && CKEDITOR.ClassicEditor) || null; }

  function config(host) {
    var cfg = { placeholder: host.getAttribute('data-placeholder') || '' };
    if (window.ClassicEditor) {                       // classic build (ckeditor.js)
      cfg.toolbar = ['bold', 'italic', 'link', 'bulletedList', 'numberedList', 'undo', 'redo'];
    } else {                                          // new UMD build (ckeditor5.umd.js + ckeditor5.css)
      var K = window.CKEDITOR;
      cfg.licenseKey = 'GPL';
      cfg.plugins = ['Essentials', 'Paragraph', 'Bold', 'Italic', 'Underline', 'Link', 'AutoLink', 'List', 'PasteFromOffice']
        .map(function (n) { return K[n]; }).filter(Boolean);
      cfg.toolbar = ['bold', 'italic'].concat(K.Underline ? ['underline'] : [], ['link', 'bulletedList', 'numberedList', 'undo', 'redo']);
    }
    return cfg;
  }

  function textEmpty(html) {
    var body = new DOMParser().parseFromString(html || '', 'text/html').body;
    return !body.textContent.trim() && !body.querySelector('img');
  }

  /* host: the element that held the old editable area. Returns null when CKEditor is unavailable. */
  function mount(host) {
    var Editor = editorClass();
    if (!Editor) return null;
    var editor = null, pending = host.innerHTML, quiet = false;
    host.removeAttribute('contenteditable');
    Editor.create(host, config(host)).then(function (ed) {
      editor = ed;
      quiet = true; ed.setData(pending); quiet = false;
      ed.model.document.on('change:data', function () {
        if (!quiet) host.dispatchEvent(new Event('input', { bubbles: true }));
      });
    }).catch(function (e) { if (window.console) console.error('CKEditor failed to start', e); });

    return {
      area: host,
      getHtml: function () { return CMS.sanitize.clean(editor ? editor.getData() : pending); },
      setHtml: function (html) {
        var clean = CMS.sanitize.clean(html || '');
        pending = clean;
        if (editor) { quiet = true; editor.setData(clean); quiet = false; }
      },
      isEmpty: function () { return textEmpty(editor ? editor.getData() : pending); }
    };
  }
  return { mount: mount, available: function () { return !!editorClass(); } };
})();

/* News / Announcements: keep the original init as a fallback */
(function () {
  if (!CMS.richtext) return;
  var legacy = CMS.richtext.init;
  CMS.richtext.init = function (root) {
    if (!CMS.ckeditor.available()) return legacy(root);
    var area = root.querySelector('.cms-richtext-area');
    var toolbar = root.querySelector('.cms-richtext-toolbar');
    if (toolbar) toolbar.hidden = true;
    return CMS.ckeditor.mount(area);
  };
})();
