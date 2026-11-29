import { Button, Column, Heading, Html, Image, Page, Row, Section, Span, Text, prop, type FieldInputs } from "@hyper-elements/react";
import { template } from "@hyper-elements/react/template";
import sample from "../episodes.json";
import { creditFor, cueTime, filmCues, frameRate, posterPath, runtime, seriesFields, timeline, type Episode, type Series } from "./catalog";

const paper = "#f5f1e7", ink = "#1c211d", orange = "#ffac75";
const sans = "Instrument Sans, Arial, sans-serif", serif = "Instrument Serif, Georgia, serif";
const display = { fontFamily: serif, fontWeight: 400, lineHeight: 0.95 } as const;
const link = { backgroundColor: "transparent", color: ink, padding: 0, fontWeight: 600, borderRadius: 0 } as const;
const label = { fontSize: 12, fontWeight: 700, letterSpacing: 1.15 } as const;
const shell = { padding: [0, 64], mobile: { padding: [0, 20] } } as const;
const watch = (ep: Episode) => "watch/" + ep.slug + ".html";

function Library({ series, films }: { series: Series; films: Episode[] }) {
  const top = series.featured;
  const scale = Math.min(1, 13 / Math.max(series.headline.length, series.accent.length)).toFixed(3);
  return <>
    <Section id="feature" style={shell}>
      <Html><style>{'#feature{--title-scale:' + scale + ';--focus-x:' + (series.posterFocus?.x ?? 50) + '%;--focus-y:' + (series.posterFocus?.y ?? 42) + '%}'}</style></Html>
      <Row id="feature-row" style={{ gap: 0 }}>
        <Column id="feature-copy" style={{ gap: 0 }}>
          <Text id="feature-label" style={label}>WILDLIFE COMEDY</Text>
          <Heading id="feature-heading" level={1} style={{ ...display, fontSize: 104 }}>
            <Span>{series.headline}</Span>{" "}<Span style={{ fontStyle: "italic", color: orange }}>{series.accent}</Span>
          </Heading>
          <Text id="feature-intro">{series.intro}</Text>
          <Button id="feature-play" href={watch(top) + "?play=1"} style={link}>Play {top.title}</Button>
        </Column>
        <Column id="feature-art" style={{ gap: 0 }}>
          <Image id="feature-photo" src={posterPath(top)} alt={top.posterAlt || top.species} />
          <Column id="feature-caption" style={{ gap: 5 }}>
            <Text style={label}>FEATURED FILM · {runtime(timeline(top).total)}</Text>
            <Heading level={2} style={{ ...display, fontSize: 42 }}>{top.title}</Heading>
          </Column>
        </Column>
      </Row>
    </Section>
    <Section id="episodes" style={shell}>
      <Row id="library-heading" style={{ gap: 12, alignItems: "center", justifyContent: "space-between" }}>
        <Heading level={2} style={{ ...display, fontSize: 60 }}>The shorts</Heading>
        <Text style={label}>{films.length} {films.length === 1 ? "film" : "films"} · {runtime(films.reduce((sum, item) => sum + timeline(item).total, 0))} total</Text>
      </Row>
      <Row id="episode-grid" style={{ gap: 22 }}>
        {films.map((item) => <Column key={item.slug} id={"episode-" + item.slug} style={{ gap: 0 }}>
          <Image src={posterPath(item)} alt={item.posterAlt || item.species} />
          <Column id={"copy-" + item.slug} style={{ gap: 7 }}>
            <Text style={label}>{item.species.toUpperCase()} · {runtime(timeline(item).total)}</Text>
            <Heading level={3} style={{ ...display, fontSize: 38 }}>{item.title}</Heading>
            <Text style={{ fontSize: 15 }}>{item.hook}</Text>
          </Column>
          <Button id={"play-" + item.slug} href={watch(item) + "?play=1"} style={link}>Watch {item.title}</Button>
        </Column>)}
      </Row>
    </Section>
    <Section id="field-notes" style={shell}>
      <Heading level={2} style={{ ...display, fontSize: 58 }}>Field notes</Heading>
      <Row id="notes-grid" style={{ gap: 28 }}>
        {films.map(item => <Column key={item.slug} style={{ gap: 8 }}>
          <Text style={{ ...label, fontStyle: "italic" }}>{item.scientificName}</Text>
          <Heading level={3} style={{ ...display, fontSize: 31 }}>{item.species}</Heading>
          <Text>{item.fact}</Text>
          <Button href={item.factSource} style={link}>{item.species} fact source</Button>
        </Column>)}
      </Row>
    </Section>
  </>;
}

function Credit({ name, credit }: { name: string; credit: ReturnType<typeof creditFor> }) {
  return <p><strong>{name}</strong>{" "}
    {credit.source ? <a href={credit.source}>{credit.author}</a> : credit.author}
    {" · "}{credit.href ? <a href={credit.href}>{credit.license}</a> : credit.license}
    {credit.edits && " · " + credit.edits}
  </p>;
}

function WatchPage({ series, item, next, position, count, captionData }: { series: Series; item: Episode; next?: Episode; position: number; count: number; captionData?: string }) {
  const file = "../films/" + item.slug;
  const length = timeline(item);
  return <Section id="watch" style={shell}>
    <Row id="watch-layout" style={{ gap: 48 }}>
      <Column id="screen-column" style={{ gap: 0 }}>
        <Html>
          <div className="screen">
            <video id="film" controls playsInline preload="metadata" poster={file + "-cover.jpg"} aria-label={item.title}>
              <source src={file + ".mp4"} type="video/mp4" />
              {item.captionFile && <track kind="captions" srcLang="en" label="English" src={captionData ? "data:text/vtt;base64," + captionData : file + ".vtt"} />}
              <a href={file + ".mp4"}>Open the film</a>
            </video>
            <button type="button" id="start" aria-label={"Play " + item.title} hidden>▶</button>
            <div id="end-screen" hidden>
              {next && <a href={next.slug + ".html?play=1"}>Next · {next.title} →</a>}
              <button type="button" id="replay">Replay film</button>
            </div>
          </div>
          <p id="media-error" role="status" hidden>Playback failed. <a href={file + ".mp4"}>Open the MP4 directly</a>.</p>
        </Html>
      </Column>
      <Column id="watch-details" style={{ gap: 0 }}>
        <Text id="watch-meta" style={label}>FILM {position} OF {count} · {runtime(length.total)} · {item.habitat.toUpperCase()}</Text>
        <Heading id="watch-title" level={1} style={{ ...display, fontSize: 85 }}>{item.title}</Heading>
        <Text id="watch-teaser">{item.hook}</Text>
        <Html>
          <details className="film-notes">
            <summary>Transcript and credits</summary>
            {item.videoDescription && <p>{item.videoDescription}</p>}
            <ol>
              {filmCues(item).map(cue => {
                const seconds = cue.frame / frameRate;
                const label = cueTime(cue.frame);
                // Aim inside the frame so browser time rounding cannot show the preceding line.
                const seek = ((cue.frame + 0.5) / frameRate).toFixed(6);
                return <li key={cue.frame}>
                  <a className="cue-time" data-start={seconds.toFixed(6)} data-seek={seek} href={file + ".mp4#t=" + seek} aria-label={"Jump to " + label + " · " + cue.text}>
                    <time dateTime={"PT" + seconds.toFixed(6) + "S"}>{label}</time>
                    <span>{cue.speaker && <strong>{cue.speaker} · </strong>}{cue.text}</span>
                  </a>
                </li>;
              })}
            </ol>
            {item.captionFile && <p><a href={file + ".vtt"}>English captions (WebVTT)</a></p>}
            <Credit name="Footage" credit={creditFor(item, series.originalMediaOwner, "clip")} />
            <Credit name="Field-note image" credit={creditFor(item, series.originalMediaOwner, "photo")} />
            {item.soundtrack && <p><strong>Music</strong>{" "}{item.soundtrack.title} by {item.soundtrack.artist} · <a href={item.soundtrack.licenseUrl}>{item.soundtrack.license}</a>
              {item.soundtrack.note && " · " + item.soundtrack.note}
              {item.soundtrack.source && <>{" "}<a href={item.soundtrack.source}>Music source</a></>}
            </p>}
            {item.filmLicense && <p><strong>Finished film</strong>{" "}<a href={item.filmLicense.url}>{item.filmLicense.name}</a></p>}
          </details>
        </Html>
        <Column id="watch-note" style={{ gap: 8 }}>
          <Text style={label}>FIELD NOTE · {item.scientificName}</Text>
          <Heading level={2} style={{ ...display, fontSize: 35 }}>{item.species}</Heading>
          <Text>{item.fact}</Text>
          <Button href={item.factSource} style={link}>{item.factSourceLabel ? "Read the field note source at " + item.factSourceLabel : "Read the species source"}</Button>
        </Column>
        {next && <Column id="next-episode" style={{ gap: 5 }}>
          <Text style={label}>UP NEXT · {runtime(timeline(next).total)}</Text>
          <Button id="next" href={next.slug + ".html?play=1"} style={link}>{next.title} →</Button>
          <Html><label id="auto-label" hidden><input type="checkbox" id="auto-next" /> Play next automatically</label></Html>
        </Column>}
        <Html>
          <div className="downloads">
            <a href={file + ".mp4"} download={item.slug + ".mp4"}>Download portrait film ↓</a>
            <a href={file + "-cue-sheet.pdf"}>Editor’s cue sheet (PDF)</a>
            <a href={file + "-credits.txt"} download>Publishing credits ↓</a>
          </div>
        </Html>
      </Column>
    </Row>
  </Section>;
}

const pageFields = { ...seriesFields, watchSlug: prop.text({ label: "Episode to screen" }), captionData: prop.text({ label: "Rendered WebVTT in base64" }) };

export const Anili = template<typeof pageFields>({
  id: "anili.WildlifeShorts", label: "Anili wildlife shorts", version: "1.1.0", root: "Page",
  description: "A wildlife comedy series with individual screening and publishing pages.",
  guidance: "Time each line to something the animal actually does. Attribute the media and source the field note.",
  fields: pageFields,
  // JSON imports widen the framing choice to string. The build checks the sample against these fields.
  example: sample as FieldInputs<typeof pageFields>,
  render(series) {
    const films = [series.featured, ...series.episodes];
    const index = films.findIndex(film => film.slug === series.watchSlug);
    const item = films[index];
    const home = item ? "../index.html" : "";
    return <Page title={item ? item.title + " — " + series.brand : series.brand + " — Wildlife comedy shorts"}
      description={item?.hook ?? series.intro} lang="en" width={1440}
      style={{ backgroundColor: paper, color: ink, fontFamily: sans, gap: 0 }}>
      <Section id="masthead" style={shell}>
        <Row id="masthead-row" style={{ alignItems: "center", justifyContent: "space-between", gap: 16 }}>
          <Button id="brand" href={home || "#masthead"} style={link}>{series.brand}</Button>
          <Row id="masthead-nav" style={{ gap: 26 }}>
            <Button href={home + "#episodes"} style={link}>Films</Button>
            <Button href={home + "#field-notes"} style={link}>Field notes</Button>
          </Row>
        </Row>
      </Section>
      {item
        ? <WatchPage series={series} item={item} next={films[index + 1]} position={index + 1} count={films.length} captionData={series.captionData} />
        : <Library series={series} films={films} />}
      <Section id="page-footer" style={shell}>
        <Row id="footer-row" style={{ alignItems: "center", justifyContent: "space-between", gap: 18 }}>
          <Text id="footer-brand" style={{ fontWeight: 700 }}>{series.brand}</Text>
          <Button href={home + "#episodes"} style={link}>All films ↑</Button>
        </Row>
      </Section>
    </Page>;
  },
});
