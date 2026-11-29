import { readFile } from "node:fs/promises";
import { formatDiagnostics } from "@hyper-elements/react";
import { Anili } from "./anili";
import { checkEdits } from "./catalog";

export async function readEdition(path: string) {
  const input: unknown = JSON.parse(await readFile(path, "utf8"));
  const checked = Anili.check(input);
  if (!checked.valid || !checked.values) throw new Error("Invalid Anili values in " + path + "\n" + formatDiagnostics(checked.diagnostics));
  checkEdits(checked.values);
  return checked.values;
}
