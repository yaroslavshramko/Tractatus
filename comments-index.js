(() => {
  const body = document.getElementById("comments-index-body");
  if (!body) return;

  const showMessage = message => {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 2;
    cell.className = "comments-index-empty";
    cell.textContent = message;
    row.appendChild(cell);
    body.replaceChildren(row);
  };

  fetch("data/comments-index.json")
    .then(response => {
      if (!response.ok) throw new Error("Could not load comments index");
      return response.json();
    })
    .then(entries => {
      if (!Array.isArray(entries)) throw new Error("Invalid comments index");
      if (!entries.length) {
        showMessage("Коментарів поки немає.");
        return;
      }
      const fragment = document.createDocumentFragment();
      entries.forEach(entry => {
        const row = document.createElement("tr");
        const number = document.createElement("td");
        number.textContent = entry.number;
        const title = document.createElement("td");
        const link = document.createElement("a");
        link.className = "comments-index-link";
        link.href = "#tractatus";
        link.innerHTML = entry.title;
        link.addEventListener("click", async event => {
          event.preventDefault();
          const opened = await window.openIndexedComment(entry.number, entry.commentIndex ?? 0);
          if (!opened) {
            console.warn("Comment not found:", entry.number, entry.commentIndex);
            alert("Не вдалося знайти цей коментар у тексті.");
          }
        });
        title.appendChild(link);
        row.append(number, title);
        fragment.appendChild(row);
      });
      body.replaceChildren(fragment);
    })
    .catch(error => {
      console.error("Comments index:", error);
      showMessage("Не вдалося завантажити перелік коментарів.");
    });
})();

(() => {
  const body = document.getElementById("section-comments-index-body");
  if (!body) return;
  fetch(`data/section-commentaries.json?v=${Date.now()}`, { cache: "no-store" })
    .then(response => { if (!response.ok) throw new Error("Could not load section commentaries"); return response.json(); })
    .then(entries => {
      if (!Array.isArray(entries)) throw new Error("Invalid section commentaries");
      if (!entries.length) { body.innerHTML = '<tr><td colspan="2" class="comments-index-empty">Коментарів поки немає.</td></tr>'; return; }
      const fragment = document.createDocumentFragment();
      entries.forEach(entry => {
        const row = document.createElement("tr");
        const section = document.createElement("td");
        section.textContent = entry.range ? `${entry.section} (${entry.range})` : entry.section;
        const topic = document.createElement("td");
        const link = document.createElement("a");
        link.className = "comments-index-link";
        link.href = "#commentary-" + entry.section;
        link.textContent = entry.title || "Коментар до розділу " + entry.section;
        link.addEventListener("click", async event => {
          event.preventDefault();
          if (!await window.openSectionCommentary(entry.section)) alert("Не вдалося знайти коментар до розділу.");
        });
        topic.appendChild(link);
        row.append(section, topic);
        fragment.appendChild(row);
      });
      const fourthRow = document.createElement("tr");
      const fourthSection = document.createElement("td");
      fourthSection.textContent = "4 (4–4.53)";
      const fourthTopic = document.createElement("td");
      fourthTopic.textContent = "Філософія мови: речення і дійсність";
      fourthRow.append(fourthSection, fourthTopic);
      fragment.appendChild(fourthRow);
      const fifthRow = document.createElement("tr");
      const fifthSection = document.createElement("td");
      fifthSection.textContent = "5 (5–5.641)";
      const fifthTopic = document.createElement("td");
      fifthTopic.textContent = "Філософія логіки: логічні операції та логічна необхідність";
      fifthRow.append(fifthSection, fifthTopic);
      fragment.appendChild(fifthRow);
      const sixthRow = document.createElement("tr");
      const sixthSection = document.createElement("td");
      sixthSection.textContent = "6 (6–6.54)";
      const sixthTopic = document.createElement("td");
      sixthTopic.textContent = "Межі мови і світу: логіка, етика і містичне";
      sixthRow.append(sixthSection, sixthTopic);
      fragment.appendChild(sixthRow);
      const seventhRow = document.createElement("tr");
      const seventhSection = document.createElement("td");
      seventhSection.textContent = "7";
      const seventhTopic = document.createElement("td");
      seventhTopic.textContent = "Межі філософії: підсумки «Трактату»";
      seventhRow.append(seventhSection, seventhTopic);
      fragment.appendChild(seventhRow);
      body.replaceChildren(fragment);
    })
    .catch(error => {
      console.error("Section comments index:", error);
      body.innerHTML = '<tr><td colspan="2" class="comments-index-empty">Не вдалося завантажити покажчик.</td></tr>';
    });
})();

(() => {
  const body = document.getElementById("general-comments-index-body");
  if (!body) return;
  window.generalCommentariesReady.then(entries => {
    if (!Array.isArray(entries)) throw new Error("Invalid general commentaries");
    if (!entries.length) {
      body.innerHTML = '<tr><td class="comments-index-empty">Коментарів поки немає.</td></tr>';
      return;
    }
    const fragment = document.createDocumentFragment();
    entries.forEach(entry => {
      const row = document.createElement("tr");
      const topic = document.createElement("td");
      const link = document.createElement("a");
      link.className = "comments-index-link";
      link.href = "#general-commentary-" + entry.id;
      link.textContent = entry.title;
      link.addEventListener("click", async event => {
        event.preventDefault();
        if (!await window.openGeneralCommentary(entry.id)) alert("Не вдалося знайти загальний коментар.");
      });
      topic.appendChild(link);
      row.appendChild(topic);
      fragment.appendChild(row);
    });
    body.replaceChildren(fragment);
  }).catch(error => {
    console.error("General comments index:", error);
    body.innerHTML = '<tr><td class="comments-index-empty">Не вдалося завантажити покажчик.</td></tr>';
  });
})();
