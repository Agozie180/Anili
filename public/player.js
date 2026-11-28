let opener;

for (const dialog of document.querySelectorAll("dialog[data-trigger]")) {
  const video = dialog.querySelector("video");
  const links = [document.getElementById(dialog.dataset.trigger)];
  if (dialog.dataset.featured === "true") links.push(document.getElementById("nav-watch"));

  for (const link of links) {
    link?.setAttribute("aria-haspopup", "dialog");
    link?.addEventListener("click", (event) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      dialog.showModal();
      video.play().catch(() => {
        // The controls remain available if the browser declines autoplay.
      });
    });
  }

  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right
      || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });

  dialog.addEventListener("close", () => {
    video.pause();
    video.currentTime = 0;
    opener?.focus();
  });
}
