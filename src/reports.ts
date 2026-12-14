import { type Item, states, methods, score, today } from "./model";
import { code } from "./ui";
import type { SheetData } from "write-excel-file/browser";
const colors: Record<string, string> = {
  green: "#CEF2E5",
  mint: "#DDF6F3",
  gold: "#FFF0BF",
  orange: "#FFE3C6",
  red: "#FFDADC",
};
export async function download(kind: string, list: Item[]) {
  const title = "Matriz IPERC · Universidad Nacional de Juliaca";
  const label =
    "Seguridad y salud en el trabajo" +
    "   /   Proyecto académico   /   " +
    today();
  const name =
    kind === "manual"
      ? "Manual-Sumaq-IPERC.pdf"
      : "IPERC-" + today() + "." + (kind === "pdf" ? "pdf" : "xlsx");
  let blob: Blob;
  if (kind === "manual") {
    const res = await fetch("./Manual-Sumaq-IPERC.pdf");
    if (!res.ok) throw Error("Manual no disponible.");
    blob = await res.blob();
    if ((await blob.slice(0, 5).text()) !== "%PDF-")
      throw Error("No se encontró el manual en este servidor.");
  } else if (kind === "excel") {
    const write = (await import("write-excel-file/browser")).default;
    const header = [
      "Código",
      "Área",
      "Proceso",
      "Puesto",
      "Actividad",
      "Tarea",
      "Tipo de peligro",
      "Peligro",
      "Riesgo",
      "Consecuencia",
      "Consulta",
      "Controles actuales",
      "Método",
      "Actual · P o A/B/C/D",
      "Severidad",
      "Puntaje",
      "Nivel actual",
      "Jerarquía",
      "Medidas propuestas",
      "Responsable",
      "Plazo",
      "Residual · P o A/B/C/D",
      "Severidad",
      "Puntaje",
      "Nivel residual",
      "Estado",
      "Registro por",
      "Última nota",
      "Versión",
      "Fuente inicial",
    ];
    const data: SheetData = [
      header.map((value) => ({
        value,
        backgroundColor: "#075D58",
        textColor: "#FFFFFF",
        fontWeight: "bold",
        wrap: true,
        height: 38,
        alignVertical: "center",
      })),
    ];
    list.forEach((r, i) => {
      const d = r.data;
      const info = (a: number[]) => {
        const x = score(d.method, a);
        return [
          d.method === "ae" ? "ABCDE"[a[0] - 1] : a.slice(0, -1).join(" / "),
          a.at(-1)!,
          x.n,
          x.level,
        ];
      };
      const row = [
        code(r),
        d.area,
        d.process,
        d.position,
        d.activity,
        d.situation,
        d.type,
        d.hazard,
        d.risk,
        d.harm,
        d.consultation,
        d.existing,
        methods[d.method],
        ...info(d.initial),
        d.hierarchy.join(", "),
        d.measure,
        d.responsible,
        d.due,
        ...info(d.residual),
        states[r.status],
        r.history[0].by,
        r.history.at(-1)!.comment,
        r.revision,
        r.reference ?? "Registro de área",
      ];
      data.push(
        row.map((value, j) => ({
          value,
          type: typeof value === "number" ? Number : String,
          wrap: true,
          height: 70,
          alignVertical: "center",
          backgroundColor: [16, 24].includes(j)
            ? colors[score(d.method, j === 16 ? d.initial : d.residual).tone]
            : i % 2
              ? "#F2F8F8"
              : "#FFFFFF",
        })),
      );
    });
    const log: SheetData = [
      [
        { value: title, columnSpan: 2, fontWeight: "bold" },
        null,
        { value: label, columnSpan: 3 },
        null,
        null,
      ],
      ["Código", "Fecha (Lima)", "Usuario", "Acción", "Nota"],
      ...list.flatMap((r) =>
        r.history.map((h) => [
          code(r),
          new Date(h.at).toLocaleString("es-PE", { timeZone: "America/Lima" }),
          h.by,
          h.action,
          h.comment,
        ]),
      ),
    ];
    blob = await write([
      {
        sheet: "IPERC",
        data,
        columns: header.map((_, i) => ({
          width: [0, 14, 15, 22, 23, 28].includes(i)
            ? 13
            : [10, 11, 18, 27].includes(i)
              ? 48
              : 24,
        })),
        stickyRowsCount: 1,
        stickyColumnsCount: 2,
        orientation: "landscape",
      },
      {
        sheet: "Historial",
        data: log,
        columns: [22, 32, 27, 32, 65].map((width) => ({ width })),
        stickyRowsCount: 2,
      },
    ]).toBlob();
  } else {
    const { jsPDF } = await import("jspdf"),
      { autoTable } = await import("jspdf-autotable");
    const doc = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: "a3",
    });
    const logo = new Uint8Array(
      await (await fetch("./unaj.png")).arrayBuffer(),
    );
    const cells = list.map((r) => {
      const d = r.data;
      const val = (a: number[]) => {
        const x = score(d.method, a);
        return x.formula + " = " + x.n + "\n" + x.level;
      };
      return [
        code(r) + "\n" + d.area + "\n" + d.process + "\n" + d.position,
        d.activity +
          "\n" +
          d.situation +
          "\nConsulta: " +
          (d.consultation || "Pendiente"),
        d.type + "\n" + d.hazard,
        d.risk + "\nDaño: " + d.harm,
        d.existing || "Por verificar",
        methods[d.method] + "\n" + val(d.initial),
        d.hierarchy.join(", ") + "\n" + d.measure,
        val(d.residual),
        d.responsible + "\n" + (d.due || "Por definir"),
        states[r.status] +
          "\n" +
          r.history.at(-1)!.by +
          "\n" +
          r.history.at(-1)!.comment,
      ];
    });
    autoTable(doc, {
      head: [
        [
          "Área / proceso / puesto",
          "Actividad y consulta",
          "Peligro",
          "Riesgo y daño",
          "Controles actuales",
          "Método y actual",
          "Controles propuestos",
          "Residual estimado",
          "Responsable y plazo",
          "Estado y última intervención",
        ],
      ],
      body: cells,
      margin: { top: 31, bottom: 21, left: 12, right: 12 },
      rowPageBreak: "avoid",
      styles: {
        fontSize: 9,
        cellPadding: 2.5,
        overflow: "linebreak",
        valign: "middle",
        textColor: "#173743",
      },
      headStyles: { fillColor: "#006862", textColor: "#FFFFFF" },
      alternateRowStyles: { fillColor: "#F2F7F7" },
      columnStyles: Object.fromEntries(
        [42, 46, 35, 40, 38, 33, 53, 33, 35, 41].map((n, i) => [
          i,
          { cellWidth: n },
        ]),
      ),
      didParseCell: (h) => {
        if (h.section !== "body" || ![5, 7].includes(h.column.index)) return;
        const d = list[h.row.index].data;
        h.cell.styles.fillColor =
          colors[
            score(d.method, h.column.index === 5 ? d.initial : d.residual).tone
          ];
      },
      didDrawPage: ({ pageNumber }) => {
        doc
          .setTextColor("#075D58")
          .setFontSize(18)
          .setFont("helvetica", "bold")
          .text(title, 63, 15);
        doc.addImage(logo, "PNG", 12, 10, 43, 10.61, "unaj", "FAST");
        doc
          .setFontSize(10)
          .setFont("helvetica", "normal")
          .text(label, 63, 23)
          .text("Sumaq IPERC   /   " + pageNumber, 407, 15, { align: "right" });
        doc
          .setFontSize(9)
          .text(
            "Curso 5×5: P × S. Desde 15, acción inmediata.     |     A–E: 1 es el mayor riesgo.     |     Índices: (A + B + C + D) × IS.     |     El residual es una estimación hasta que se verifique el control.",
            12,
            286,
          );
      },
    });
    blob = doc.output("blob");
  }
  const android = (window as any).Android;
  if (android) {
    const reader = new FileReader();
    reader.onload = () =>
      android.save(name, String(reader.result).split(",")[1]);
    reader.readAsDataURL(blob);
  } else {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
}
