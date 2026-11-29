const film = document.getElementById("film");
if (film) {
  const start = document.getElementById("start");
  const end = document.getElementById("end-screen");
  const replay = document.getElementById("replay");
  const next = document.getElementById("next");
  const auto = document.getElementById("auto-next");
  const error = document.getElementById("media-error");

  function play() {
    film.play().catch(() => { if (!film.error && film.paused) start.hidden = false; });
  }
  function failed() {
    start.hidden = true;
    end.hidden = true;
    error.hidden = false;
  }
  if (auto) {
    document.getElementById("auto-label").hidden = false;
    try { auto.checked = sessionStorage.getItem("anili-play-next") === "yes"; } catch {}
    auto.addEventListener("change", () => {
      try { sessionStorage.setItem("anili-play-next", auto.checked ? "yes" : "no"); } catch {}
    });
  }
  start.hidden = false;
  start.addEventListener("click", play);
  replay.addEventListener("click", () => {
    film.currentTime = 0;
    play();
    film.focus();
  });
  film.addEventListener("play", () => {
    end.hidden = true;
    start.hidden = true;
  });
  film.addEventListener("seeking", () => { if (!film.ended) end.hidden = true; });
  film.addEventListener("ended", () => {
    if (next && auto.checked) location.assign(next.href);
    else end.hidden = false;
  });
  film.addEventListener("error", failed);
  film.querySelector("source").addEventListener("error", failed);
  if (film.error) failed();
  else if (new URLSearchParams(location.search).get("play") === "1") play();
}
