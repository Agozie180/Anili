import {
  Button, Column, Heading, Html, Image, Page, Row, Section, Span, Text, prop,
} from "@hyper-elements/react";
import { template, type TemplateProps } from "@hyper-elements/react/template";
import sample from "../episodes.json";

const nonEmpty = "^.*\\S.*$";
const httpsUrl = "^https://[^\\s]+$";
const assetPath = "^(?:[A-Za-z0-9_-]+/)*[A-Za-z0-9_-]+";

const episodeFields = {
  slug: prop.text({ label: "Episode slug", required: true, pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$", maxLength: 40 }),
  title: prop.text({ label: "Episode title", required: true, pattern: nonEmpty, maxLength: 55 }),
  species: prop.text({ label: "Common name", required: true, pattern: nonEmpty, maxLength: 40 }),
  scientificName: prop.text({ label: "Scientific name", required: true, pattern: nonEmpty, maxLength: 60 }),
  habitat: prop.text({ label: "Habitat or category", required: true, pattern: nonEmpty, maxLength: 28 }),
  duration: prop.number({ label: "Duration in seconds", required: true, min: 1, max: 90, integer: true }),
  hook: prop.text({ label: "Comedy caption", required: true, pattern: nonEmpty, maxLength: 125 }),
  videoDescription: prop.text({ label: "Description of the action", pattern: nonEmpty, maxLength: 320 }),
  captionFile: prop.text({ label: "Local English WebVTT captions", pattern: assetPath + "[.]vtt$" }),
  fact: prop.text({ label: "Wildlife fact", required: true, pattern: nonEmpty, maxLength: 260 }),
  factSource: prop.text({ label: "Wildlife fact source", required: true, pattern: httpsUrl }),
  poster: prop.text({ label: "Local poster path", required: true, pattern: assetPath + "[.](?:jpg|jpeg|png|webp)$" }),
  posterAlt: prop.text({ label: "Poster description", required: true, pattern: nonEmpty, maxLength: 160 }),
  video: prop.text({ label: "Local MP4 path", required: true, pattern: assetPath + "[.]mp4$" }),
  clipCredit: prop.text({ label: "Footage creator", required: true, pattern: nonEmpty, maxLength: 100 }),
  clipSource: prop.text({ label: "Footage source", required: true, pattern: httpsUrl }),
  clipLicense: prop.text({ label: "Footage license", required: true, pattern: nonEmpty, maxLength: 50 }),
  clipLicenseUrl: prop.text({ label: "Footage license URL", required: true, pattern: httpsUrl }),
  clipEdits: prop.text({ label: "Footage edits", maxLength: 100 }),
  photoEdits: prop.text({ label: "Poster edits", maxLength: 100 }),
  photoCredit: prop.text({ label: "Poster creator", required: true, pattern: nonEmpty, maxLength: 100 }),
  photoSource: prop.text({ label: "Poster source", required: true, pattern: httpsUrl }),
  photoLicense: prop.text({ label: "Poster license", required: true, pattern: nonEmpty, maxLength: 50 }),
  photoLicenseUrl: prop.text({ label: "Poster license URL", required: true, pattern: httpsUrl }),
};

const episode = prop.object(episodeFields, { label: "Episode", required: true });
const ink = "#141413";
const paper = "#f8f3e9";
const amber = "#ffac70";
const border = "#34312c";
const bodyFont = "Instrument Sans, Arial, sans-serif";
const displayFont = "Instrument Serif, Georgia, serif";
const width = 1440;
const sectionStyle = { backgroundColor: ink, padding: [0, 64], mobile: { padding: [0, 20] } } as const;
const labelStyle = { fontSize: 11, fontWeight: 700, letterSpacing: 1.5, color: amber } as const;
const headingStyle = { fontFamily: displayFont, fontWeight: 400, color: paper } as const;
const clearButton = { backgroundColor: "transparent", color: paper, padding: 0, borderRadius: 0, fontWeight: 600 } as const;

function clock(seconds: number) {
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

export const Anili = template({
  id: "anili.WildlifeShorts",
  label: "Anili wildlife shorts",
  version: "1.0.0",
  root: "Page",
  description: "An editorial home for short animal films, species notes and attribution.",
  guidance: "Choose clips you can share. Give each one a short punchline, an accurate sourced fact and clear photo and footage credits.",
  fields: {
    brand: prop.text({ label: "Series name", required: true, pattern: nonEmpty, maxLength: 20 }),
    headline: prop.text({ label: "Headline, first line", required: true, pattern: nonEmpty, maxLength: 24 }),
    accent: prop.text({ label: "Headline, second line", required: true, pattern: nonEmpty, maxLength: 24 }),
    intro: prop.text({ label: "Series introduction", required: true, pattern: nonEmpty, maxLength: 160 }),
    featured: episode,
    episodes: prop.list(episode, { label: "More shorts", required: true, min: 1, max: 6 }),
  },
  example: sample,
  render({ brand, headline, accent, intro, featured, episodes }) {
    const all = [featured, ...episodes];

    return (
      <Page title={brand + " — Wildlife comedy shorts"} description={intro} lang="en" width={width}
        style={{ backgroundColor: ink, color: paper, fontFamily: bodyFont, gap: 0 }}>
        <Section id="masthead" style={sectionStyle}>
          <Row id="masthead-row" style={{ alignItems: "center", justifyContent: "space-between", gap: 14 }}>
            <Button id="brand" href="#masthead" style={clearButton}>{brand}</Button>
            <Row id="masthead-nav" style={{ alignItems: "center", gap: 34 }}>
              <Button id="nav-episodes" href="#episodes" style={clearButton}>Episodes</Button>
              <Button id="nav-notes" href="#field-notes" style={clearButton}>Field notes</Button>
            </Row>
            <Button id="nav-watch" href={featured.video} style={clearButton}>Watch a short</Button>
          </Row>
        </Section>

        <Section id="top" style={sectionStyle}>
          <Image id="hero-photo" src={featured.poster}
            alt={featured.posterAlt} style={{ width: "100%", borderRadius: 0 }} />
          <Column id="hero-copy" style={{ gap: 0 }}>
            <Text id="hero-label" style={labelStyle}>WILDLIFE COMEDY SHORTS</Text>
            <Heading id="hero-title" level={1} style={{ ...headingStyle, fontSize: 128, lineHeight: 0.86 }}>
              <Span>{headline}</Span>
              <Span style={{ color: amber, fontStyle: "italic" }}>{accent}</Span>
            </Heading>
            <Text id="hero-intro" style={{ fontSize: 17, lineHeight: 1.55, color: "#e4dfd5" }}>{intro}</Text>
            <Row id="hero-actions" style={{ gap: 24, alignItems: "center" }}>
              <Button id={"play-" + featured.slug} href={featured.video} style={{ ...clearButton, backgroundColor: amber, color: ink }}>Play featured short</Button>
              <Button id="hero-browse" href="#episodes" style={clearButton}>Explore episodes</Button>
            </Row>
          </Column>
          <Column id="hero-caption" style={{ gap: 4 }}>
            <Text style={labelStyle}>FEATURED · {clock(featured.duration)}</Text>
            <Heading level={2} style={{ ...headingStyle, fontSize: 35, lineHeight: 1 }}>{featured.title}</Heading>
            <Text style={{ fontSize: 13, color: "#e4dfd5" }}>{featured.species}</Text>
          </Column>
        </Section>

        <Section id="episodes" style={sectionStyle}>
          <Heading id="episode-heading" level={2} style={{ ...headingStyle, fontSize: 64, lineHeight: 0.95 }}>More from the wild</Heading>
          <Row id="episode-grid" style={{ gap: 22 }}>
            {episodes.map((item) => (
              <Column key={item.slug} id={"episode-" + item.slug} style={{ gap: 0, backgroundColor: "#1a1917" }}>
                <Image id={"poster-" + item.slug} src={item.poster} alt={item.posterAlt} style={{ width: "100%" }} />
                <Button id={"play-" + item.slug} href={item.video} style={clearButton}>Play {item.title}</Button>
                <Column id={"episode-copy-" + item.slug} style={{ gap: 6 }}>
                  <Text style={labelStyle}>{item.habitat.toUpperCase()} · {clock(item.duration)}</Text>
                  <Heading level={3} style={{ ...headingStyle, fontSize: 38, lineHeight: 1 }}>{item.title}</Heading>
                  <Text style={{ fontSize: 15, color: "#d0cabf" }}>{item.hook}</Text>
                </Column>
              </Column>
            ))}
          </Row>
        </Section>

        <Section id="field-notes" style={{ ...sectionStyle, backgroundColor: "#1e1c18" }}>
          <Heading level={2} style={{ ...headingStyle, fontSize: 64, lineHeight: 0.95 }}>Field notes</Heading>
          <Row id="notes-grid" style={{ gap: 28 }}>
            {all.map((item) => (
              <Column key={item.slug} id={"note-" + item.slug} style={{ gap: 8 }}>
                <Text style={labelStyle}>{item.scientificName}</Text>
                <Heading level={3} style={{ ...headingStyle, fontSize: 32, lineHeight: 1 }}>{item.species}</Heading>
                <Text style={{ fontSize: 15, lineHeight: 1.55, color: "#d0cabf" }}>{item.fact}</Text>
                <Button id={"fact-" + item.slug} href={item.factSource} style={clearButton}>{item.species} fact source</Button>
              </Column>
            ))}
          </Row>
        </Section>

        <Section id="page-footer" style={sectionStyle}>
          <Row id="footer-row" style={{ alignItems: "center", justifyContent: "space-between", border: { top: "1px solid " + border }, gap: 14 }}>
            <Button id="footer-brand" href="#masthead" style={clearButton}>{brand}</Button>
            <Button id="footer-top" href="#masthead" style={clearButton}>Back to top ↑</Button>
          </Row>
        </Section>

        <Html id="players">
          {all.map((item, index) => (
            <dialog key={item.slug} id={"film-" + item.slug}
              aria-labelledby={"film-title-" + item.slug}
              data-trigger={"play-" + item.slug} data-featured={index === 0 ? "true" : undefined}>
              <div className="player-header">
                <div>
                  <p className="player-label">{item.species} · {clock(item.duration)}</p>
                  <h2 id={"film-title-" + item.slug}>{item.title}</h2>
                </div>
                <form method="dialog"><button className="player-close" aria-label="Close player" autoFocus>×</button></form>
              </div>
              <video controls playsInline preload="none" poster={item.poster} aria-label={item.title}>
                <source src={item.video} type="video/mp4" />
                {item.captionFile && <track kind="captions" srcLang="en" label="English" src={item.captionFile} />}
                <a href={item.video}>Open the MP4</a>
              </video>
              <div role="status" className="player-status">
                <p className="player-error" hidden>Couldn’t play this clip. <a href={item.video}>Open the MP4 directly</a>.</p>
              </div>
              <p className="player-hook">{item.hook}</p>
              {item.videoDescription && (
                <details className="player-description">
                  <summary>Video description</summary>
                  <p>{item.videoDescription}</p>
                </details>
              )}
              <p className="player-fact">{item.fact} <a href={item.factSource}>{item.species} fact source</a></p>
              <div className="player-credits">
                <p>Footage: <a href={item.clipSource}>{item.clipCredit}</a> · <a href={item.clipLicenseUrl}>{item.clipLicense}</a>{item.clipEdits ? " · " + item.clipEdits : null}</p>
                <p>Poster: <a href={item.photoSource}>{item.photoCredit}</a> · <a href={item.photoLicenseUrl}>{item.photoLicense}</a>{item.photoEdits ? " · " + item.photoEdits : null}</p>
              </div>
            </dialog>
          ))}
        </Html>
      </Page>
    );
  },
});

export type AniliValues = TemplateProps<typeof Anili>;
