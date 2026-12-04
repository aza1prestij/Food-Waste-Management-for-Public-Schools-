import { ExportRequest } from "@/schemas/other";
import { getSession } from "@/server/auth";
import { AppError } from "@/server/errors";
import { buildExport, toCsv } from "@/server/services/other";

// GET /export/download?scope=cohort|<schoolId>&from=&to=&format=csv|json
export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return new Response("Sign in to export.", { status: 401 });

  const params = Object.fromEntries(new URL(request.url).searchParams);
  const parsed = ExportRequest.safeParse(params);
  if (!parsed.success) return new Response("Check the scope, dates and format.", { status: 400 });
  const { scope, from, to, format } = parsed.data;

  try {
    const { rows } = await buildExport(session, scope, from, to, format);
    const name = `sisa-kantin-fwi-${scope === "cohort" ? "cohort" : "school"}-${from}-to-${to}.${format}`;
    const body = format === "csv" ? toCsv(rows) : JSON.stringify({ rows }, null, 2);
    return new Response(body, {
      headers: {
        "content-type": format === "csv" ? "text/csv; charset=utf-8" : "application/json; charset=utf-8",
        "content-disposition": `attachment; filename="${name}"`,
        "cache-control": "no-store",
      },
    });
  } catch (err) {
    if (err instanceof AppError && (err.kind === "not_found" || err.kind === "forbidden")) {
      return new Response("Not found.", { status: 404 });
    }
    console.error(JSON.stringify({ level: "error", where: "export", error: String(err) }));
    return new Response("The export failed. Try again in a moment.", { status: 500 });
  }
}
