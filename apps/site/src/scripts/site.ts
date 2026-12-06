const RESET_AFTER_MS = 1800;
const STORAGE_KEY = "open-dictionaries:assistant";

function announce(message: string): void {
  const region = document.querySelector<HTMLElement>("[data-announcer]");
  if (!region) return;
  region.textContent = "";
  requestAnimationFrame(() => {
    region.textContent = message;
  });
}

function copyThroughSelection(text: string): boolean {
  const focused = document.activeElement;
  const field = document.createElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.opacity = "0";
  document.body.append(field);
  field.select();
  const copied = document.execCommand("copy");
  field.remove();
  if (focused instanceof HTMLElement) focused.focus({ preventScroll: true });
  return copied;
}

async function writeClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return copyThroughSelection(text);
  }
}

function morphLabel(button: HTMLElement, label: HTMLElement, text: string): void {
  const from = button.offsetWidth;
  button.style.width = "";
  label.textContent = text;
  const to = button.offsetWidth;
  if (from === to) return;
  button.style.width = `${from}px`;
  requestAnimationFrame(() => {
    button.style.width = `${to}px`;
  });
}

function setUpCopyButton(button: HTMLButtonElement): void {
  const label = button.querySelector<HTMLElement>(".copy-label");
  if (!label) return;
  const idle = label.textContent ?? "";
  const done = button.dataset.done ?? "Copied";
  let timer: number | undefined;

  button.addEventListener("click", async () => {
    const text = button.dataset.copy ?? "";
    const copied = await writeClipboard(text);
    if (!copied) {
      announce("Copying failed. Select the text and copy it yourself.");
      return;
    }
    window.clearTimeout(timer);
    button.dataset.state = "swap";
    window.setTimeout(() => {
      morphLabel(button, label, done);
      button.dataset.state = "done";
    }, 90);
    announce(`${done}: ${text}`);
    timer = window.setTimeout(() => {
      button.dataset.state = "swap";
      window.setTimeout(() => {
        morphLabel(button, label, idle);
        delete button.dataset.state;
      }, 90);
    }, RESET_AFTER_MS);
  });

  button.addEventListener("transitionend", (event) => {
    if (event.propertyName === "width" && !button.dataset.state) button.style.width = "";
  });
}

function rememberAssistant(id: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {
    return;
  }
}

function rememberedAssistant(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function setUpPicker(picker: HTMLElement): void {
  const tabs = [...picker.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
  const panels = tabs.map((tab) =>
    picker.querySelector<HTMLElement>(`#${tab.getAttribute("aria-controls")}`),
  );
  if (tabs.length === 0) return;

  picker.dataset.ready = "";

  const select = (index: number, { focus = false, remember = false, push = false } = {}) => {
    tabs.forEach((tab, tabIndex) => {
      const selected = tabIndex === index;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      const panel = panels[tabIndex];
      if (panel) panel.hidden = !selected;
    });
    const tab = tabs[index];
    if (!tab) return;
    if (focus) tab.focus();
    if (remember) picker.dataset.switched = "";
    const id = tab.dataset.assistant ?? "";
    if (remember) rememberAssistant(id);
    if (push) history.replaceState(null, "", `#${id}`);
  };

  const indexOf = (id: string | null) => tabs.findIndex((tab) => tab.dataset.assistant === id);
  const fromHash = indexOf(location.hash.slice(1));
  const fromMemory = indexOf(rememberedAssistant());
  select(fromHash >= 0 ? fromHash : Math.max(fromMemory, 0));
  if (fromHash >= 0) picker.scrollIntoView({ block: "start" });

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => select(index, { remember: true, push: true }));
    tab.addEventListener("keydown", (event) => {
      const last = tabs.length - 1;
      const next =
        event.key === "ArrowRight"
          ? (index + 1) % tabs.length
          : event.key === "ArrowLeft"
            ? (index - 1 + tabs.length) % tabs.length
            : event.key === "Home"
              ? 0
              : event.key === "End"
                ? last
                : -1;
      if (next < 0) return;
      event.preventDefault();
      select(next, { focus: true, remember: true, push: true });
    });
  });
}

document.querySelectorAll<HTMLButtonElement>("button[data-copy]").forEach(setUpCopyButton);
document.querySelectorAll<HTMLElement>("[data-picker]").forEach(setUpPicker);
