// Traduce al alemán la nota de cata y las notas de un vino y las guarda en
// cata_de y notas_de, para la versión alemana de la app. La app la llama
// al crear un vino o al cambiar su cata o sus notas.
//
// POST { vino_id } → { vino }
//
// Usa Claude Haiku: es una traducción corta y sale por una fracción de
// céntimo. Secretos necesarios: ANTHROPIC_API_KEY. Columnas en
// supabase/traducciones.sql.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import Anthropic from "npm:@anthropic-ai/sdk@0.137.0";

// Las claves nuevas llegan como JSON con nombre; las antiguas, como texto.
function clave(nueva: string, antigua: string): string {
  try {
    const k = JSON.parse(Deno.env.get(nueva) ?? "{}").default;
    if (k) return k;
  } catch { /* sin claves nuevas */ }
  return Deno.env.get(antigua) ?? "";
}
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const CLAVE_PUBLICA = clave("SUPABASE_PUBLISHABLE_KEYS", "SUPABASE_ANON_KEY");

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function respuesta(cuerpo: unknown, status = 200) {
  return new Response(JSON.stringify(cuerpo), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

const ESQUEMA = {
  type: "object",
  properties: {
    cata: { type: "string", description: "La nota de cata en alemán; vacío si no había" },
    notas: { type: "string", description: "Las notas en alemán; vacío si no había" },
  },
  required: ["cata", "notas"],
  additionalProperties: false,
};

const SISTEMA = `Traduces al alemán textos de una app personal de bodega: notas de cata y notas sobre un vino.
Usa el vocabulario de cata habitual en alemán (Abgang, Gaumen, Röstaromen, Barrique, Perlage…), tutea
(«du», «dein») y mantén el tono, la longitud y la puntuación del original. No traduzcas nombres propios,
de uvas, de bodegas, de lugares ni de guías (Peñín, Parker, Falstaff…); «bodega» como fuente es «Weingut»,
«contraetiqueta» es «Rückenetikett», «tienda» es «Händler» y «perfil del estilo» es «Stilprofil». Si un
texto ya está en alemán, devuélvelo igual. Si un texto viene vacío, devuelve una cadena vacía.`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    if (!Deno.env.get("ANTHROPIC_API_KEY")) {
      return respuesta({ error: "Falta el secreto ANTHROPIC_API_KEY en Supabase" }, 500);
    }
    const { vino_id } = await req.json();
    if (typeof vino_id !== "string" || !vino_id) return respuesta({ error: "Falta vino_id" }, 400);

    // Cliente con la sesión del usuario: las políticas RLS deciden qué vinos
    // puede leer y cambiar (el dueño y quien tenga permiso de edición).
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const usuario = createClient(SUPABASE_URL, CLAVE_PUBLICA, {
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const { data: sesion, error: errSesion } = await usuario.auth.getUser(token);
    if (errSesion || !sesion.user) return respuesta({ error: "Tienes que iniciar sesión" }, 401);

    const { data: vino, error } = await usuario.from("vinos").select("*").eq("id", vino_id).maybeSingle();
    if (error) throw error;
    if (!vino) return respuesta({ error: "No encuentro ese vino" }, 404);
    const cata = String(vino.cata ?? "").trim().slice(0, 3000);
    const notas = String(vino.notas ?? "").trim().slice(0, 3000);
    // Sin nada que traducir no hace falta llamar a Claude.
    if (!cata && !notas) {
      const { data, error: e } = await usuario.from("vinos").update({ cata_de: null, notas_de: null })
        .eq("id", vino_id).select().single();
      if (e) throw e;
      return respuesta({ vino: data });
    }

    const claude = new Anthropic({ timeout: 30_000, maxRetries: 1 }); // lee ANTHROPIC_API_KEY
    const mensaje = await claude.beta.messages.create({
      model: "claude-haiku-5-5",
      max_tokens: 2000,
      system: SISTEMA,
      output_config: { format: { type: "json_schema", schema: ESQUEMA } },
      messages: [{ role: "user", content: JSON.stringify({ cata, notas }) }],
    });
    if (mensaje.stop_reason === "refusal") return respuesta({ error: "Claude no ha podido traducirlo" }, 422);
    if (mensaje.stop_reason === "max_tokens") return respuesta({ error: "La traducción se cortó" }, 502);
    const bloque = mensaje.content.find((b) => b.type === "text");
    if (!bloque || bloque.type !== "text") return respuesta({ error: "Claude no ha devuelto datos" }, 502);
    const datos = JSON.parse(bloque.text);

    const { data, error: errGuardar } = await usuario.from("vinos").update({
      cata_de: cata ? String(datos.cata ?? "").trim() || null : null,
      notas_de: notas ? String(datos.notas ?? "").trim() || null : null,
    }).eq("id", vino_id).select().single();
    if (errGuardar) throw errGuardar;
    return respuesta({ vino: data });
  } catch (e) {
    console.error(e);
    if (e instanceof Anthropic.AuthenticationError) return respuesta({ error: "La clave ANTHROPIC_API_KEY no es válida" }, 500);
    if (e instanceof Anthropic.RateLimitError) return respuesta({ error: "Claude está saturado; prueba en un minuto" }, 429);
    if (e instanceof Anthropic.APIError) return respuesta({ error: `Claude respondió ${e.status}: ${e.message}` }, 502);
    return respuesta({ error: String((e as Error)?.message ?? e) }, 500);
  }
});
