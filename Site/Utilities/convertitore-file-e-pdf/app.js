(() => {
  "use strict";

  /* ---------- utilità ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };

  const IMG_EXT = [
    "png",
    "jpg",
    "jpeg",
    "webp",
    "gif",
    "bmp",
    "svg",
    "avif",
    "ico",
  ];
  const TXT_EXT = [
    "txt",
    "md",
    "csv",
    "json",
    "log",
    "xml",
    "html",
    "htm",
    "js",
    "css",
    "tsv",
  ];
  const MIME = { png: "image/png", jpg: "image/jpeg", webp: "image/webp" };
  const COMPAT = {
    image: ["png", "jpg", "webp", "pdf"],
    pdf: ["png", "jpg", "webp", "txt"],
    text: ["pdf"],
    other: [],
  };

  const state = {
    mode: "convert",
    items: [],
    results: [],
    busy: false,
    nextId: 1,
  };

  const ext = (n) => (n.includes(".") ? n.split(".").pop().toLowerCase() : "");
  const base = (n) => n.replace(/\.[^.]+$/, "");
  const kindOf = (f) => {
    const e = ext(f.name);
    if (f.type === "application/pdf" || e === "pdf") return "pdf";
    if (f.type.startsWith("image/") || IMG_EXT.includes(e)) return "image";
    if (f.type.startsWith("text/") || TXT_EXT.includes(e)) return "text";
    return "other";
  };
  const fmtSize = (b) =>
    b < 1024
      ? b + " B"
      : b < 1048576
        ? (b / 1024).toFixed(1) + " KB"
        : (b / 1048576).toFixed(2) + " MB";
  const pad = (i, n) => String(i).padStart(String(n).length, "0");

  const canvasToBlob = (c, type, q) =>
    new Promise((res, rej) => {
      c.toBlob(
        (b) => {
          if (!b || b.type !== type)
            rej(new Error("Formato non supportato da questo browser"));
          else res(b);
        },
        type,
        q,
      );
    });

  function download(blob, name) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 2000);
  }

  async function makeZip(files) {
    const zip = new JSZip();
    const used = new Set();
    for (const f of files) {
      let name = f.name,
        i = 1;
      while (used.has(name)) {
        name =
          base(f.name) + "-" + ++i + (ext(f.name) ? "." + ext(f.name) : "");
      }
      used.add(name);
      zip.file(name, f.blob);
    }
    return zip.generateAsync({
      type: "blob",
      compression: "DEFLATE",
      compressionOptions: { level: 6 },
    });
  }

  /* ---------- librerie ---------- */
  let workerReady = false;
  async function ensurePdfjs() {
    if (workerReady) return;
    pdfjsLib.GlobalWorkerOptions.workerSrc = "lib/pdf.worker.min.js";
    // Aprendo index.html direttamente da file:// il Worker è bloccato: carico il worker nella pagina
    if (location.protocol === "file:") {
      await new Promise((res, rej) => {
        const s = document.createElement("script");
        s.src = "lib/pdf.worker.min.js";
        s.onload = res;
        s.onerror = () =>
          rej(new Error("Impossibile caricare pdf.worker.min.js"));
        document.head.appendChild(s);
      });
    }
    workerReady = true;
  }

  async function loadPdf(file) {
    await ensurePdfjs();
    const data = new Uint8Array(await file.arrayBuffer());
    try {
      return await pdfjsLib.getDocument({ data }).promise;
    } catch (e) {
      if (e && e.name === "PasswordException")
        throw new Error("PDF protetto da password");
      throw new Error("PDF non valido o danneggiato");
    }
  }

  async function renderPage(pdf, n, scale) {
    const page = await pdf.getPage(n);
    const v1 = page.getViewport({ scale: 1 });
    const maxPx = 16e6; // limite di sicurezza per i canvas (soprattutto su mobile)
    const s = Math.min(scale, Math.sqrt(maxPx / (v1.width * v1.height)));
    const vp = page.getViewport({ scale: s });
    const c = document.createElement("canvas");
    c.width = Math.ceil(vp.width);
    c.height = Math.ceil(vp.height);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    await page.render({ canvasContext: ctx, viewport: vp }).promise;
    page.cleanup();
    return { canvas: c, w: v1.width, h: v1.height };
  }

  function loadImage(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => res({ img, url });
      img.onerror = () => {
        URL.revokeObjectURL(url);
        rej(new Error("Immagine non leggibile (formato non supportato?)"));
      };
      img.src = url;
    });
  }

  async function imageToCanvas(file, flatten) {
    const { img, url } = await loadImage(file);
    try {
      const w = img.naturalWidth || 1024,
        h = img.naturalHeight || 768;
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d");
      if (flatten) {
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, w, h);
      }
      ctx.drawImage(img, 0, 0, w, h);
      return c;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  /* ---------- convertitori ---------- */
  async function imageToImage(file, fmt, quality) {
    const c = await imageToCanvas(file, fmt === "jpg");
    const blob = await canvasToBlob(
      c,
      MIME[fmt],
      fmt === "png" ? undefined : quality,
    );
    return [{ name: `${base(file.name)}.${fmt}`, blob }];
  }

  async function imagesToPdf(files, pageMode, step) {
    const { PDFDocument } = PDFLib;
    const doc = await PDFDocument.create();
    for (let i = 0; i < files.length; i++) {
      step && step(i, files.length);
      const f = files[i];
      // passo dal canvas: così l'orientamento EXIF delle foto viene rispettato
      const isJpeg =
        f.type === "image/jpeg" || ["jpg", "jpeg"].includes(ext(f.name));
      const c = await imageToCanvas(f, isJpeg);
      const blob = await canvasToBlob(
        c,
        isJpeg ? "image/jpeg" : "image/png",
        0.92,
      );
      const bytes = new Uint8Array(await blob.arrayBuffer());
      const emb = isJpeg
        ? await doc.embedJpg(bytes)
        : await doc.embedPng(bytes);
      const iw = emb.width,
        ih = emb.height;
      if (pageMode === "a4") {
        const A = [595.28, 841.89];
        const [pw, ph] = iw > ih ? [A[1], A[0]] : A;
        const m = 28;
        const k = Math.min((pw - 2 * m) / iw, (ph - 2 * m) / ih);
        const w = iw * k,
          h = ih * k;
        doc
          .addPage([pw, ph])
          .drawImage(emb, {
            x: (pw - w) / 2,
            y: (ph - h) / 2,
            width: w,
            height: h,
          });
      } else {
        const w = iw * 0.75,
          h = ih * 0.75;
        doc.addPage([w, h]).drawImage(emb, { x: 0, y: 0, width: w, height: h });
      }
    }
    return new Blob([await doc.save()], { type: "application/pdf" });
  }

  async function pdfToImages(file, fmt, dpi, quality, step) {
    const pdf = await loadPdf(file);
    const n = pdf.numPages,
      out = [];
    try {
      for (let i = 1; i <= n; i++) {
        step && step(i - 1, n);
        const { canvas } = await renderPage(pdf, i, dpi / 72);
        const blob = await canvasToBlob(
          canvas,
          MIME[fmt],
          fmt === "png" ? undefined : quality,
        );
        canvas.width = canvas.height = 0;
        out.push({
          name:
            n === 1
              ? `${base(file.name)}.${fmt}`
              : `${base(file.name)}-p${pad(i, n)}.${fmt}`,
          blob,
        });
      }
    } finally {
      pdf.destroy();
    }
    return out;
  }

  async function pdfToText(file, step) {
    const pdf = await loadPdf(file);
    const n = pdf.numPages,
      parts = [];
    try {
      for (let i = 1; i <= n; i++) {
        step && step(i - 1, n);
        const page = await pdf.getPage(i);
        const tc = await page.getTextContent();
        let s = "";
        for (const it of tc.items) {
          s += it.str;
          if (it.hasEOL) s += "\n";
        }
        parts.push(s.trim());
        page.cleanup();
      }
    } finally {
      pdf.destroy();
    }
    const text = parts.join("\n\n");
    if (!text.trim())
      throw new Error(
        "Nessun testo trovato (PDF scansionato? servirebbe un OCR)",
      );
    return [
      {
        name: `${base(file.name)}.txt`,
        blob: new Blob([text], { type: "text/plain;charset=utf-8" }),
      },
    ];
  }

  function sanitize(t) {
    return t
      .replace(/\r\n?/g, "\n")
      .replace(/\t/g, "    ")
      .replace(/€/g, "EUR")
      .replace(/[‘’]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/[–—]/g, "-")
      .replace(/…/g, "...")
      .replace(/[^\n -~ -ÿ]/g, "?");
  }

  async function textToPdf(file) {
    const { PDFDocument, StandardFonts, rgb } = PDFLib;
    const text = sanitize(await file.text());
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const size = 11,
      lh = 15,
      m = 50,
      W = 595.28,
      H = 841.89,
      maxW = W - 2 * m;
    let page = doc.addPage([W, H]),
      y = H - m;
    const put = (line) => {
      if (y < m) {
        page = doc.addPage([W, H]);
        y = H - m;
      }
      if (line)
        page.drawText(line, { x: m, y, size, font, color: rgb(0.1, 0.1, 0.1) });
      y -= lh;
    };
    for (const raw of text.split("\n")) {
      if (!raw.trim()) {
        put("");
        continue;
      }
      let line = "";
      for (const word of raw.split(" ")) {
        const test = line ? line + " " + word : word;
        if (font.widthOfTextAtSize(test, size) <= maxW) {
          line = test;
          continue;
        }
        if (line) put(line);
        line = word;
        while (font.widthOfTextAtSize(line, size) > maxW) {
          // parola lunghissima: spezzo
          let k = line.length;
          while (k > 1 && font.widthOfTextAtSize(line.slice(0, k), size) > maxW)
            k--;
          put(line.slice(0, k));
          line = line.slice(k);
        }
      }
      put(line);
    }
    return [
      {
        name: `${base(file.name)}.pdf`,
        blob: new Blob([await doc.save()], { type: "application/pdf" }),
      },
    ];
  }

  async function reducePdf(file, o, step) {
    const { PDFDocument } = PDFLib;
    let blob;
    if (o.method === "optimize") {
      const src = await PDFDocument.load(await file.arrayBuffer(), {
        ignoreEncryption: true,
      });
      blob = new Blob([await src.save({ useObjectStreams: true })], {
        type: "application/pdf",
      });
    } else {
      const pdf = await loadPdf(file);
      const out = await PDFDocument.create();
      try {
        for (let i = 1; i <= pdf.numPages; i++) {
          step && step(i - 1, pdf.numPages);
          const { canvas, w, h } = await renderPage(pdf, i, o.dpi / 72);
          const jb = await canvasToBlob(canvas, "image/jpeg", o.quality);
          canvas.width = canvas.height = 0;
          const emb = await out.embedJpg(
            new Uint8Array(await jb.arrayBuffer()),
          );
          out
            .addPage([w, h])
            .drawImage(emb, { x: 0, y: 0, width: w, height: h });
        }
      } finally {
        pdf.destroy();
      }
      blob = new Blob([await out.save({ useObjectStreams: true })], {
        type: "application/pdf",
      });
    }
    const outName = `${base(file.name)}-ridotto.pdf`;
    if (blob.size >= file.size) {
      return {
        files: [{ name: outName, blob: file }],
        before: file.size,
        after: file.size,
        same: true,
      };
    }
    return {
      files: [{ name: outName, blob }],
      before: file.size,
      after: blob.size,
    };
  }

  /* ---------- interfaccia: elenco file ---------- */
  function addFiles(list) {
    const arr = [...list];
    if (!arr.length) return;
    for (const f of arr)
      state.items.push({
        id: state.nextId++,
        file: f,
        kind: kindOf(f),
        status: null,
      });
    renderList();
  }

  const applicable = (it) =>
    state.mode === "reduce"
      ? it.kind === "pdf"
      : COMPAT[it.kind].includes($("#target").value);

  function renderList() {
    const ul = $("#list");
    ul.replaceChildren();
    for (const it of state.items) {
      const li = el("li");
      const ico = el(
        "div",
        "ico",
        it.kind === "pdf"
          ? "PDF"
          : it.kind === "image"
            ? "IMG"
            : it.kind === "text"
              ? "TXT"
              : "?",
      );
      const meta = el("div", "meta");
      meta.append(el("div", "name", it.file.name));
      let st = it.status;
      if (!st) {
        if (!applicable(it))
          st = {
            text:
              state.mode === "reduce"
                ? "Non è un PDF: verrà ignorato"
                : `Non convertibile in ${$("#target").value.toUpperCase()}`,
            tone: "warn",
          };
        else st = { text: it.kind.toUpperCase() + " · pronto", tone: "" };
      }
      meta.append(el("div", "sub " + st.tone, st.text));
      const size = el("div", "sub badge", fmtSize(it.file.size));
      const x = el("button", "x", "×");
      x.type = "button";
      x.title = "Rimuovi";
      x.setAttribute("aria-label", "Rimuovi " + it.file.name);
      x.addEventListener("click", () => {
        if (state.busy) return;
        state.items = state.items.filter((i) => i.id !== it.id);
        renderList();
      });
      li.append(ico, meta, size, x);
      ul.append(li);
    }
    $("#count").textContent = state.items.length;
    $("#listSection").hidden = !state.items.length;
    updateOptions();
  }

  function resetStatuses() {
    state.items.forEach((i) => {
      i.status = null;
    });
  }

  function updateOptions() {
    const convert = state.mode === "convert";
    $("#cardConvert").hidden = !convert;
    $("#cardReduce").hidden = convert;
    const ok = state.items.filter(applicable).length;

    if (convert) {
      const t = $("#target").value;
      const imgOut = ["png", "jpg", "webp"].includes(t);
      const nImg = state.items.filter((i) => i.kind === "image").length;
      $("#rowQuality").hidden = !(t === "jpg" || t === "webp");
      $("#rowDpi").hidden = !(
        imgOut && state.items.some((i) => i.kind === "pdf")
      );
      $("#rowPage").hidden = !(t === "pdf" && nImg > 0);
      $("#rowMerge").hidden = !(t === "pdf" && nImg > 1);
      $("#hint").textContent = state.items.length
        ? `${ok} di ${state.items.length} file compatibili con ${t.toUpperCase()}.`
        : "Aggiungi uno o più file per iniziare. Immagini → PNG/JPG/WebP/PDF · PDF → immagini/TXT · Testo → PDF.";
      $("#runBtn").textContent = ok > 1 ? `Converti ${ok} file` : "Converti";
    } else {
      const raster =
        document.querySelector('input[name="method"]:checked').value ===
        "raster";
      $("#rowPreset").hidden = !raster;
      $("#rowRDpi").hidden = !raster;
      $("#rowRQual").hidden = !raster;
      $("#hintReduce").textContent = raster
        ? "Ogni pagina viene trasformata in immagine JPEG e ricomposta in un nuovo PDF. Ottimo per scansioni e PDF con molte immagini."
        : "Riscrive il PDF in modo più compatto senza toccare testo e immagini. Il risparmio può essere piccolo.";
      $("#runBtn").textContent = ok > 1 ? `Riduci ${ok} PDF` : "Riduci PDF";
    }
    $("#runBtn").disabled = state.busy || ok === 0;
    $("#acceptHint").textContent = convert
      ? "Immagini (PNG, JPG, WebP, GIF, BMP, SVG), PDF, file di testo"
      : "Solo file PDF";
    $("#fileInput").accept = convert
      ? "image/*,.pdf,.txt,.md,.csv,.json,.html,.xml,.log"
      : ".pdf,application/pdf";
  }

  /* ---------- progresso e risultati ---------- */
  function setProgress(frac, label) {
    $("#progressWrap").hidden = false;
    $("#bar").style.width =
      Math.round(Math.max(0, Math.min(1, frac)) * 100) + "%";
    $("#progressLabel").textContent = label;
  }

  function clearResults() {
    state.results.forEach((r) => r.thumb && URL.revokeObjectURL(r.thumb));
    state.results = [];
    $("#results").replaceChildren();
    $("#resultsSection").hidden = true;
  }

  async function downloadFiles(files, zipName) {
    if (files.length === 1 && !$("#alwaysZip").checked)
      return download(files[0].blob, files[0].name);
    download(await makeZip(files), zipName);
  }

  function renderResults() {
    const ul = $("#results");
    ul.replaceChildren();
    for (const r of state.results) {
      const li = el("li");
      const ico = el("div", "ico");
      const first = r.files[0];
      if (first.blob.type.startsWith("image/")) {
        r.thumb = URL.createObjectURL(first.blob);
        const im = el("img");
        im.src = r.thumb;
        im.alt = "";
        ico.append(im);
      } else ico.textContent = ext(first.name).toUpperCase().slice(0, 4);

      const meta = el("div", "meta");
      meta.append(
        el(
          "div",
          "name",
          r.files.length === 1
            ? first.name
            : `${r.title} → ${r.files.length} file`,
        ),
      );
      const total = r.files.reduce((s, f) => s + f.blob.size, 0);
      if (r.before != null) {
        const sub = el("div", "sub");
        if (r.same) {
          sub.textContent = `${fmtSize(r.before)} · già ottimizzato, nessuna riduzione possibile`;
          sub.classList.add("warn");
        } else {
          sub.append(
            document.createTextNode(
              `${fmtSize(r.before)} → ${fmtSize(r.after)} `,
            ),
          );
          sub.append(
            el(
              "span",
              "saving",
              `(−${Math.round((1 - r.after / r.before) * 100)}%)`,
            ),
          );
        }
        meta.append(sub);
      } else meta.append(el("div", "sub", fmtSize(total)));

      const btn = el(
        "button",
        "dl",
        r.files.length === 1 && !$("#alwaysZip").checked
          ? "Scarica"
          : "Scarica ZIP",
      );
      btn.type = "button";
      btn.dataset.id = r.id;
      btn.addEventListener("click", () =>
        downloadFiles(r.files, `${base(r.title)}.zip`),
      );
      li.append(ico, meta, btn);
      ul.append(li);
    }
    $("#resultsSection").hidden = !state.results.length;
    const nFiles = state.results.reduce((s, r) => s + r.files.length, 0);
    $("#zipAllBtn").hidden = !(nFiles > 1);
  }

  /* ---------- esecuzione ---------- */
  async function run() {
    if (state.busy) return;
    const items = state.items.filter(applicable);
    if (!items.length) return;
    state.busy = true;
    clearResults();
    resetStatuses();
    $("#runBtn").disabled = true;
    let rid = 1;
    const reduce = state.mode === "reduce";
    const t = $("#target").value;
    const opts = {
      quality: $("#quality").value / 100,
      dpi: +$("#dpi").value,
      page: $("#pageSize").value,
      merge: $("#merge").checked,
      method: document.querySelector('input[name="method"]:checked').value,
      rdpi: +$("#rdpi").value,
      rq: $("#rquality").value / 100,
    };
    const setSt = (it, text, tone) => {
      it.status = { text, tone };
      renderListStatusOnly();
    };
    let done = 0;
    const total = items.length;
    const tick = (it, i, n) =>
      setProgress(
        (done + (n ? i / n : 0)) / total,
        `${it.file.name}${n > 1 ? ` – pagina ${i + 1}/${n}` : ""}`,
      );

    try {
      // immagini → un unico PDF
      if (!reduce && t === "pdf" && opts.merge) {
        const imgs = items.filter((i) => i.kind === "image");
        if (imgs.length > 1) {
          imgs.forEach((i) => setSt(i, "In corso…", "busy"));
          try {
            const blob = await imagesToPdf(
              imgs.map((i) => i.file),
              opts.page,
              (i, n) => setProgress(i / n, `Unisco immagine ${i + 1}/${n}`),
            );
            state.results.push({
              id: rid++,
              title: "immagini.pdf",
              files: [{ name: "immagini.pdf", blob }],
            });
            imgs.forEach((i) => setSt(i, "Fatto ✓", "ok"));
          } catch (e) {
            imgs.forEach((i) => setSt(i, "Errore: " + e.message, "err"));
          }
          done += imgs.length;
          items.splice(
            0,
            items.length,
            ...items.filter((i) => i.kind !== "image"),
          );
        }
      }

      for (const it of items) {
        setSt(it, "In corso…", "busy");
        tick(it, 0, 0);
        try {
          const step = (i, n) => tick(it, i, n);
          if (reduce) {
            const r = await reducePdf(
              it.file,
              { method: opts.method, dpi: opts.rdpi, quality: opts.rq },
              step,
            );
            state.results.push({ id: rid++, title: it.file.name, ...r });
          } else {
            let files;
            if (it.kind === "image" && t === "pdf") {
              files = [
                {
                  name: `${base(it.file.name)}.pdf`,
                  blob: await imagesToPdf([it.file], opts.page),
                },
              ];
            } else if (it.kind === "image")
              files = await imageToImage(it.file, t, opts.quality);
            else if (it.kind === "pdf" && t === "txt")
              files = await pdfToText(it.file, step);
            else if (it.kind === "pdf")
              files = await pdfToImages(
                it.file,
                t,
                opts.dpi,
                opts.quality,
                step,
              );
            else files = await textToPdf(it.file);
            state.results.push({ id: rid++, title: it.file.name, files });
          }
          setSt(it, "Fatto ✓", "ok");
        } catch (e) {
          console.error(e);
          setSt(it, "Errore: " + (e.message || e), "err");
        }
        done++;
      }
    } finally {
      state.busy = false;
      setProgress(
        1,
        state.results.length ? "Completato" : "Nessun file convertito",
      );
      renderResults();
      updateOptions();
      if (state.results.length)
        $("#resultsSection").scrollIntoView({
          behavior: "smooth",
          block: "nearest",
        });
    }
  }

  // aggiorna solo gli stati senza ricreare i nodi (evita sfarfallio durante l'elaborazione)
  function renderListStatusOnly() {
    const lis = $$("#list li");
    state.items.forEach((it, i) => {
      const sub = lis[i] && lis[i].querySelector(".meta .sub");
      if (sub && it.status) {
        sub.textContent = it.status.text;
        sub.className = "sub " + it.status.tone;
      }
    });
  }

  /* ---------- eventi ---------- */
  $$(".tab").forEach((b) =>
    b.addEventListener("click", () => {
      if (state.busy) return;
      state.mode = b.dataset.mode;
      $$(".tab").forEach((x) =>
        x.setAttribute("aria-selected", String(x === b)),
      );
      clearResults();
      $("#progressWrap").hidden = true;
      resetStatuses();
      renderList();
    }),
  );

  const input = $("#fileInput");
  input.addEventListener("change", () => {
    addFiles(input.files);
    input.value = "";
  });

  const drop = $("#drop");
  ["dragenter", "dragover"].forEach((ev) =>
    drop.addEventListener(ev, (e) => {
      e.preventDefault();
      drop.classList.add("over");
    }),
  );
  ["dragleave", "drop"].forEach((ev) =>
    drop.addEventListener(ev, (e) => {
      e.preventDefault();
      drop.classList.remove("over");
    }),
  );
  drop.addEventListener("drop", (e) => addFiles(e.dataTransfer.files));
  // evita che il browser apra il file se rilasciato fuori dalla zona
  ["dragover", "drop"].forEach((ev) =>
    window.addEventListener(ev, (e) => e.preventDefault()),
  );
  window.addEventListener("paste", (e) => {
    if (e.clipboardData && e.clipboardData.files.length)
      addFiles(e.clipboardData.files);
  });

  $("#clearBtn").addEventListener("click", () => {
    if (state.busy) return;
    state.items = [];
    clearResults();
    $("#progressWrap").hidden = true;
    renderList();
  });
  $("#runBtn").addEventListener("click", run);

  $("#target").addEventListener("change", () => {
    resetStatuses();
    renderList();
  });
  $$('input[name="method"]').forEach((r) =>
    r.addEventListener("change", updateOptions),
  );

  const bindRange = (id, out) =>
    $(id).addEventListener("input", () => {
      $(out).textContent = $(id).value;
    });
  bindRange("#quality", "#qualityVal");
  bindRange("#rdpi", "#rdpiVal");
  bindRange("#rquality", "#rqualityVal");

  const PRESETS = { light: [150, 75], medium: [110, 60], strong: [72, 45] };
  $("#preset").addEventListener("change", () => {
    const p = PRESETS[$("#preset").value];
    if (!p) return;
    $("#rdpi").value = p[0];
    $("#rdpiVal").textContent = p[0];
    $("#rquality").value = p[1];
    $("#rqualityVal").textContent = p[1];
  });
  ["#rdpi", "#rquality"].forEach((id) =>
    $(id).addEventListener("input", () => {
      $("#preset").value = "custom";
    }),
  );

  $("#alwaysZip").addEventListener("change", renderResults);
  $("#zipAllBtn").addEventListener("click", async () => {
    const all = state.results.flatMap((r) => r.files);
    download(await makeZip(all), "file-convertiti.zip");
  });

  renderList();
})();
