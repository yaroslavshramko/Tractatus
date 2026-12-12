const tractatusGerman = Object.create(null);
const commentaryTitles = new Map();
function commentaryKey(number, index = 0) { return String(number) + ":" + String(index); }
function renderCommentaryTitle(panel, number, index) {
  const title = commentaryTitles.get(commentaryKey(number, index));
  if (!title) return;
  const heading = document.createElement("h2");
  heading.className = "proposition-comment-title";
  heading.innerHTML = title;
  const first = panel.firstElementChild;
  if (first && /^(P|H[1-6])$/.test(first.tagName) && first.textContent.trim() === heading.textContent.trim()) first.remove();
  panel.prepend(heading);
}
function propositionElement(item) {
  const wrapper = document.createElement("div");
  wrapper.className = "proposition";
  wrapper.dataset.number = item.number;

  if (/^\d+\.0[1-9]$/.test(item.number)) wrapper.classList.add("tractatus-secondary-direct");
  if (/^\d+\.00[1-9]$/.test(item.number)) wrapper.classList.add("tractatus-tertiary-direct");

  if (Object.prototype.hasOwnProperty.call(tractatusGerman, item.number)) wrapper.dataset.hasGerman = "true";
  const row = document.createElement("div");
  row.className = "proposition-row";

  const hasChildren = Array.isArray(item.children) && item.children.length > 0;
  if (hasChildren) {
    row.classList.add("expandable");
    row.setAttribute("role", "button");
    row.setAttribute("tabindex", "0");
    row.setAttribute("aria-expanded", "false");
  }

  const number = document.createElement("span");
  number.className = "number";
  number.textContent = item.number;

  const text = document.createElement("span");
  text.className = "text";
  text.innerHTML = String(item.text ?? "");


  function addInfoButton(kind, label, content, commentIndex = 0) {
    const button = document.createElement("button");
    button.className = kind === "note" ? "comment-button note-button" : "comment-button";
    button.textContent = kind === "note" ? "i" : "К";
    button.title = label;
    button.setAttribute("aria-label", `${label} до положення ${item.number}`);
    if (kind === "note" && item.number === "4.1272") {
      const alephSubscript = [...text.querySelectorAll("sub")].find(el => el.previousSibling && el.previousSibling.textContent.endsWith("ℵ") && el.textContent === "0");
      if (alephSubscript) {
        alephSubscript.after(button);
      } else {
        text.appendChild(button);
      }
    } else if (kind === "note" && item.number === "4.0031") {
      const first = text.firstChild;
      const marker = "(Щоправда, не в сенсі Маутнера.)";
      const pos = first && first.nodeType === Node.TEXT_NODE ? first.textContent.indexOf(marker) : -1;
      if (pos !== -1) {
        const rest = first.splitText(pos + marker.length);
        text.insertBefore(button, rest);
      } else {
        text.appendChild(button);
      }
    } else if (kind === "note" && item.number === "5.535") {
      const walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
      let node;
      let placed = false;
      while ((node = walker.nextNode())) {
        const match = "«Axiom of Infinity»,";
        const pos = node.textContent.indexOf(match);
        if (pos !== -1) {
          const rest = node.splitText(pos + match.length);
          text.insertBefore(button, rest);
          placed = true;
          break;
        }
      }
      if (!placed) text.appendChild(button);
    } else if (kind === "note" && item.number === "6.1232") {
      const walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
      let node;
      let placed = false;
      while ((node = walker.nextNode())) {
        const match = "«Axiom of Reducibility»,";
        const pos = node.textContent.indexOf(match);
        if (pos !== -1) {
          const rest = node.splitText(pos + match.length);
          text.insertBefore(button, rest);
          placed = true;
          break;
        }
      }
      if (!placed) text.appendChild(button);
    } else if (kind === "note" && item.number === "5.451") {
      const walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
      let node;
      let placed = false;
      while ((node = walker.nextNode())) {
        const match = "mutatis mutandis,";
        const pos = node.textContent.indexOf(match);
        if (pos !== -1) {
          const rest = node.splitText(pos + match.length);
          text.insertBefore(button, rest);
          placed = true;
          break;
        }
      }
      if (!placed) text.appendChild(button);
    } else {
      text.appendChild(document.createTextNode(" "));
      text.appendChild(button);
    }
    const panel = document.createElement("div");
    panel.className = kind === "note" ? "comment note" : "comment";
    panel.innerHTML = content;
    if (kind === "comment") {
      panel.dataset.commentIndex = String(commentIndex);
      renderCommentaryTitle(panel, item.number, commentIndex);
    }
    wrapper.appendChild(panel);
    button.addEventListener("click", event => { event.stopPropagation(); panel.classList.toggle("visible"); });
  }

  if (item.number === "4.0031" && !item.note) item.note = "Фріц Маутнер (1849–1923) — філософ, письменник і журналіст, автор тритомної праці <em>Beiträge zu einer Kritik der Sprache</em> («Нариси до критики мови», 1901–1902), у якій розвинув скептичну концепцію критики мови (<em>Sprachkritik</em>).";
  if (item.note) addInfoButton("note", "Примітка перекладача", item.note);
  if (Array.isArray(item.comments) && item.comments.length) {
    item.comments.forEach((comment, index) => {
      const content = typeof comment === "string" ? comment : comment?.text;
      const hidden = typeof comment === "object" && comment !== null && comment.hidden === true;
      if (!hidden && typeof content === "string" && content.trim()) {
        addInfoButton("comment", `Коментар ${index + 1}`, content, index);
      }
    });
  } else if (item.comment && item.comment_hidden !== true) {
    addInfoButton("comment", "Коментар", item.comment);
  }

  const controls = document.createElement("span");
  if (hasChildren) {
    const chevron = document.createElement("span");
    chevron.className = "chevron";
    chevron.textContent = "▶";
    chevron.setAttribute("aria-hidden", "true");
    controls.appendChild(chevron);
  }
  const germanText = document.createElement("span");
  germanText.className = "german-text";
  germanText.lang = "de";
  germanText.innerHTML = (tractatusGerman[item.number] ?? "").replace(/<br\s*\/?>(?:\s*<br\s*\/?>)+/gi, '<span class="paragraph-gap"></span>');
  if (item.number === "1") germanText.append("*");
  if (item.number === "1.11") {
    const emphasized = document.createElement("em");
    emphasized.textContent = "alle";
    germanText.replaceChildren(
      document.createTextNode("Die Welt ist durch die Tatsachen bestimmt und dadurch, dass es "),
      emphasized,
      document.createTextNode(" Tatsachen sind.")
    );
  }
  row.append(number, text, germanText, controls);
  // Align corresponding paragraphs for every proposition with matching counts.
  if (Object.prototype.hasOwnProperty.call(tractatusGerman, item.number)) {
    const separator = /<br\s*\/?>(?:\s*<br\s*\/?>)+/gi;
    const uk = text.innerHTML.split(separator);
    const de = String(tractatusGerman[item.number] ?? "").split(separator);
    if (uk.length === de.length) {
      const aligned = document.createElement("div");
      aligned.className = "aligned-paragraphs";
      for (let i = 0; i < uk.length; i++) {
        const left = document.createElement("div");
        left.className = "aligned-uk";
        left.innerHTML = uk[i];
        const right = document.createElement("div");
        right.className = "aligned-de";
        right.lang = "de";
        right.innerHTML = de[i];
        aligned.append(left, right);
      }
      // Preserve interactive translator notes and comments in the aligned view.
      const originalButtons = [...text.querySelectorAll("button.comment-button")];
      const alignedButtons = [...aligned.querySelectorAll(".aligned-uk button.comment-button")];
      alignedButtons.forEach((button, index) => {
        const original = originalButtons[index];
        if (original) button.addEventListener("click", event => {
          event.stopPropagation();
          original.click();
        });
      });
      row.appendChild(aligned);
      wrapper.classList.add("has-aligned-paragraphs");
    }
  }

  wrapper.insertBefore(row, wrapper.firstChild);

  if (hasChildren) {
    const children = document.createElement("div");
    children.className = "children";
    item.children.forEach(child => children.appendChild(propositionElement(child)));
    wrapper.appendChild(children);
    const toggle = () => {
      const open = wrapper.classList.toggle("open");
      row.setAttribute("aria-expanded", String(open));
      if (!open) {
        wrapper.querySelectorAll(".proposition.open").forEach(descendant => {
          descendant.classList.remove("open");
          descendant.querySelector(":scope > .proposition-row")?.setAttribute("aria-expanded", "false");
        });
        const sectionIcon = wrapper.querySelector(".section-commentary-icon");
        if (sectionIcon) {
          const controlled = document.getElementById(sectionIcon.getAttribute("aria-controls"));
          if (controlled) {
            controlled.hidden = true;
            controlled.querySelector(".section-commentary-toggle")?.setAttribute("aria-expanded", "false");
            const body = controlled.querySelector(".section-commentary-content");
            if (body) body.hidden = true;
          }
          sectionIcon.setAttribute("aria-expanded", "false");
        }
        const sectionComment = wrapper.nextElementSibling;
        if (sectionComment?.classList.contains("section-commentary")) {
          sectionComment.hidden = true;
          wrapper.querySelector(".section-commentary-icon")?.setAttribute("aria-expanded", "false");
          sectionComment.querySelector(".section-commentary-toggle")?.setAttribute("aria-expanded", "false");
          const content = sectionComment.querySelector(".section-commentary-content");
          if (content) content.hidden = true;
        }
      }
    };
    row.addEventListener("click", toggle);
    row.addEventListener("keydown", event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); toggle(); } });
  }
  return wrapper;
}

async function fetchJson(path) { const response = await fetch(`${path}?v=${Date.now()}`, { cache: "no-store" }); if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`); return response.json(); }
async function fetchBranch(path) { const response = await fetch(`${path}?v=${Date.now()}`, { cache: "no-store" }); if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`); const source = await response.text(); try { return JSON.parse(source); } catch (jsonError) { return Function(`"use strict"; return (${source});`)(); } }
async function loadTractatus() {
  const tree = document.getElementById("tractatus-tree");
  try {
    const germanFiles = [1, 2, 3, 4, 5, 6, 7].map(number => `data/tractatus${number}_de.json`);
    const germanBranches = await Promise.all(germanFiles.map(path => fetchJson(path)));
    for (const branch of germanBranches) Object.assign(tractatusGerman, branch);
    const tractatus = await Promise.all([fetchJson("data/tractatus1.json"), fetchJson("data/tractatus2.json")]);
    const branchFiles = [["3","data/tractatus3.json"],["4","data/tractatus4.json"],["5","data/tractatus5.json"],["6","data/tractatus6.json"],["7","data/tractatus7.json"]];
    for (const [number,path] of branchFiles) { try { const branch=await fetchBranch(path); const branchIndex=tractatus.findIndex(item=>item.number===number); if(branchIndex!==-1) tractatus[branchIndex]=branch; else tractatus.push(branch); } catch(error) { console.error(`Не вдалося завантажити ${path}:`,error); } }
    try {
      const entries = await fetchJson("data/comments-index.json");
      if (Array.isArray(entries)) entries.forEach(entry => {
        if (typeof entry.title === "string" && entry.title.trim()) commentaryTitles.set(commentaryKey(entry.number, entry.commentIndex ?? 0), entry.title);
      });
    } catch (error) { console.error("Не вдалося завантажити заголовки коментарів:", error); }
    tractatus.sort((a,b)=>Number(a.number)-Number(b.number)); tree.replaceChildren(); tractatus.forEach(item=>tree.appendChild(propositionElement(item)));
    try {
      const sectionComments = await fetchJson("data/section-commentaries.json");
      if (Array.isArray(sectionComments)) {
        sectionComments.forEach(entry => {
          const chapter = [...tree.children].find(node => node.dataset.number === String(entry.section));
          if (!chapter) return;
          const block = document.createElement("section");
          block.className = "section-commentary";
          block.id = "commentary-" + entry.section;
          block.dataset.section = String(entry.section);
          block.dataset.range = entry.range || "";
          const toggle = document.createElement("button");
          toggle.type = "button";
          toggle.className = "section-commentary-toggle";
          toggle.setAttribute("aria-expanded", "false");
          const headingLabel = document.createElement("span");
          headingLabel.className = "section-commentary-label";
          headingLabel.textContent = "Коментар до розділу " + entry.section;
          const headingTitle = document.createElement("span");
          headingTitle.className = "section-commentary-title";
          headingTitle.textContent = entry.title || "";
          toggle.append(headingLabel, headingTitle);
          const content = document.createElement("div");
          content.className = "section-commentary-content";
          content.hidden = true;
          content.id = "commentary-content-" + entry.section;
          toggle.setAttribute("aria-controls", content.id);
          const body = document.createElement("div");
          body.className = "section-commentary-body";
          body.innerHTML = entry.content || "";
          content.appendChild(body);
          toggle.addEventListener("click", () => {
            const expanded = toggle.getAttribute("aria-expanded") === "true";
            toggle.setAttribute("aria-expanded", String(!expanded));
            content.hidden = expanded;
          });
          block.append(toggle, content);
          block.hidden = true;
          const iconButton = document.createElement("button");
          iconButton.type = "button";
          iconButton.className = "section-commentary-icon";
          iconButton.title = "Філософський коментар до розділу " + entry.section;
          iconButton.setAttribute("aria-label", iconButton.title);
          iconButton.setAttribute("aria-expanded", "false");
          iconButton.setAttribute("aria-controls", block.id);
          iconButton.innerHTML = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 7c-2.7-1.7-5.7-2-9-1.4v13c3.3-.6 6.3-.3 9 1.4 2.7-1.7 5.7-2 9-1.4v-13c-3.3-.6-6.3-.3-9 1.4Z"/><path d="M12 7v13"/></svg>';
          iconButton.addEventListener("click", event => {
            event.stopPropagation();
            const reveal = block.hidden;
            block.hidden = !reveal;
            iconButton.setAttribute("aria-expanded", String(reveal));
            if (!reveal) {
              toggle.setAttribute("aria-expanded", "false");
              content.hidden = true;
            }
          });
          const lastBranch = [...chapter.querySelectorAll(".proposition")].find(node => node.dataset.number === (entry.range || "").split("–").at(-1));
          const iconContainer = lastBranch?.parentElement;
          if (iconContainer?.classList.contains("children")) iconContainer.appendChild(iconButton);
          else chapter.appendChild(iconButton);
          chapter.after(block);
        });
      }
    } catch (error) { console.error("Не вдалося завантажити філософські коментарі:", error); }
    if (window.MathJax?.typesetPromise) await window.MathJax.typesetPromise([tree]);
  } catch(error) { console.error("Не вдалося завантажити основний текст Трактату:",error); tree.textContent="Не вдалося завантажити текст. Будь ласка, оновіть сторінку."; }
}
window.tractatusReady = loadTractatus();
// General commentaries are attached to the author's note, outside the proposition tree.
window.generalCommentariesReady = fetchJson("data/general-commentaries.json");
const generalCommentaryBlocks = new Map();
const generalCommentariesMounted = window.generalCommentariesReady.then(entries => {
  const note = document.querySelector("#tractatus > .author-note");
  if (!note || !Array.isArray(entries)) return;
  const container = document.createElement("div");
  container.className = "general-commentaries";
  note.after(container);
  entries.forEach(entry => {
    const block = document.createElement("section");
    block.className = "section-commentary general-commentary";
    block.id = "general-commentary-" + entry.id;
    block.hidden = true;
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "section-commentary-toggle";
    toggle.setAttribute("aria-expanded", "false");
    const heading = document.createElement("span");
    heading.className = "section-commentary-title";
    heading.textContent = entry.title;
    toggle.appendChild(heading);
    const content = document.createElement("div");
    content.className = "section-commentary-content";
    content.id = block.id + "-content";
    content.hidden = true;
    toggle.setAttribute("aria-controls", content.id);
    const body = document.createElement("div");
    body.className = "section-commentary-body";
    body.innerHTML = entry.content;
    content.appendChild(body);
    block.append(toggle, content);
    const icon = document.createElement("button");
    icon.type = "button";
    icon.className = "general-commentary-icon";
    icon.title = "Загальний коментар";
    icon.setAttribute("aria-label", "Загальний коментар");
    icon.setAttribute("aria-expanded", "false");
    icon.setAttribute("aria-controls", block.id);
    icon.innerHTML = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4v14h5M4 11h5M4 4h5M12 4h8M12 11h8M12 18h8"/></svg>';
    const setContent = open => {
      toggle.setAttribute("aria-expanded", String(open));
      content.hidden = !open;
    };
    const setBlock = open => {
      block.hidden = !open;
      icon.setAttribute("aria-expanded", String(open));
      if (!open) setContent(false);
    };
    icon.addEventListener("click", () => setBlock(block.hidden));
    toggle.addEventListener("click", () => setContent(content.hidden));
    container.append(icon, block);
    generalCommentaryBlocks.set(entry.id, {block, setBlock, setContent});
  });
}).catch(error => console.error("Не вдалося завантажити загальні коментарі:", error));
window.openGeneralCommentary = async function (id) {
  await generalCommentariesMounted;
  await window.tractatusReady;
  const entry = generalCommentaryBlocks.get(id);
  if (!entry) return false;
  showSection("tractatus");
  if (document.body.classList.contains("language-mode-de")) document.querySelector('.language-button[data-language="uk"]')?.click();
  entry.setBlock(true);
  entry.setContent(true);
  history.replaceState(null, "", "#" + entry.block.id);
  requestAnimationFrame(() => requestAnimationFrame(() => entry.block.scrollIntoView({behavior: "smooth", block: "start"})));
  return true;
};
generalCommentariesMounted.then(() => {
  const match = location.hash.match(/^#general-commentary-([a-z0-9-]+)$/);
  if (!match) return;
  const navigation = performance.getEntriesByType("navigation")[0];
  if (navigation?.type === "reload") {
    history.replaceState(null, "", "#tractatus");
    return;
  }
  window.openGeneralCommentary(match[1]);
});

window.openSectionCommentary = async function (section) {
  await window.tractatusReady;
  const block = document.getElementById("commentary-" + section);
  if (!block) return false;
  showSection("tractatus");
  const chapter = [...document.querySelectorAll("#tractatus-tree > .proposition")].find(node => node.dataset.number === String(section));
  if (chapter) {
    const openNode = node => {
      if (!node) return;
      node.classList.add("open");
      node.querySelector(":scope > .proposition-row")?.setAttribute("aria-expanded", "true");
    };
    openNode(chapter);
    // Open the path to the final proposition in this chapter's commentary range.
    const lastNumber = block.dataset.range?.split("–").at(-1);
    const target = [...chapter.querySelectorAll(".proposition")]
      .find(node => node.dataset.number === lastNumber);
    if (target) {
      let node = target;
      while (node && node !== chapter) {
        if (node.classList.contains("proposition")) openNode(node);
        node = node.parentElement;
      }
    } else {
      let last = chapter.querySelector(".children > .proposition:last-child");
      while (last) {
        openNode(last);
        last = last.querySelector(":scope > .children > .proposition:last-child");
      }
    }
  }
  if (document.body.classList.contains("language-mode-de")) document.querySelector('.language-button[data-language="uk"]')?.click();
  block.hidden = false;
  chapter?.querySelector(".section-commentary-icon")?.setAttribute("aria-expanded", "true");
  const toggle = block.querySelector(".section-commentary-toggle");
  const content = block.querySelector(".section-commentary-content");
  if (toggle && content) { toggle.setAttribute("aria-expanded", "true"); content.hidden = false; }
  history.replaceState(null, "", "#commentary-" + section);
  requestAnimationFrame(() => requestAnimationFrame(() => block.scrollIntoView({ behavior: "smooth", block: "start" })));
  return true;
};
window.tractatusReady.then(() => {
  const match = location.hash.match(/^#commentary-([1-7])$/);
  if (!match) return;
  const navigation = performance.getEntriesByType("navigation")[0];
  if (navigation?.type === "reload") {
    history.replaceState(null, "", "#tractatus");
    return;
  }
  window.openSectionCommentary(match[1]);
});

const prefaceToggle=document.getElementById("preface-toggle"); const prefaceText=document.getElementById("preface-text"); prefaceToggle.addEventListener("click",()=>{const open=prefaceToggle.getAttribute("aria-expanded")==="true";prefaceToggle.setAttribute("aria-expanded",String(!open));prefaceText.hidden=open;prefaceToggle.classList.toggle("open",!open);});
const navLinks=document.querySelectorAll(".nav-link"); const sections=document.querySelectorAll(".page-section"); function showSection(id){sections.forEach(section=>section.classList.toggle("active-section",section.id===id));navLinks.forEach(link=>link.classList.toggle("active",link.dataset.section===id));history.replaceState(null,"",`#${id}`);window.scrollTo({top:0,behavior:"smooth"});} navLinks.forEach(link=>link.addEventListener("click",()=>showSection(link.dataset.section))); const initialSection=location.hash.replace("#",""); if([...sections].some(section=>section.id===initialSection))showSection(initialSection);

// Open an indexed commentary, including those nested in collapsed branches.
window.openIndexedComment = async function (number, commentIndex = 0) {
  await window.tractatusReady;
  const tree = document.getElementById("tractatus-tree");
  const proposition = [...tree.querySelectorAll(".proposition")].find(element =>
    element.dataset.number === String(number)
  );
  if (!proposition) return false;
  const panel = [...proposition.children].find(element =>
    element.classList.contains("comment") &&
    !element.classList.contains("note") &&
    element.dataset.commentIndex === String(commentIndex)
  );
  if (!panel) return false;

  if (document.body.classList.contains("language-mode-de")) {
    document.querySelector(".language-button[data-language=\"uk\"]")?.click();
  }
  showSection("tractatus");
  let parent = proposition.parentElement?.closest(".proposition");
  while (parent) {
    parent.classList.add("open");
    parent.querySelector(":scope > .proposition-row")?.setAttribute("aria-expanded", "true");
    parent = parent.parentElement?.closest(".proposition");
  }
  panel.classList.add("visible");
  requestAnimationFrame(() => requestAnimationFrame(() => {
    panel.scrollIntoView({ behavior: "smooth", block: "start" });
  }));
  return true;
};

// The original Ukrainian text remains the default. German is currently available for proposition 1 only.
(function () {
  const buttons = [...document.querySelectorAll(".language-button")];
  buttons.forEach(button => button.addEventListener("click", () => {
    const mode = button.dataset.language;
    document.body.classList.remove("language-mode-de", "language-mode-both");
    if (mode !== "uk") document.body.classList.add("language-mode-" + mode);
    buttons.forEach(other => {
      const active = other === button;
      other.classList.toggle("active", active);
      other.setAttribute("aria-pressed", String(active));
    });
  }));
})();

/* Parallel German preface; Ukrainian paragraphs are preserved verbatim. */
(function () {
  const container = document.getElementById("preface-text");
  const paragraphs = [...container.querySelectorAll(":scope > p")];
  const originals = paragraphs.filter(p => !p.classList.contains("preface-place-date"));
  const translations = ["Dieses Buch wird vielleicht nur der verstehen, der die Gedanken, die darin ausgedrückt sind – oder doch ähnliche Gedanken – schon selbst einmal gedacht hat. – Es ist also kein Lehrbuch. – Sein Zweck wäre erreicht, wenn es Einem, der es mit Verständnis liest Vergnügen bereitete.","Das Buch behandelt die philosophischen Probleme und zeigt – wie ich glaube – dass die Fragestellung dieser Probleme auf dem Mißverständnis der Logik unserer Sprache beruht. Man könnte den ganzen Sinn des Buches etwa in die Worte fassen: Was sich überhaupt sagen lässt, lässt sich klar sagen; und wovon man nicht reden kann, darüber muss man schweigen.","Das Buch will also dem Denken eine Grenze ziehen, oder vielmehr – nicht dem Denken, sondern dem Ausdruck der Gedanken: Denn um dem Denken eine Grenze zu ziehen, müssten wir beide Seiten dieser Grenze denken können (wir müssten also denken können, was sich nicht denken lässt).","Die Grenze wird also nur in der Sprache gezogen werden können und was jenseits der Grenze liegt, wird einfach Unsinn sein.","Wieweit meine Bestrebungen mit denen anderer Philosophen zusammenfallen, will ich nicht beurteilen. Ja, was ich hier geschrieben habe macht im Einzelnen überhaupt nicht den Anspruch auf Neuheit; und darum gebe ich auch keine Quellen an, weil es mir gleichgültig ist, ob das was ich gedacht habe, vor mir schon ein anderer gedacht hat.","Nur das will ich erwähnen, dass ich den großartigen Werken Freges und den Arbeiten meines Freundes Herrn Bertrand Russell einen großen Teil der Anregung zu meinen Gedanken schulde.","Wenn diese Arbeit einen Wert hat, so besteht er in Zweierlei. Erstens darin, dass in ihr Gedanken ausgedrückt sind, und dieser Wert wird umso größer sein, je besser die Gedanken ausgedrückt sind. Je mehr der Nagel auf den Kopf getroffen ist. – Hier bin ich mir bewusst, weit hinter dem Möglichen zurückgeblieben zu sein. Einfach darum, weil meine Kraft zur Bewältigung der Aufgabe zu gering ist. – Mögen andere kommen und es besser machen.","Dagegen scheint mir die Wahrheit der hier mitgeteilten Gedanken unantastbar und definitiv. Ich bin also der Meinung, die Probleme im Wesentlichen endgültig gelöst zu haben. Und wenn ich mich hierin nicht irre, so besteht nun der Wert dieser Arbeit zweitens darin, dass sie zeigt, wie wenig damit getan ist, dass diese Probleme gelöst sind."];
  if (originals.length !== translations.length) {
    console.error("Preface paragraph count mismatch");
    return;
  }
  originals.forEach((uk, index) => {
    const pair = document.createElement("div");
    pair.className = "preface-pair";
    const de = document.createElement("p");
    de.className = "preface-german";
    de.lang = "de";
    if (index === 7) {
      const full = translations[index];
      const marker = "Wahrheit";
      const position = full.indexOf(marker);
      de.append(document.createTextNode(full.slice(0, position)));
      const italic = document.createElement("em");
      italic.textContent = marker;
      de.append(italic, document.createTextNode(full.slice(position + marker.length)));
    } else {
      de.textContent = translations[index];
    }
    uk.classList.add("preface-ukrainian");
    uk.before(pair);
    pair.append(uk, de);
  });
  const date = container.querySelector(".preface-place-date");
  if (date) {
    const signature = document.createElement("div");
    signature.className = "preface-pair preface-initials-pair";
    const ukInitials = document.createElement("p");
    ukInitials.className = "preface-ukrainian";
    ukInitials.textContent = "Л.В.";
    const deInitials = document.createElement("p");
    deInitials.className = "preface-german";
    deInitials.lang = "de";
    deInitials.textContent = "L. W.";
    signature.append(ukInitials, deInitials);
    date.before(signature);
    const pair = document.createElement("div");
    pair.className = "preface-pair preface-signature-pair";
    date.before(pair);
    const germanDate = document.createElement("p");
    germanDate.className = "preface-german preface-place-date";
    germanDate.lang = "de";
    germanDate.textContent = "Wien, 1918";
    pair.append(date, germanDate);
  }
  const label = document.querySelector("#preface-toggle > span:first-child");
  document.querySelectorAll(".language-button").forEach(button => {
    button.addEventListener("click", () => {
      label.textContent = button.dataset.language === "de" ? "Vorwort" :
        button.dataset.language === "both" ? "Передмова / Vorwort" : "Передмова";
    });
  });
})();
