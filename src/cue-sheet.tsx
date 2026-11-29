import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { Column, Divider, Document, Heading, Image, Link, PageFooter, PageHeader, PageNumber, Row, Text, formatDiagnostics } from "@hyper-elements/react";
import { renderPdf } from "@hyper-elements/react/pdf";
import { creditFor, cueTime, filmCues, frameRate, timeline, type Episode, type FilmCue, type Series } from "./catalog";
import { filmFonts, measureCue, transcode } from "./film";

const ink = "#1c211d", rust = "#8c472b", muted = "#535b54";
const serif = { fontFamily: "Instrument Serif", fontWeight: 400, lineHeight: 1.08 } as const;
const label = { fontSize: 14, letterSpacing: 0.8, color: rust } as const;
const rule = { borderTop: { width: 1, style: "solid", color: "#c9c8bc" } } as const;
const perPage = 4;
type Entry = FilmCue & { image: string } & Awaited<ReturnType<typeof measureCue>>;

function Credit({ credit }: { credit: ReturnType<typeof creditFor> }) {
  return <>
    {credit.source ? <Link href={credit.source} style={{ color: ink }}>{credit.author}</Link> : credit.author}
    {" · "}{credit.href ? <Link href={credit.href} style={{ color: ink }}>{credit.license}</Link> : credit.license}
  </>;
}

function CueSheet({ series, item, entries }: { series: Series; item: Episode; entries: Entry[] }) {
  const pages = Array.from({ length: Math.ceil(entries.length / perPage) }, (_, i) => entries.slice(i * perPage, (i + 1) * perPage));
  const lastPage = pages[pages.length - 1];
  // Keep a long closing note and its preceding shot together with room for the source and credits.
  if (lastPage.length === perPage && lastPage[perPage - 1].lines > 4) pages.push(lastPage.splice(-2));
  return <Document title={item.title + " — Editor’s cue sheet"} lang="en" size="A4" margin={[36, 48]}
    style={{ backgroundColor: "#fbf9f2", color: ink, fontFamily: "Instrument Sans", fontWeight: 600, lineHeight: 1.2 }}>
    <PageHeader style={{ gap: 6, padding: [0, 0, 14, 0] }}>
      <Row style={{ justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <Text style={label}>{series.brand.toUpperCase()}  /  EDITOR’S CUE SHEET</Text>
        <Text style={{ fontSize: 14, textAlign: "right" }}>Sheet <PageNumber/> of <PageNumber total/></Text>
      </Row>
      <Heading level={1} style={{ ...serif, fontSize: 46 }}>{item.title}</Heading>
      <Text style={{ fontSize: 16, color: muted }}>{item.species}  ·  {frameRate} fps  ·  {Math.round(timeline(item).total * frameRate)} frames</Text>
    </PageHeader>
    {pages.map(page => <Document.Page key={page[0].frame}>
      {page.map(cue => <Column key={cue.frame} style={{ gap: 0 }}>
        <Divider style={rule}/>
        <Row style={{ gap: 24, alignItems: "center", padding: [12, 0] }}>
          <Image src={cue.image} alt={"Frame " + cue.frame + " of " + item.title} style={{ width: 90, height: 160 }}/>
          <Column style={{ gap: 6 }}>
            <Text style={label}>{cueTime(cue.frame)}  /  FRAME {cue.frame}</Text>
            <Text style={{ fontSize: 15, color: muted }}>{cue.note ? "Field note" : cue.speaker || item.species}</Text>
            <Text style={{ ...serif, fontSize: cue.note ? 25 : 32 }}>{cue.text}</Text>
            <Text style={{ fontSize: 13, color: muted }}>Film lettering · {cue.fontSize} px · {cue.lines} {cue.lines === 1 ? "line" : "lines"}{!cue.fits && " · Check text fit"}</Text>
            {cue.note && <Text style={{ fontSize: 13 }}><Link href={item.factSource} style={{ color: rust }}>{item.factSourceLabel || "Field note source"}</Link></Text>}
          </Column>
        </Row>
      </Column>)}
    </Document.Page>)}
    <PageFooter style={{ gap: 4 }}>
      <Divider style={rule}/>
      <Text style={{ fontSize: 14 }}>Each still is the first frame carrying its line in the finished film. Frame numbers start at 0.</Text>
      <Text style={{ fontSize: 13, color: muted }}>Footage · <Credit credit={creditFor(item, series.originalMediaOwner, "clip")}/></Text>
      <Text style={{ fontSize: 13, color: muted }}>Field-note image · <Credit credit={creditFor(item, series.originalMediaOwner, "photo")}/></Text>
      {item.filmLicense && <Text style={{ fontSize: 13, color: muted }}>Finished film · <Link href={item.filmLicense.url} style={{ color: ink }}>{item.filmLicense.name}</Link></Text>}
    </PageFooter>
  </Document>;
}

export async function renderCueSheet(series: Series, item: Episode, directory: string, work: string) {
  const cues = filmCues(item);
  const stem = join(directory, item.slug);
  // Select by decoded frame index, including the first frame of the closing card.
  const select = cues.map(cue => "eq(n," + cue.frame + ")").join("+");
  await transcode(["-i", stem + ".mp4", "-map", "0:v:0", "-vf", "select='" + select + "',scale=270:480",
    "-vsync", "0", "-q:v", "3", "-threads", "1", "-start_number", "0", "cue-%02d.jpg"], work);
  const fonts = await filmFonts();
  const entries: Entry[] = [];
  const images: Record<string, Uint8Array> = {};
  for (const [i, cue] of cues.entries()) {
    const image = "cue-" + String(i).padStart(2, "0") + ".jpg";
    images[image] = await readFile(join(work, image));
    entries.push({ ...cue, image, ...await measureCue(series, item, cue, fonts) });
  }
  const { pdf, diagnostics } = await renderPdf(<CueSheet series={series} item={item} entries={entries}/>, { fonts, images });
  if (diagnostics.some(d => d.code === "pdf/image" || d.severity === "error")) throw new Error(formatDiagnostics(diagnostics));
  await writeFile(stem + "-cue-sheet.pdf", pdf);
}
