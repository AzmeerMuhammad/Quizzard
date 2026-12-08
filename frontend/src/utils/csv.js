// Small RFC-style CSV parser: quoted commas, escaped quotes, BOM and CRLF.
export function parseCsv(text) {
  const rows = [];
  let row = [],
    value = "",
    quoted = false;
  text = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        value += '"';
        i++;
      } else quoted = !quoted;
    } else if (c === "," && !quoted) {
      row.push(value);
      value = "";
    } else if ((c === "\n" || c === "\r") && !quoted) {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(value);
      if (row.some((v) => v.trim())) rows.push(row);
      row = [];
      value = "";
    } else value += c;
  }
  if (quoted) throw new Error("Unclosed quoted CSV field.");
  row.push(value);
  if (row.some((v) => v.trim())) rows.push(row);
  const headers = rows.shift() || [];
  const required = [
    "question",
    "option_a",
    "option_b",
    "option_c",
    "option_d",
    "correct",
    "marks",
  ];
  if (required.some((h) => !headers.includes(h)))
    throw new Error("CSV headers must match the template.");
  if (!rows.length || rows.length > 200)
    throw new Error("Provide between 1 and 200 rows.");
  return rows.map((values, index) => {
    const data = Object.fromEntries(
      headers.map((header, i) => [header, values[i]?.trim() || ""]),
    );
    const opts = "abcd".split("").map((letter) => data["option_" + letter]);
    const correct = "abcd".indexOf(data.correct.toLowerCase());
    const error =
      !data.question ||
      opts.filter(Boolean).length < 2 ||
      correct < 0 ||
      !opts[correct] ||
      !/^\d+$/.test(data.marks) ||
      Number(data.marks) < 1
        ? "Check question, options, correct letter and positive integer marks."
        : "";
    return { ...data, row: index + 2, error };
  });
}
