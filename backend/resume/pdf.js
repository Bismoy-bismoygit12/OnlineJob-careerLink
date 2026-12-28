const path = require("path");
const PDFDocument = require("pdfkit");

const MARGIN = 54;
const INK = "#1d1c20";
const GREY = "#5c5a63";

// Inter for Latin letters and Noto Sans Bengali, one file per script, so text is split the same way.
const SCRIPTS = ["latin", "extended", "bengali"];
const font = (name) => path.join(__dirname, "fonts", `${name}.ttf`);
const PIECES = /(?<bengali>[\u0964\u0965\u0980-\u09ff\u200c\u200d]+)|(?<extended>[\u0100-\u024f\u1e00-\u1eff]+)|(?<latin>[\u0020-\u007e\u00a0-\u00ff\u2013\u2014\u2018-\u201d\u2022\u2026\u20ac]+)/gu;

const month = new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });
const formatMonth = (value) => month.format(new Date(`${value}T00:00:00Z`));

// Facts come from the profile, the wording from the draft (see draft.js).
function makePdf({ profile, email, draft }) {
  const { firstName, lastName, phone, address } = profile.personalDetails;
  const name = [firstName, lastName].filter(Boolean).join(" ");
  const doc = new PDFDocument({ size: "A4", margin: MARGIN, info: { Title: `${name} - Resume`, Author: name } });
  const chunks = [];
  const done = new Promise((resolve, reject) => {
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });
  for (const name of SCRIPTS.flatMap((script) => [script, `${script}-bold`])) doc.registerFont(name, font(name));

  // Characters no font has, such as emoji, are left out.
  const write = (value, { bold = false, size = 10, color = INK, ...options } = {}) => {
    const pieces = [...value.normalize("NFC").replace(/\s+/g, " ").matchAll(PIECES)];
    pieces.forEach(({ 0: piece, groups }, i) => {
      const script = SCRIPTS.find((key) => groups[key]);
      doc.font(bold ? `${script}-bold` : script).fontSize(size).fillColor(color);
      doc.text(piece, { lineGap: 2.5, ...options, continued: i < pieces.length - 1 });
    });
  };
  const space = (height) => { doc.y += height; };
  // Starts a new page when the next `height` points do not fit, so a title never ends a page
  const keep = (height) => { if (doc.y + height > doc.page.height - MARGIN) doc.addPage(); };
  const section = (title, items, draw) => {
    if (!items.length) return;
    space(14);
    keep(70);
    write(title, { bold: true, size: 11.5 });
    doc.moveTo(MARGIN, doc.y + 1).lineTo(doc.page.width - MARGIN, doc.y + 1).lineWidth(0.6).strokeColor("#c9c7ce").stroke();
    space(8);
    items.forEach((item, i) => {
      if (i) space(5);
      draw(item);
    });
  };
  const bullet = (value) => {
    keep(16);
    const y = doc.y;
    doc.circle(MARGIN + 4, y + 6.5, 1.4).fill(INK);
    doc.x = MARGIN + 14;
    doc.y = y;
    write(value, { width: doc.page.width - 2 * MARGIN - 14 });
    doc.x = MARGIN;
  };
  const entry = (title, detail) => {
    keep(34);
    write(title, { bold: true });
    write(detail, { color: GREY });
  };

  write(name, { bold: true, size: 23 });
  if (draft?.headline) write(draft.headline, { size: 12.5, color: GREY });
  space(4);
  write([email, phone, address].filter(Boolean).join("  |  "), { size: 9.5, color: GREY });

  section("Summary", draft?.summary ? [draft.summary] : [], (summary) => write(summary));
  const points = new Map((draft?.experience ?? []).map((e) => [e.id, e.points]));
  section("Work experience", [...profile.experience].sort((a, b) => (a.startDate < b.startDate ? 1 : -1)), (e) => {
    const role = e.role.toLowerCase() === e.position.toLowerCase() ? "" : `${e.role}, `;
    entry(`${e.position}, ${e.companyName}`, `${role}${formatMonth(e.startDate)} to ${formatMonth(e.endDate)}`);
    space(2);
    (points.get(e._id) ?? []).forEach(bullet);
  });
  section("Projects", draft?.projects ?? [], bullet);
  section(
    "Skills",
    profile.skills.length ? [profile.skills.map((s) => `${s.skill} (${s.yearsOfExperience} ${s.yearsOfExperience === 1 ? "year" : "years"})`).join(", ")] : [],
    (skills) => write(skills)
  );
  section("Education", [...profile.education].sort((a, b) => b.passingYear - a.passingYear), (e) =>
    entry(`${e.degree}, ${e.institute}`, `CGPA ${e.cgpa}, ${e.passingYear}`)
  );
  section("Achievements", draft?.achievements ?? [], bullet);

  doc.end();
  return done;
}

module.exports = { makePdf };
