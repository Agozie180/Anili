import { readFile } from "node:fs/promises";
import { formatDiagnostics } from "@hyper-elements/react";
import { Anili } from "./anili";
import { checkEdits } from "./catalog";

export async function readEdition(path: string) {
  const json = await readFile(path, "utf8");
  const input: unknown = JSON.parse(json.replace(/^\uFEFF/, ""));
  const checked = Anili.check(input);
  if (!checked.valid || !checked.values) throw new Error("Invalid Anili values in " + path + "\n" + formatDiagnostics(checked.diagnostics));
  checkEdits(checked.values);
  return checked.values;
}
