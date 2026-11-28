// ============================================================
// universal-lang.js — conteggio righe e funzioni per OGNI linguaggio
// Sostituisce countLines() e aggiunge un fallback a parseFunctions().
// ============================================================

// Famiglie di sintassi dei commenti: line = marcatori di riga, block = [apre, chiude]
const CS = {
  c: { line: ["//"], block: [["/*", "*/"]] },
  hash: { line: ["#"], block: [] },
  py: {
    line: ["#"],
    block: [
      ['"""', '"""'],
      ["'''", "'''"],
    ],
  },
  dash: {
    line: ["--"],
    block: [
      ["--[[", "]]"],
      ["{-", "-}"],
    ],
  },
  sql: { line: ["--"], block: [["/*", "*/"]] },
  html: { line: [], block: [["<!--", "-->"]] },
  pct: { line: ["%"], block: [] },
  semi: { line: [";"], block: [] },
  bas: { line: ["'", "REM "], block: [] },
  ml: { line: [], block: [["(*", "*)"]] },
  ruby: { line: ["#"], block: [["=begin", "=end"]] },
  perl: { line: ["#"], block: [["=pod", "=cut"]] },
  lisp: { line: [";"], block: [["#|", "|#"]] },
  fort: { line: ["!"], block: [] },
  bat: { line: ["REM ", "::"], block: [] },
  tex: { line: ["%"], block: [] },
  none: { line: [], block: [] },
};

// estensione → famiglia (le estensioni non elencate usano il fallback "auto")
const EXT_SYNTAX = {};
const addExt = (fam, list) =>
  list.split(" ").forEach((e) => (EXT_SYNTAX[e] = CS[fam]));
addExt(
  "c",
  "js jsx mjs cjs ts tsx mts cts java kt kts scala sc groovy gradle c h cc cpp cxx hh hpp hxx cu cuh ino cs fs go rs swift dart php m mm sol zig d v odin proto glsl hlsl wgsl css scss less styl jsonc json5 gd apex cls trigger vue svelte as hx tf hcl cr nim mojo gleam",
);
addExt("py", "py pyw pyi pyx rpy");
addExt(
  "hash",
  "sh bash zsh fish ksh csh yml yaml toml ini conf cfg properties dockerfile makefile mk cmake r R jl ex exs cr nim pl pm tcl ps1 psm1 awk sed rkt",
);
addExt("ruby", "rb rake gemspec ru");
addExt("perl", "pl pm pod");
addExt("dash", "lua luau hs lhs elm purs");
addExt("sql", "sql psql plsql tsql ada adb ads vhd vhdl");
addExt("html", "html htm xml svg xhtml md markdown vue");
addExt("pct", "erl hrl tex sty mat");
addExt("ml", "ml mli sml pas pp dpr applescript");
addExt("lisp", "lisp lsp el clj cljs cljc edn scm ss asm s nasm ini");
addExt("fort", "f f90 f95 f03 f08 for ftn");
addExt("bas", "vb vbs vba bas");
addExt("bat", "bat cmd");
addExt("none", "json csv tsv txt lock");

function getSyntax(fileName) {
  const base = (fileName || "").split("/").pop().toLowerCase();
  if (base === "dockerfile" || base === "makefile") return CS.hash;
  const ext = base.includes(".") ? base.split(".").pop() : "";
  return EXT_SYNTAX[ext] || null; // null → rilevamento automatico
}

// Fallback per estensioni sconosciute: indovina dalla sintassi più frequente
function guessSyntax(lines) {
  const sample = lines.slice(0, 300).map((l) => l.trim());
  const n = (p) => sample.filter((l) => l.startsWith(p)).length;
  const scores = [
    [CS.c, n("//") + n("/*") + n("*")],
    [CS.hash, n("#")],
    [CS.dash, n("--")],
    [CS.pct, n("%")],
    [CS.semi, n(";")],
  ].sort((a, b) => b[1] - a[1]);
  return scores[0][1] > 0 ? scores[0][0] : CS.none;
}

/**
 * Conta le righe rispettando i filtri UI (vuote / commenti).
 * @param {string} content testo
 * @param {string} [fileName] nome file per scegliere la sintassi giusta
 */
function countLines(content, fileName) {
  const exEmpty = escludiVuote.checked;
  const exComments = escludiCommenti.checked;
  const lines = content.split("\n");
  if (!exComments) {
    return exEmpty ? lines.filter((l) => l.trim() !== "").length : lines.length;
  }

  const syn = getSyntax(fileName) || guessSyntax(lines);
  let count = 0;
  let closer = null; // chiusura del blocco commento aperto

  for (const raw of lines) {
    let t = raw.trim();

    // dentro un blocco commento
    if (closer) {
      const i = t.indexOf(closer);
      if (i === -1) continue;
      t = t.slice(i + closer.length).trim();
      closer = null;
    }

    // rimuove blocchi che iniziano e finiscono sulla stessa riga / apre blocchi multilinea
    let guard = 0;
    while (guard++ < 20) {
      let hit = null;
      for (const [o, c] of syn.block) {
        const i = t.indexOf(o);
        if (i !== -1 && (!hit || i < hit.i)) hit = { i, o, c };
      }
      if (!hit) break;
      // un marcatore di riga prima del blocco annulla il blocco
      const lineIdx = Math.min(
        ...syn.line.map((m) => (t.indexOf(m) + 1 || Infinity) - 1),
      );
      if (lineIdx < hit.i) break;
      const end = t.indexOf(hit.c, hit.i + hit.o.length);
      if (end === -1) {
        t = t.slice(0, hit.i).trim();
        closer = hit.c;
        break;
      }
      t = (t.slice(0, hit.i) + " " + t.slice(end + hit.c.length)).trim();
    }

    if (t && syn.line.some((m) => t.startsWith(m))) t = "";
    if (t === "" && (exEmpty || raw.trim() !== "")) {
      // riga di solo commento → esclusa; riga vuota → esclusa solo se richiesto
      if (raw.trim() !== "" || exEmpty) continue;
    }
    count++;
  }
  return count;
}

/**
 * Parser funzioni generico: usato quando il linguaggio non ha un parser dedicato.
 * Riconosce le parole chiave di definizione più comuni (function, def, fn, func, sub, proc…)
 * e la forma C-like "tipo nome(args) {".
 */
function parseFunctionsGeneric(lines) {
  const out = [];
  const kw =
    /^\s*(?:(?:public|private|protected|static|async|export|pub|final|override|inline|extern|const)\s+)*(?:function|def|defun|defn|fn|func|fun|sub|proc|procedure|method|lambda|let rec|define)\s+\*?([A-Za-z_][\w$?!.:-]*)/;
  const cLike =
    /^\s*(?:[A-Za-z_][\w<>\[\]*&:,\s]*?\s+)+\**([A-Za-z_]\w*)\s*\([^;{}]*\)?\s*(?:const\s*)?(?:\{|$)/;
  const skip = new Set([
    "if",
    "for",
    "while",
    "switch",
    "catch",
    "else",
    "return",
    "sizeof",
    "when",
    "elif",
  ]);

  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(kw) || lines[i].match(cLike);
    if (!m || skip.has(m[1])) continue;
    const indent = lines[i].match(/^\s*/)[0].length;
    let end = i;
    let depth = 0;
    let opened = false;
    for (let j = i; j < lines.length; j++) {
      for (const ch of lines[j]) {
        if (ch === "{") {
          depth++;
          opened = true;
        } else if (ch === "}") depth--;
      }
      end = j;
      if (opened && depth <= 0) break;
      if (
        !opened &&
        j > i &&
        lines[j].trim() &&
        lines[j].match(/^\s*/)[0].length <= indent &&
        !/^\s*(end|\))/.test(lines[j])
      ) {
        end = j - 1;
        break;
      }
      if (j - i > 400) break;
    }
    out.push({
      name: m[1],
      kind: "function",
      startLine: i + 1,
      endLine: end + 1,
      lines: end - i + 1,
    });
    i = Math.max(i, end);
  }
  return out;
}

// Aggancia il fallback a parseFunctions senza toccare il parser originale
(function patchParser() {
  if (typeof parseFunctions !== "function") return;
  const original = parseFunctions;
  const skipExt = new Set([
    "json",
    "md",
    "txt",
    "csv",
    "html",
    "css",
    "xml",
    "yml",
    "yaml",
    "lock",
    "svg",
  ]);
  globalThis.parseFunctions = function (content, filename) {
    const res = original(content, filename);
    if (res && res.length) return res;
    const ext = filename.split(".").pop().toLowerCase();
    if (skipExt.has(ext)) return res || [];
    try {
      return parseFunctionsGeneric(content.split("\n"));
    } catch {
      return res || [];
    }
  };
})();
