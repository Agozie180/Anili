for (const dialog of document.querySelectorAll("dialog[data-trigger]")) {
  if (typeof dialog.showModal !== "function") continue;
  const video = dialog.querySelector("video");
  const source = video.querySelector("source");
  const feedback = dialog.querySelector(".player-error");
  const links = [document.getElementById(dialog.dataset.trigger)];
  if (dialog.dataset.featured === "true") links.push(document.getElementById("nav-watch"));
  let opener;

  function showError() {
    feedback.hidden = false;
  }

  source.addEventListener("error", showError);
  video.addEventListener("error", showError);

  for (const link of links) {
    link?.setAttribute("aria-haspopup", "dialog");
    link?.addEventListener("click", (event) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      dialog.showModal();
      video.play().catch((error) => {
        if (error.name === "NotSupportedError") showError();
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
